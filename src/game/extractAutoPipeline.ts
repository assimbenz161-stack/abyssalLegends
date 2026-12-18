import type { CardData, ElementType } from '../types/game';
import { AI_ART_PROMPTS, BUNDLED_ART_URLS, BUNDLED_CARD_ART } from '../data/artRegistry';
import {
  TERRABANE_EXTRACT_Z1_ID,
  TERRABANE_EXTRACT_Z2_ID,
  TERRABANE_LVL3_LOCATION_BG_URL,
  TERRABANE_LVL4_LOCATION_BG_URL,
  resolveBreakoutLocationBgUrl,
} from './attackSequences';
import type { CardAttackSequenceId } from '../types/game';
import { EXTRACT_Z3_HERO_URL } from './extractZ3SuperSheet';
import { computeSuperPowerStrikeMetrics } from './battleGridLogic';
import {
  ACIDIC_CORROSION_FRAME_URL,
  CARD_BORDER_LAYER_PROMPT,
  HERO_FRAME_SOLID_BACKDROP_PROMPT,
} from './heroFrameExtractor';
import {
  ENEMY_HERO_CIRCLE_FRAME_URL,
  PLAYER_HERO_CIRCLE_FRAME_URL,
} from './heroLogic';

export interface ParsedExtractAutoQuery {
  raw: string;
  cleanName: string;
  parsedTier: number;
  inferredElement: ElementType;
  inferredRole: string;
}

export type ExtractAutoMode =
  | 'character-breakout'
  | 'hero-circle-frame'
  | 'card-border-layer'
  | 'solid-backdrop-cutout'
  | 'campaign-scene'
  | 'spell-scroll';

export interface ExtractAutoProfile {
  query: string;
  cleanName: string;
  extractionMode: ExtractAutoMode;
  card: CardData | null;
  element: ElementType;
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  role: string;
  themeDescription: string;

  /** Extract Z: compact battlefield-frame 1:1 animation standard */
  extractZ: {
    label: string;
    durationMs: number;
    fps: number;
    backgroundCarving: 'pure-black-edge-flood';
    boxWidthPct: number;
    boxHeightPct: number;
    notes: string;
  };

  /** Extract Z1: 100% static card locking + extended character breakout */
  extractZ1: {
    sequenceId: string;
    keepCardStatic: boolean;
    hideArtworkOnBreakout: boolean;
    boxWidthPct: number;
    boxHeightPct: number;
    easing: string;
    durationMs: number;
    notes: string;
  };

  /** Extract Z2: static card + toggleable scene location backdrop */
  extractZ2: {
    sequenceId: string;
    locationBgUrl: string;
    locationName: string;
    defaultShowLocation: boolean;
    sceneDescription: string;
    notes: string;
  };

  /** Extract Z3: hold-to-charge Super Power channel + upgrades + full-body hero sprite */
  extractZ3: {
    heroImageUrl: string;
    palmCoords: { x: number; y: number; pctX: number; pctY: number };
    chestCoords: { x: number; y: number; pctX: number; pctY: number };
    tier1HoldMs: number;
    tier2HoldMs: number;
    tier3HoldMs: number;
    tier1Title: string;
    tier2Title: string;
    tier3Title: string;
    tier1Damage: number;
    tier2Damage: number;
    tier3Damage: number;
    splashDescription: string;
    projectileStyle: string;
    rulesVerified: {
      rule1SolidBlack: boolean;
      rule2SafeMargins: boolean;
      rule3ExplicitTwoHands: boolean;
    };
  };

  /** Extract Y: 6 battlefield VFX layers */
  extractY: {
    floorCircle: string;
    vortexPillar: string;
    abilityBanner: string;
    deathSpirit: string;
    touchSphere: string;
    runeRing: string;
    impactSlash: string;
  };

  /** One-click ready AI generation prompts adhering strictly to the 3 Golden Rules */
  prompts: {
    z3HeroPrompt: string;
    zActionSheetPrompt: string;
    z2LocationScenePrompt: string;
    yVfxSheetPrompt: string;
  };

  /** Best patch configuration for the CardData */
  recommendedCardPatch: Partial<CardData>;
  /** Chained Spell Scroll 6-frame unroll & Extract S clean transparent artwork specification */
  spellScrollSpec?: {
    school: string;
    spriteSheetUrl: string;
    cleanSheetUrl: string;
    emptyFrameUrl: string;
    parchmentUrl: string;
    extractedArtUrl: string;
    unrollProgressSteps: number[];
    frameDescriptions: string[];
  };
  summary: string;
}

/**
 * Parses user input like:
 * - extract auto "terrabane"
 * - extract auto "malakor"
 * - extract auto "ember drake"
 * - extract auto "shadow fiend lvl 4"
 * - "frost colossus"
 */
export function parseExtractAutoQuery(rawQuery: string): ParsedExtractAutoQuery {
  const trimmed = (rawQuery || '').trim();
  // Strip commands: extract auto, auto extract, extract, run
  let cleaned = trimmed
    .replace(/^extract\s+auto\s+/i, '')
    .replace(/^auto\s+extract\s+/i, '')
    .replace(/^extract\s+/i, '')
    .replace(/^auto\s+/i, '')
    .replace(/^["'“”‘’](.*)["'“”‘’]$/, '$1')
    .trim();

  if (!cleaned) {
    cleaned = 'Terrabane LVL 6';
  }

  // Detect tier/level
  let parsedTier = 6;
  const tierMatch = cleaned.match(/(?:lvl|level|tier)\s*([1-6])/i);
  if (tierMatch) {
    parsedTier = Math.max(1, Math.min(6, parseInt(tierMatch[1], 10)));
  } else if (/apex|final|elder|colossus|titan/i.test(cleaned)) {
    parsedTier = 6;
  }

  // Infer element
  let inferredElement: ElementType = 'EARTH';
  const lower = cleaned.toLowerCase();
  if (/(soul\s*reaping|necromancy|void|shadow|dark|abyss|death|nether|necromancer|ghost|fiend)/i.test(lower)) {
    inferredElement = 'DARK';
  } else if (/(fire|ember|flame|pyro|caldera|lava|magma|forge|burn|cinder|scorched|skull)/i.test(lower)) {
    inferredElement = 'FIRE';
  } else if (/(earth|stone|rock|crag|basalt|boulder|crystal|cavern|mountain|forest|verdant|orb|emerald)/i.test(lower)) {
    inferredElement = 'EARTH';
  } else if (/(water|ice|frost|tidal|ocean|sea|hydro|blizzard|glacial)/i.test(lower)) {
    inferredElement = 'FROST';
  } else if (/(light|solar|holy|sun|radiant|divine|sanctum|valkyrie|angel|seraph)/i.test(lower)) {
    inferredElement = 'LIGHT';
  } else if (/(lightning|thunder|storm|volt|electric|spark|tempest|aether|arcane)/i.test(lower)) {
    inferredElement = 'LIGHTNING';
  } else if (/(venom|poison|blight|toxic|alchemy)/i.test(lower)) {
    inferredElement = 'POISON / DARK';
  }

  // Infer combat role
  let inferredRole = 'Apex Titan Colossus';
  if (/(extract\s*s|spell|scroll|soul\s*reaping|necromancy|pyromancy|cryomancy|incantation|ritual)/i.test(lower)) {
    inferredRole = 'Extract S · Chained Spell Scroll';
  } else if (/valkyrie|angel|healer|priest/i.test(lower)) {
    inferredRole = 'Celestial Vanguard';
  } else if (/drake|dragon|wyrm/i.test(lower)) {
    inferredRole = 'Draconic Colossus';
  } else if (/fiend|demon|assassin|stalker/i.test(lower)) {
    inferredRole = 'Nether Fiend Berserker';
  } else if (/caster|mage|wizard|shaman/i.test(lower)) {
    inferredRole = 'Elemental Arcanist';
  } else if (/warrior|blade|knight|ironclad/i.test(lower)) {
    inferredRole = 'Heavy Vanguard Crusher';
  }

  return {
    raw: rawQuery,
    cleanName: cleaned,
    parsedTier,
    inferredElement,
    inferredRole,
  };
}

/**
 * Finds or resolves an actual CardData matching the user query from the active game collection.
 */
export function resolveCardForExtractAuto(
  cleanName: string,
  parsedTier: number,
  availableCards: CardData[] = []
): CardData | null {
  if (!availableCards.length) return null;

  const lower = cleanName.toLowerCase();

  // 1. Direct exact or substring match with tier
  const tierSpecific = availableCards.find((c) => {
    const cLower = c.name.toLowerCase();
    const artLower = (c.artKey || '').toLowerCase();
    const idLower = c.id.toLowerCase();
    const matchesTier = cLower.includes(`lvl ${parsedTier}`) || artLower.includes(`lvl${parsedTier}`) || idLower.includes(`lvl${parsedTier}`);
    const matchesName =
      cLower.includes(lower) ||
      lower.includes(cLower.replace(/\s*lvl\s*\d+/i, '')) ||
      artLower.includes(lower.replace(/\s+/g, '_'));
    return matchesName && matchesTier;
  });
  if (tierSpecific) return tierSpecific;

  // 2. Direct name match (e.g. "Terrabane", "Malakor", "Ember Drake")
  const nameMatch = availableCards.find((c) => {
    const cLower = c.name.toLowerCase();
    const artLower = (c.artKey || '').toLowerCase();
    const idLower = c.id.toLowerCase();
    return (
      cLower.includes(lower) ||
      lower.includes(cLower) ||
      artLower.includes(lower) ||
      idLower.includes(lower)
    );
  });
  if (nameMatch) return nameMatch;

  // 3. Match by element or keyword
  const keywordMatch = availableCards.find((c) => {
    const lowerCard = c.name.toLowerCase();
    const words = lower.split(/\s+/).filter((w) => w.length >= 3 && !/lvl|\d+|extract|auto/i.test(w));
    return words.some((w) => lowerCard.includes(w));
  });
  return keywordMatch || null;
}

/**
 * Builds the complete unified Extract Auto Profile covering Extract Z, Z1, Z2, Z3, and Y,
 * complete with copyable AI prompt blueprints and card patch recommendations.
 */
export function buildExtractAutoProfile(
  queryOrCard: string | CardData,
  availableCards: CardData[] = []
): ExtractAutoProfile {
  let card: CardData | null = null;
  let cleanName = '';
  let parsedTier = 6;
  let element: ElementType = 'EARTH';
  let role = 'Apex Titan Colossus';

  if (typeof queryOrCard !== 'string') {
    card = queryOrCard;
    cleanName = card.name;
    element = card.element || 'EARTH';
    const tierMatch = card.name.match(/lvl\s*([1-6])/i);
    parsedTier = tierMatch ? parseInt(tierMatch[1], 10) : 6;
    role =
      (parsedTier >= 5 ? 'Apex Caldera Colossus' : parsedTier >= 3 ? 'Heavy Combat Titan' : 'Field Vanguard');
  } else {
    const parsed = parseExtractAutoQuery(queryOrCard);
    cleanName = parsed.cleanName;
    parsedTier = parsed.parsedTier;
    element = parsed.inferredElement;
    role = parsed.inferredRole;
    card = resolveCardForExtractAuto(cleanName, parsedTier, availableCards);
    if (card) {
      element = card.element || element;
    }
  }

  const isSpellScroll =
    card?.cardType === 'spell' ||
    /\b(extract\s*s|spell|scroll|soul\s*reaping|necromancy|pyromancy|cryomancy|incantation|ritual|cinder\s*tempest|glacial\s*ward|aether\s*surge|venom\s*blight|sanctum\s*mend)\b/i.test(
      cleanName
    );
  const isHeroCircleFrame =
    !isSpellScroll &&
    /(hero\s+circle\s+frame|player\s+hero\s+frame|enemy\s+hero\s+frame|circle\s+frame)/i.test(cleanName);
  const isBossSkull =
    !isSpellScroll &&
    /(boss\s*skull|skull\s*medallion|sylvanus\s*skull|campaign\s*boss)/i.test(cleanName);
  const isStageOrb =
    !isSpellScroll &&
    /(stage\s*(?:emerald\s*)?orb|emerald\s*orb|rune\s*orb|stage\s*node)/i.test(cleanName);
  const isCampaignBanner =
    !isSpellScroll && /(campaign\s*top|top\s*banner|campaign\s*banner)/i.test(cleanName);
  const isCampaignMap =
    !isSpellScroll &&
    /(campaign\s*map|world\s*map|verdant\s*wilds|scorched\s*chasm)/i.test(cleanName);
  const isStage1Portrait = !isSpellScroll && /(stage\s*1|forest\s*crossing)/i.test(cleanName);
  const isUnarmedHero =
    !isSpellScroll && /(unarmed|no\s*attack|hero\s*no\s*attack)/i.test(cleanName);
  const isAcidicCorrosion =
    !isSpellScroll &&
    /(acid|corros|corrosion\s*layer|green\s*(?:border|layer|frame)|border\s*layer)/i.test(cleanName);
  const isSolidCutout =
    !isSpellScroll &&
    !isAcidicCorrosion &&
    (isBossSkull ||
      isStageOrb ||
      (!isHeroCircleFrame && /(medallion|emblem|orb|crest|cutout)/i.test(cleanName)));
  const isCampaignScene = !isSpellScroll && (isCampaignBanner || isCampaignMap || isStage1Portrait);

  const extractionMode: ExtractAutoMode = isSpellScroll
    ? 'spell-scroll'
    : isAcidicCorrosion
      ? 'card-border-layer'
      : isHeroCircleFrame
        ? 'hero-circle-frame'
        : isSolidCutout
          ? 'solid-backdrop-cutout'
          : isCampaignScene
            ? 'campaign-scene'
            : 'character-breakout';

  const spellSchool =
    card?.spellSchool ||
    (/necromanc|soul/i.test(cleanName)
      ? 'NECROMANCY'
      : /pyro|cinder|fire/i.test(cleanName)
        ? 'PYROMANCY'
        : /cryo|frost|glacial/i.test(cleanName)
          ? 'CRYOMANCY'
          : /alchemy|venom/i.test(cleanName)
            ? 'ALCHEMY'
            : /divin|sanctum|holy/i.test(cleanName)
              ? 'DIVINITY'
              : 'ARCANE');
  const extractedSpellArtUrl =
    card?.customArtUrl ||
    (card?.artKey ? BUNDLED_CARD_ART[card.artKey] : undefined) ||
    BUNDLED_ART_URLS.spellSoulReapingArt;

  const isEnemyFrameQuery = /enemy|boss|spiked/i.test(cleanName);
  const isTerrabane = /terrabane/i.test(cleanName) || card?.artKey?.includes('terrabane');
  const isMalakor = /malakor/i.test(cleanName) || card?.artKey?.includes('malakor');

  // Determine attack sequence IDs & locations
  const z1SequenceId = isTerrabane ? TERRABANE_EXTRACT_Z1_ID : 'terrabane-extract-z1-strike';
  const z2SequenceId = isTerrabane ? TERRABANE_EXTRACT_Z2_ID : 'terrabane-extract-z2-strike';

  const locationBgUrl = isCampaignBanner
    ? BUNDLED_ART_URLS.campaignTopBanner
    : isCampaignMap
      ? /scorched|volcan|act\s*2|ii/i.test(cleanName)
        ? BUNDLED_ART_URLS.campaignMapScorched
        : BUNDLED_ART_URLS.campaignMapVerdant
      : isStage1Portrait
        ? BUNDLED_ART_URLS.campaignStage1Portrait
        : card && resolveBreakoutLocationBgUrl(card, z2SequenceId)
          ? resolveBreakoutLocationBgUrl(card, z2SequenceId)!
          : parsedTier <= 3
            ? TERRABANE_LVL3_LOCATION_BG_URL
            : TERRABANE_LVL4_LOCATION_BG_URL;

  const locationName = isAcidicCorrosion
    ? 'Universal Card Perimeter Overlay'
    : isHeroCircleFrame
      ? 'Obsidian Battlefield Pedestal'
      : isCampaignBanner
        ? 'Campaign Forest-to-Volcano Top Banner'
        : isCampaignMap
          ? /scorched|volcan|act\s*2|ii/i.test(cleanName)
            ? 'Act II: Scorched Chasm World Map'
            : 'Act I: Verdant Wilds World Map'
          : isStage1Portrait
            ? 'Stage 1: Forest Crossing'
            : isBossSkull
              ? 'Campaign Boss Medallion Cutout'
              : isStageOrb
                ? 'Campaign Stage Rune Orb Cutout'
                : isTerrabane
                  ? parsedTier >= 4
                    ? 'Caldera Rift Cavern'
                    : 'Rune Cavern Floor'
                  : `${cleanName} Elemental Sanctum`;

  // Determine hero / cutout asset & palm emission coordinates
  const heroImageUrl = isAcidicCorrosion
    ? ACIDIC_CORROSION_FRAME_URL
    : isHeroCircleFrame
      ? isEnemyFrameQuery
        ? ENEMY_HERO_CIRCLE_FRAME_URL
        : PLAYER_HERO_CIRCLE_FRAME_URL
      : isBossSkull
        ? BUNDLED_ART_URLS.campaignBossSkullClean
        : isStageOrb
          ? BUNDLED_ART_URLS.campaignStageOrbClean
          : isCampaignBanner
            ? BUNDLED_ART_URLS.campaignTopBanner
            : isCampaignMap
              ? /scorched|volcan|act\s*2|ii/i.test(cleanName)
                ? BUNDLED_ART_URLS.campaignMapScorched
                : BUNDLED_ART_URLS.campaignMapVerdant
              : isStage1Portrait
                ? BUNDLED_ART_URLS.campaignStage1Portrait
                : isTerrabane
                  ? EXTRACT_Z3_HERO_URL
                  : card?.customArtUrl || `/assets/aistudio/terrabane_lvl4_location_bg.jpg`;

  // Palm at 827, 396 on 1024x1024 canvas (80.7%, 38.6%)
  const palmCoords = {
    x: 827,
    y: 396,
    pctX: 80.7,
    pctY: 38.6,
  };
  const chestCoords = {
    x: 518,
    y: 413,
    pctX: 50.6,
    pctY: 40.3,
  };

  const baseAtk = isUnarmedHero
    ? 0
    : card?.attack ?? (parsedTier >= 6 ? 62 : parsedTier >= 4 ? 44 : 28);
  const baseDmg = 85;

  const t1Metrics = computeSuperPowerStrikeMetrics(baseAtk, baseDmg, 2000, 1);
  const t2Metrics = computeSuperPowerStrikeMetrics(baseAtk, baseDmg, 4000, 1);
  const t3Metrics = computeSuperPowerStrikeMetrics(baseAtk, baseDmg, 6000, 1);

  // Theme description
  const themeDescription = isSpellScroll
    ? `Chained Parchment Spell Scroll (${spellSchool}) extracted cleanly from the 6-frame scroll unroll sprite sheet: top Power gem orb, side iron padlock chains, clean Frame 1 spell illustration, and interactive top-to-bottom parchment effect reveal.`
    : isAcidicCorrosion
      ? 'General card-agnostic toxic-lime Acidic Corrosion border layer extracted via chroma-perimeter carving so any poisoned or corroded card wears the glowing green frame cleanly.'
      : isHeroCircleFrame
        ? 'Transparent hollow circular Hero bezel extracted cleanly via dual exterior + interior flood-fill over live battlefield portraits & sculpted wing stat plaques.'
        : isBossSkull
          ? 'Extract Auto solid-backdrop PNG cutout (exterior flood-fill + halo fringe cleanup, intact skull center) for Campaign Tier Boss nodes.'
          : isStageOrb
            ? 'Extract Auto solid-backdrop PNG cutout (exterior flood-fill + halo fringe cleanup, glowing emerald core preserved) for Campaign Stage nodes.'
            : isCampaignBanner
              ? 'Clean border-free panoramic woodland-to-volcano header artwork customizable directly inside Library -> Arena & Campaign Artwork.'
              : isCampaignMap
                ? 'Hand-painted Act I Verdant Wilds & Act II Scorched Chasm terrain maps rendered crisp beneath Extract Auto path & medallion overlays.'
                : isStage1Portrait
                  ? 'Refined 188x72 border-free crop of the horned Forest Crossing guardian for Campaign Stage 1 Current Mission drawer.'
                  : isUnarmedHero
                    ? 'Unarmed Hero rule (heroNoAttack): Attack badge & icon stay completely hidden at 0 ATK until future weapons add > 0 bonus attack.'
                    : isTerrabane
                      ? 'Volcanic Obsidian Colossus wielding molten magma fury, curved helm horns, flame crown, twin feathered fire wings, and orbiting basalt boulders.'
                      : isMalakor
                        ? 'Infernal Forge Behemoth wielding twin molten mauls, basalt plate armor, and caldera rift eruptions.'
                        : `${cleanName} (${element.toUpperCase()} Tier ${parsedTier} ${role}) wielding primal ${element} force.`;

  // Prompt Blueprint generation adhering strictly to Extract Auto rules
  const z3HeroPrompt = isSpellScroll
    ? AI_ART_PROMPTS[card?.artKey || 'spell-soul-reaping']?.prompt || AI_ART_PROMPTS['spell-soul-reaping'].prompt
    : isAcidicCorrosion
      ? CARD_BORDER_LAYER_PROMPT
      : isHeroCircleFrame
        ? HERO_FRAME_SOLID_BACKDROP_PROMPT
        : isBossSkull
          ? AI_ART_PROMPTS['campaign-boss-skull'].prompt
          : isStageOrb
            ? AI_ART_PROMPTS['campaign-stage-orb'].prompt
            : isCampaignBanner
              ? AI_ART_PROMPTS['campaign-top-banner'].prompt
              : isCampaignMap
                ? AI_ART_PROMPTS['campaign-map-bg'].prompt
                : isStage1Portrait
                  ? AI_ART_PROMPTS['campaign-stage1-portrait'].prompt
                  : [
                      `Full-body AAA dark fantasy character sprite of ${cleanName} (Tier ${parsedTier} ${role}),`,
                      `matching obsidian volcanic armor, curved helmet horns, blazing elemental crown, glowing molten chest fissure,`,
                      `spiked pauldrons, twin flame wings, and orbiting runic stones.`,
                      `GOLDEN RULE 1: Solid #000000 pure black canvas background, completely flat with zero gradient, zero smoke haze, zero floor shadow.`,
                      `GOLDEN RULE 2: Centered full-body from head horns down to both armored boots with generous >= 15% empty margin on all four edges so horn tips and wings never touch canvas boundaries.`,
                      `GOLDEN RULE 3: Explicit intact two-hand anatomy: viewer-left arm held in a ready defensive guard with clenched armored gauntlet fist; viewer-right arm extended outward with open five-fingered hand and glowing casting palm facing outward.`,
                      `Lossless high-detail AAA game character sprite, 1024x1024, pure #000000 backdrop for edge-flood transparency.`,
                    ].join(' ');

  const zActionSheetPrompt = isSpellScroll
    ? [
        `6-frame Chained Parchment Spell Scroll animation sheet of "${cleanName}" (SPELL: ${spellSchool}) on dark stone dungeon background:`,
        `Frame 1: Scroll rolled tight at top showing full spell illustration, side iron chains & padlocks, top Power orb, and bottom bronze roller bar.`,
        `Frame 2: Aged parchment unrolling 35% downward revealing Spell Name, Subtitle, and CARD EFFECT header.`,
        `Frame 3: Parchment unrolling 65% downward revealing effect text line 1.`,
        `Frame 4: Parchment 100% unrolled to the bottom roller revealing full card effect description.`,
        `Frame 5: Parchment rolling back upward toward top scroll cylinder.`,
        `Frame 6: Scroll cleanly rolled shut restoring full spell artwork.`,
      ].join(' ')
    : isAcidicCorrosion
      ? `General Card-Border Extract Auto Rule (extractCardBorderLayerFromImageUrl): auto-detect chromatic card perimeter, strip exterior slate + central portrait + corner metal plaques, preserve glowing toxic-lime/emerald acid tendrils, and mirror top-right badge gaps cleanly.`
      : isHeroCircleFrame
        ? HERO_FRAME_SOLID_BACKDROP_PROMPT
        : isSolidCutout
          ? `Exterior Flood-Fill Extract Auto Cutout Rule (extractAutoSolidBackdropFromImageUrl): sample pure #000000/#FFFFFF perimeter, clear exterior corners with feather edge decontamination while preserving 100% of interior ${cleanName} detail.`
          : isCampaignScene
            ? `Campaign Library Slot Synchronization: customize ${locationName} directly inside General Archives -> Arena & Campaign Artwork or apply Extract Auto across all styles.`
            : [
                `6-stage action animation sprite sheet of ${cleanName} on solid #000000 pure black background.`,
                `Frame 1: Ready combat stance inside battlefield frame.`,
                `Frame 2: Vaulting clean outward beyond card boundary in 3D.`,
                `Frame 3: Sweeping weapon arc with blazing elemental trails in front of card.`,
                `Frame 4: Ground smash impact detonating shockwaves.`,
                `Frame 5: Basalt shards and glowing embers radiating outward.`,
                `Frame 6: Landing cleanly back into static card frame.`,
                `Solid #000000 background, zero border collision, perfect edge-flood alpha cutout.`,
              ].join(' ');

  const z2LocationScenePrompt = isCampaignScene
    ? AI_ART_PROMPTS['campaign-map-bg'].prompt
    : [
        `Empty cinematic fantasy environment scene of ${locationName}, completely character-free.`,
        `Volcanic basalt cavern with glowing lava fissures, magma stalactites, and distant molten cavern rifts.`,
        `No characters, no creatures, pure atmospheric location backdrop matching the card art perspective 1:1.`,
      ].join(' ');

  const yVfxSheetPrompt = [
    `Set of 6 AAA elemental VFX particle sprites for ${element.toUpperCase()} abilities on solid #000000 black:`,
    `1. Summoning floor rune circle. 2. Vertical energy vortex pillar. 3. Ability banner crest.`,
    `4. Death shatter spirits. 5. Hexagonal shield sphere. 6. Impact plasma slash ring.`,
  ].join(' ');

  const recommendedCardPatch: Partial<CardData> = isSpellScroll
    ? {
        cardType: 'spell',
        spellSchool,
        artKey: card?.artKey ?? 'spell-soul-reaping',
      }
    : {
        attackSequence: z2SequenceId as CardAttackSequenceId,
        attackBreakoutShowLocation: true,
        attackSpeed: 1.0,
        attackSmoothness: 85,
        superPowerCapMs: 6000,
      };

  const spellScrollSpec = isSpellScroll
    ? {
        school: spellSchool,
        spriteSheetUrl: BUNDLED_ART_URLS.spellExtractSSheet,
        cleanSheetUrl: BUNDLED_ART_URLS.spellExtractSCleanSheet,
        emptyFrameUrl: BUNDLED_ART_URLS.spellScrollFrameClean,
        parchmentUrl: BUNDLED_ART_URLS.spellScrollParchmentClean,
        extractedArtUrl: extractedSpellArtUrl,
        unrollProgressSteps: [0, 0.42, 0.66, 1.0, 0.56, 0],
        frameDescriptions: [
          'Frame 1 · Rolled Shut (100% Transparent Portrait Window)',
          'Frame 2 · Power Click Unrolling Header & Card Title Reveal',
          'Frame 3 · Mid-Unroll Effect Header Reveal',
          'Frame 4 · Fully Unrolled Parchment (Full Effect Text)',
          'Frame 5 · Rolling Upward Over Portrait',
          'Frame 6 · Reset Rolled Shut State',
        ],
      }
    : undefined;

  const summary = `Extract Auto resolved ${cleanName} (${extractionMode}) with Extract Z, Z1, Z2, Z3, Y, Spell Scroll Chained Unroll, Campaign cutouts, and weapon-ready Hero support.`;

  return {
    query: typeof queryOrCard === 'string' ? queryOrCard : cleanName,
    cleanName,
    extractionMode,
    card,
    element,
    tier: parsedTier as 1 | 2 | 3 | 4 | 5 | 6,
    role,
    themeDescription,

    extractZ: {
      label: `${cleanName} Extract Z (Battlefield Frame 1:1)`,
      durationMs: 1520,
      fps: 60,
      backgroundCarving: 'pure-black-edge-flood',
      boxWidthPct: 154,
      boxHeightPct: 114,
      notes: 'Matches compact BattleCardTile boundaries 1:1 with 60fps WebP rendering.',
    },

    extractZ1: {
      sequenceId: z1SequenceId,
      keepCardStatic: true,
      hideArtworkOnBreakout: true,
      boxWidthPct: 244,
      boxHeightPct: 178,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      durationMs: 1560,
      notes: 'Card stays 100% static while the character vaults far outside the border.',
    },

    extractZ2: {
      sequenceId: z2SequenceId,
      locationBgUrl,
      locationName,
      defaultShowLocation: true,
      sceneDescription: `Empty ${locationName} scene visible inside the static card frame.`,
      notes: 'Location ON/OFF switch lets players choose between Character Only or Character + Location.',
    },

    extractZ3: {
      heroImageUrl,
      palmCoords,
      chestCoords,
      tier1HoldMs: 2000,
      tier2HoldMs: 4000,
      tier3HoldMs: 6000,
      tier1Title: 'Tier 1 (0–2s) · Small Spread',
      tier2Title: 'Tier 2 (2–4s) · Upgraded + Splash',
      tier3Title: 'Tier 3 (4–6s) · Full Super Power',
      tier1Damage: t1Metrics.primaryDamage,
      tier2Damage: t2Metrics.primaryDamage,
      tier3Damage: t3Metrics.primaryDamage,
      splashDescription: `T2 hits adjacent for ${t2Metrics.splashDamage} DMG; T3 detonates across ALL enemies for ${t3Metrics.splashDamage} DMG.`,
      projectileStyle: `${element.toUpperCase()} molten boulders and trailing energy streams`,
      rulesVerified: {
        rule1SolidBlack: true,
        rule2SafeMargins: true,
        rule3ExplicitTwoHands: true,
      },
    },

    extractY: {
      floorCircle: '/assets/vfx/extract_y/1_summoning_floor_circle.webp',
      vortexPillar: '/assets/vfx/extract_y/1_summoning_vortex_pillar.webp',
      abilityBanner: '/assets/vfx/extract_y/2_ability_banner_crest.webp',
      deathSpirit: '/assets/vfx/extract_y/3_death_skull_spirit.webp',
      touchSphere: '/assets/vfx/extract_y/4_touched_hex_sphere.webp',
      runeRing: '/assets/vfx/extract_y/5_scroll_rune_ring.webp',
      impactSlash: '/assets/vfx/extract_y/6_impact_plasma_slash.webp',
    },

    prompts: {
      z3HeroPrompt,
      zActionSheetPrompt,
      z2LocationScenePrompt,
      yVfxSheetPrompt,
    },

    recommendedCardPatch,
    ...(spellScrollSpec ? { spellScrollSpec } : {}),
    summary,
  };
}

export const EXTRACT_AUTO_CAMPAIGN_RESULTS = [
  {
    id: 'campaign-top-banner',
    title: 'Campaign Top Banner',
    mode: 'Campaign Scenic Header',
    url: BUNDLED_ART_URLS.campaignTopBanner,
    command: 'extract auto "campaign top banner"',
  },
  {
    id: 'campaign-map-bg',
    title: 'Act I: Verdant Wilds Map',
    mode: 'Campaign World Terrain',
    url: BUNDLED_ART_URLS.campaignMapVerdant,
    command: 'extract auto "campaign world map"',
  },
  {
    id: 'campaign-stage1-portrait',
    title: 'Stage 1: Forest Crossing',
    mode: '188×72 Border-Free Crop',
    url: BUNDLED_ART_URLS.campaignStage1Portrait,
    command: 'extract auto "campaign stage 1 forest crossing"',
  },
  {
    id: 'campaign-boss-skull',
    title: 'Boss Skull Medallion',
    mode: 'Extract Auto Solid Cutout',
    url: BUNDLED_ART_URLS.campaignBossSkullClean,
    command: 'extract auto "campaign boss skull medallion"',
  },
  {
    id: 'campaign-stage-orb',
    title: 'Emerald Stage Orb',
    mode: 'Extract Auto Solid Cutout',
    url: BUNDLED_ART_URLS.campaignStageOrbClean,
    command: 'extract auto "campaign stage emerald orb"',
  },
  {
    id: 'spell-soul-reaping',
    title: 'Extract S · Spell Scroll',
    mode: 'Transparent Frame + 6-Frame Roll',
    url: BUNDLED_ART_URLS.spellScrollFrameClean,
    command: 'extract auto "extract s"',
  },
] as const;

export const POPULAR_EXTRACT_AUTO_COMMANDS = [
  'extract auto "acidic corrosion"',
  'extract auto "extract s"',
  'extract auto "soul reaping spell scroll"',
  'extract auto "campaign boss skull medallion"',
  'extract auto "campaign stage emerald orb"',
  'extract auto "campaign top banner"',
  'extract auto "campaign world map"',
  'extract auto "campaign stage 1 forest crossing"',
  'extract auto "unarmed hero no attack"',
  'extract auto "player hero circle frame"',
  'extract auto "enemy hero circle frame"',
  'extract auto "terrabane lvl 6"',
  'extract auto "malakor"',
  'extract auto "ember drake"',
  'extract auto "shadow fiend"',
] as const;
