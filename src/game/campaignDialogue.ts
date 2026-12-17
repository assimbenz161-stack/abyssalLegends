import type {
  CampaignDialogueLine,
  CampaignDialogueStore,
  CampaignDialogueTrigger,
  CampaignStageDialogueKit,
  CampaignTurnEvent,
  CardData,
} from '../types/game';
import { getCardEvolutionInfo } from './cardLogic';

export const CAMPAIGN_DIALOGUE_STORAGE_KEY = 'abyssal_campaign_dialogues_v1';

const DEFAULT_STAGE_DIALOGUES: Record<number, CampaignStageDialogueKit> = {
  1: {
    stageNumber: 1,
    trigger: 'battle-start',
    enabled: true,
    emptyFieldIntro: true,
    lines: [
      {
        id: 's1-line-1',
        speakerCardId: 'card-blightfang-lvl1',
        speakerTitleOverride: 'BLIGHTFANG (LV. 1)',
        side: 'enemy',
        text: 'Halt right there, Terrabane! How did a stoneborn warden break past the outer ward and set foot in Forest Crossing?',
        ctaLabel: 'CONTINUE',
        summonOnShow: true,
        summonSide: 'enemy',
      },
      {
        id: 's1-line-2',
        speakerCardId: 'card-terrabane-lvl1',
        speakerTitleOverride: 'TERRABANE (LV. 1)',
        side: 'player',
        text: 'I followed the abyssal tremors down from the mountain ridge—with Dawnblade, Alarion, and seven Ironclad sworn at my back to clear this crossing!',
        ctaLabel: 'CONTINUE',
        summonOnShow: true,
        summonSide: 'player',
      },
      {
        id: 's1-line-3',
        speakerCardId: 'card-blightfang-lvl1',
        speakerTitleOverride: 'BLIGHTFANG (LV. 1)',
        side: 'enemy',
        text: 'A stubborn vanguard will not save you here! Aeliana, Medusara—surround their ranks and strike before they cross the ridge!',
        ctaLabel: 'PREPARE FOR BATTLE!',
      },
    ],
    endDialogueEnabled: true,
    endLines: [
      {
        id: 's1-end-line-1',
        speakerCardId: 'card-blightfang-lvl1',
        speakerTitleOverride: 'BLIGHTFANG (LV. 1)',
        side: 'enemy',
        text: 'Enough... Your stoneborn resolve broke right through my ambush. You fought with honor at Forest Crossing, Terrabane.',
        ctaLabel: 'CONTINUE',
      },
      {
        id: 's1-end-line-2',
        speakerCardId: 'card-terrabane-lvl1',
        speakerTitleOverride: 'TERRABANE (LV. 1)',
        side: 'player',
        text: 'Darkness stirs beyond these woods. Rather than fall as rivals, stand with our vanguard—your blades belong at our side.',
        ctaLabel: 'CONTINUE',
      },
      {
        id: 's1-end-line-3',
        speakerCardId: 'card-blightfang-lvl1',
        speakerTitleOverride: 'BLIGHTFANG (LV. 1)',
        side: 'ally',
        text: 'If the Abyss threatens all of the Wilds... then I lay down our feud and join your march. Lead on, Warden!',
        ctaLabel: 'CLAIM VICTORY!',
      },
    ],
    turnEvents: [
      {
        id: 's1-turn8-ambush',
        triggerTurn: 8,
        phase: 'player-start',
        lines: [
          {
            id: 's1-t8-line-1',
            speakerCardId: 'card-blightfang-lvl1',
            speakerTitleOverride: 'BLIGHTFANG (LV. 1)',
            side: 'enemy',
            text: 'Enough stalling at Forest Crossing! Feel the venom of the deep woods closing in around you!',
            ctaLabel: 'CONTINUE',
          },
          {
            id: 's1-t8-line-2',
            speakerCardId: 'card-terrabane-lvl1',
            speakerTitleOverride: 'TERRABANE (LV. 1)',
            side: 'player',
            text: 'Hold your shields high, squad! Break through their line and end this crossing!',
            ctaLabel: 'RESUME BATTLE!',
          },
        ],
      },
    ],
  },
};

export function createEmptyStageDialogueKit(stageNumber: number): CampaignStageDialogueKit {
  const safeStage = Math.max(1, Math.floor(stageNumber));
  return {
    stageNumber: safeStage,
    trigger: 'battle-start',
    enabled: false,
    lines: [
      {
        id: `s${safeStage}-line-1`,
        speakerCardId: 'card-terrabane-lvl1',
        speakerTitleOverride: 'TERRABANE (LV. 1)',
        side: 'player',
        text: `Entering Stage ${safeStage}. Hold the formation and defeat the enemy hero.`,
        ctaLabel: 'PREPARE FOR BATTLE!',
      },
    ],
  };
}

function cloneDialogueLine(line: CampaignDialogueLine): CampaignDialogueLine {
  return { ...line };
}

function cloneTurnEvent(ev: CampaignTurnEvent): CampaignTurnEvent {
  return {
    ...ev,
    lines: ev.lines.map(cloneDialogueLine),
  };
}

export function getDefaultStageDialogueKit(stageNumber: number): CampaignStageDialogueKit {
  const safeStage = Math.max(1, Math.floor(stageNumber));
  const preset = DEFAULT_STAGE_DIALOGUES[safeStage];
  if (!preset) return createEmptyStageDialogueKit(safeStage);
  return {
    stageNumber: preset.stageNumber,
    trigger: preset.trigger,
    enabled: preset.enabled,
    ...(preset.emptyFieldIntro !== undefined ? { emptyFieldIntro: preset.emptyFieldIntro } : {}),
    lines: preset.lines.map(cloneDialogueLine),
    ...(preset.endDialogueEnabled !== undefined
      ? { endDialogueEnabled: preset.endDialogueEnabled }
      : {}),
    ...(preset.endLines ? { endLines: preset.endLines.map(cloneDialogueLine) } : {}),
    ...(preset.turnEvents ? { turnEvents: preset.turnEvents.map(cloneTurnEvent) } : {}),
  };
}

export function createInitialCampaignDialogueStore(): CampaignDialogueStore {
  return {
    1: getDefaultStageDialogueKit(1),
  };
}

export function formatDialogueSpeakerHeading(
  line: CampaignDialogueLine,
  cards: CardData[]
): string {
  const override = line.speakerTitleOverride?.trim();
  if (override) return override.toUpperCase();
  const card = cards.find((c) => c.id === line.speakerCardId);
  if (!card) return line.side === 'enemy' ? 'ENEMY COMMANDER' : 'TERRABANE (LV. 1)';
  const lvlMatch = card.name.match(/\s*(?:\(|\[)?(?:LV\.?|LVL)\s*(\d+)(?:\)|\])?$/i);
  if (lvlMatch) {
    const baseName = card.name.slice(0, lvlMatch.index).trim().toUpperCase();
    return `${baseName} (LV. ${lvlMatch[1]})`;
  }
  const lvl = getCardEvolutionInfo(card)?.level ?? 1;
  return `${card.name.trim().toUpperCase()} (LV. ${lvl})`;
}

export function sanitizeCampaignDialogueLine(
  raw: unknown,
  fallbackIndex: number,
  stageNumber: number,
  cards?: CardData[]
): CampaignDialogueLine | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<CampaignDialogueLine>;
  const text = typeof parsed.text === 'string' ? parsed.text.trim() : '';
  if (!text) return null;

  const validCardIds = cards ? new Set(cards.map((c) => c.id)) : null;
  const speakerCardId =
    typeof parsed.speakerCardId === 'string' &&
    parsed.speakerCardId.trim() &&
    (!validCardIds || validCardIds.has(parsed.speakerCardId) || Boolean(parsed.extractedAvatarUrl))
      ? parsed.speakerCardId.trim()
      : 'card-terrabane-lvl1';

  const side: CampaignDialogueLine['side'] =
    parsed.side === 'enemy' || parsed.side === 'ally' || parsed.side === 'player'
      ? parsed.side
      : 'player';

  const speakerTitleOverride =
    typeof parsed.speakerTitleOverride === 'string' && parsed.speakerTitleOverride.trim()
      ? parsed.speakerTitleOverride.trim().slice(0, 64)
      : undefined;

  const ctaLabel =
    typeof parsed.ctaLabel === 'string' && parsed.ctaLabel.trim()
      ? parsed.ctaLabel.trim().slice(0, 40)
      : undefined;

  const extractedAvatarUrl =
    typeof parsed.extractedAvatarUrl === 'string' && parsed.extractedAvatarUrl.trim()
      ? parsed.extractedAvatarUrl.trim()
      : undefined;

  const summonCardId =
    typeof parsed.summonCardId === 'string' && parsed.summonCardId.trim()
      ? parsed.summonCardId.trim()
      : undefined;

  const summonSide: CampaignDialogueLine['summonSide'] =
    parsed.summonSide === 'enemy' || parsed.summonSide === 'ally' || parsed.summonSide === 'player'
      ? parsed.summonSide
      : undefined;

  const summonSlot =
    typeof parsed.summonSlot === 'number' && Number.isFinite(parsed.summonSlot)
      ? Math.max(1, Math.min(9, Math.round(parsed.summonSlot)))
      : undefined;

  return {
    id:
      typeof parsed.id === 'string' && parsed.id.trim()
        ? parsed.id.trim()
        : `s${stageNumber}-line-${fallbackIndex + 1}`,
    speakerCardId,
    ...(speakerTitleOverride ? { speakerTitleOverride } : {}),
    side,
    text: text.slice(0, 600),
    ...(ctaLabel ? { ctaLabel } : {}),
    ...(extractedAvatarUrl ? { extractedAvatarUrl } : {}),
    ...(typeof parsed.summonOnShow === 'boolean' ? { summonOnShow: parsed.summonOnShow } : {}),
    ...(summonCardId ? { summonCardId } : {}),
    ...(summonSide ? { summonSide } : {}),
    ...(summonSlot !== undefined ? { summonSlot } : {}),
  };
}

export function sanitizeCampaignDialogueStore(
  raw: unknown,
  cards?: CardData[]
): CampaignDialogueStore {
  const base = createInitialCampaignDialogueStore();
  if (!raw || typeof raw !== 'object') return base;

  const out: CampaignDialogueStore = { ...base };
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const stageNumber = Math.floor(Number(key));
    if (!Number.isFinite(stageNumber) || stageNumber < 1) continue;
    if (!val || typeof val !== 'object') continue;
    const rawKit = val as Partial<CampaignStageDialogueKit>;
    const trigger: CampaignDialogueTrigger =
      rawKit.trigger === 'battle-end' ? 'battle-end' : 'battle-start';
    const rawLines = Array.isArray(rawKit.lines) ? rawKit.lines : [];
    const lines = rawLines
      .map((item, idx) => sanitizeCampaignDialogueLine(item, idx, stageNumber, cards))
      .filter((item): item is CampaignDialogueLine => Boolean(item));

    const fallbackKit = getDefaultStageDialogueKit(stageNumber);

    // Backfill default summonOnShow markers onto Stage 1 default lines if persisted from older schema
    const hydratedLines = (lines.length > 0 ? lines : fallbackKit.lines).map((line) => {
      if (stageNumber === 1 && line.summonOnShow === undefined) {
        if (line.id === 's1-line-1' || line.id === 's1-line-2') {
          return { ...line, summonOnShow: true };
        }
      }
      return line;
    });

    const sanitizedTurnEvents: CampaignTurnEvent[] | undefined = Array.isArray(rawKit.turnEvents)
      ? rawKit.turnEvents
          .map((ev, evIdx): CampaignTurnEvent | null => {
            if (!ev || typeof ev !== 'object') return null;
            const parsedEv = ev as Partial<CampaignTurnEvent>;
            const triggerTurn =
              typeof parsedEv.triggerTurn === 'number' && Number.isFinite(parsedEv.triggerTurn)
                ? Math.max(1, Math.round(parsedEv.triggerTurn))
                : 1;
            const evLines = Array.isArray(parsedEv.lines)
              ? parsedEv.lines
                  .map((item, idx) => sanitizeCampaignDialogueLine(item, idx, stageNumber, cards))
                  .filter((item): item is CampaignDialogueLine => Boolean(item))
              : [];
            if (evLines.length === 0) return null;
            return {
              id:
                typeof parsedEv.id === 'string' && parsedEv.id.trim()
                  ? parsedEv.id.trim()
                  : `s${stageNumber}-turn-${triggerTurn}-ev-${evIdx + 1}`,
              triggerTurn,
              phase: parsedEv.phase === 'enemy-start' ? 'enemy-start' : 'player-start',
              lines: evLines,
            };
          })
          .filter((ev): ev is CampaignTurnEvent => Boolean(ev))
      : fallbackKit.turnEvents;

    const sanitizedEndLines = Array.isArray(rawKit.endLines)
      ? rawKit.endLines
          .map((item, idx) => sanitizeCampaignDialogueLine(item, idx, stageNumber, cards))
          .filter((item): item is CampaignDialogueLine => Boolean(item))
      : fallbackKit.endLines;

    out[stageNumber] = {
      stageNumber,
      trigger,
      enabled: typeof rawKit.enabled === 'boolean' ? rawKit.enabled : fallbackKit.enabled,
      emptyFieldIntro:
        typeof rawKit.emptyFieldIntro === 'boolean'
          ? rawKit.emptyFieldIntro
          : fallbackKit.emptyFieldIntro,
      lines: hydratedLines,
      ...(typeof rawKit.endDialogueEnabled === 'boolean'
        ? { endDialogueEnabled: rawKit.endDialogueEnabled }
        : fallbackKit.endDialogueEnabled !== undefined
          ? { endDialogueEnabled: fallbackKit.endDialogueEnabled }
          : {}),
      ...(sanitizedEndLines && sanitizedEndLines.length > 0
        ? { endLines: sanitizedEndLines }
        : {}),
      ...(sanitizedTurnEvents && sanitizedTurnEvents.length > 0
        ? { turnEvents: sanitizedTurnEvents }
        : {}),
    };
  }

  return out;
}

export function loadPersistedCampaignDialogues(cards?: CardData[]): CampaignDialogueStore {
  try {
    if (typeof localStorage === 'undefined') return createInitialCampaignDialogueStore();
    const raw = localStorage.getItem(CAMPAIGN_DIALOGUE_STORAGE_KEY);
    if (!raw) return createInitialCampaignDialogueStore();
    return sanitizeCampaignDialogueStore(JSON.parse(raw), cards);
  } catch {
    return createInitialCampaignDialogueStore();
  }
}

export function savePersistedCampaignDialogues(store: CampaignDialogueStore): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CAMPAIGN_DIALOGUE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function getStageDialogueKit(
  store: CampaignDialogueStore,
  stageNumber: number
): CampaignStageDialogueKit {
  const safeStage = Math.max(1, Math.floor(stageNumber));
  const existing = store[safeStage];
  if (existing) {
    return {
      ...existing,
      lines: existing.lines.map(cloneDialogueLine),
      ...(existing.endLines ? { endLines: existing.endLines.map(cloneDialogueLine) } : {}),
      ...(existing.turnEvents ? { turnEvents: existing.turnEvents.map(cloneTurnEvent) } : {}),
    };
  }
  return getDefaultStageDialogueKit(safeStage);
}

export function upsertStageDialogueKit(
  store: CampaignDialogueStore,
  kit: CampaignStageDialogueKit
): CampaignDialogueStore {
  const safeStage = Math.max(1, Math.floor(kit.stageNumber));
  return {
    ...store,
    [safeStage]: {
      stageNumber: safeStage,
      trigger: kit.trigger === 'battle-end' ? 'battle-end' : 'battle-start',
      enabled: Boolean(kit.enabled),
      ...(kit.emptyFieldIntro !== undefined ? { emptyFieldIntro: kit.emptyFieldIntro } : {}),
      lines: kit.lines.map(cloneDialogueLine),
      ...(kit.endDialogueEnabled !== undefined
        ? { endDialogueEnabled: kit.endDialogueEnabled }
        : {}),
      ...(kit.endLines ? { endLines: kit.endLines.map(cloneDialogueLine) } : {}),
      ...(kit.turnEvents ? { turnEvents: kit.turnEvents.map(cloneTurnEvent) } : {}),
    },
  };
}

export function resetStageDialogueKit(
  store: CampaignDialogueStore,
  stageNumber: number
): CampaignDialogueStore {
  const safeStage = Math.max(1, Math.floor(stageNumber));
  return {
    ...store,
    [safeStage]: getDefaultStageDialogueKit(safeStage),
  };
}
