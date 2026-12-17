import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CARDS } from '../data/seedCards';
import {
  createInitialCampaignDialogueStore,
  formatDialogueSpeakerHeading,
  getDefaultStageDialogueKit,
  getStageDialogueKit,
  loadPersistedCampaignDialogues,
  resetStageDialogueKit,
  savePersistedCampaignDialogues,
  upsertStageDialogueKit,
} from './campaignDialogue';

function installMemoryStorage() {
  const mem = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => (mem.has(k) ? (mem.get(k) as string) : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
  return mem;
}

test('Stage 1 dialogue kit opens with Blightfang Lv. 1 and Terrabane Lv. 1 on battle-start', () => {
  const kit = getDefaultStageDialogueKit(1);
  assert.equal(kit.stageNumber, 1);
  assert.equal(kit.trigger, 'battle-start');
  assert.equal(kit.enabled, true);
  assert.equal(kit.lines.length, 3);
  assert.equal(kit.lines[0].speakerCardId, 'card-blightfang-lvl1');
  assert.equal(kit.lines[0].side, 'enemy');
  assert.equal(kit.lines[1].speakerCardId, 'card-terrabane-lvl1');
  assert.equal(kit.lines[1].side, 'player');
  assert.equal(kit.lines[2].ctaLabel, 'PREPARE FOR BATTLE!');
});

test('formatDialogueSpeakerHeading formats card titles cleanly with (LV. N)', () => {
  const heading = formatDialogueSpeakerHeading(
    {
      id: 'test-line',
      speakerCardId: 'card-terrabane-lvl1',
      side: 'player',
      text: 'Hello',
    },
    SEED_CARDS
  );
  assert.equal(heading, 'TERRABANE (LV. 1)');
});

test('dialogue kit edits and Extract Auto portrait cutouts persist and reset cleanly', () => {
  installMemoryStorage();
  let store = createInitialCampaignDialogueStore();

  const stage2 = getStageDialogueKit(store, 2);
  assert.equal(stage2.enabled, false);

  store = upsertStageDialogueKit(store, {
    stageNumber: 2,
    trigger: 'battle-start',
    enabled: true,
    lines: [
      {
        id: 's2-custom-1',
        speakerCardId: 'card-dawnblade-lvl1',
        speakerTitleOverride: 'DAWNBLADE (LV. 1)',
        side: 'ally',
        text: 'The forest trail ahead is clear, Terrabane.',
        ctaLabel: 'PREPARE FOR BATTLE!',
        extractedAvatarUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
      },
    ],
  });
  savePersistedCampaignDialogues(store);

  const loaded = loadPersistedCampaignDialogues(SEED_CARDS);
  const loadedStage2 = getStageDialogueKit(loaded, 2);
  assert.equal(loadedStage2.enabled, true);
  assert.equal(loadedStage2.lines[0].speakerTitleOverride, 'DAWNBLADE (LV. 1)');
  assert.equal(
    loadedStage2.lines[0].extractedAvatarUrl,
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='
  );

  const afterReset = resetStageDialogueKit(loaded, 1);
  const resetStage1 = getStageDialogueKit(afterReset, 1);
  assert.equal(resetStage1.lines[0].speakerCardId, 'card-blightfang-lvl1');
  assert.equal(resetStage1.emptyFieldIntro, true);
  assert.equal(resetStage1.lines[0].summonOnShow, true);
  assert.equal(resetStage1.lines[1].summonOnShow, true);
  assert.equal(resetStage1.turnEvents?.[0]?.triggerTurn, 8);
  assert.equal(resetStage1.turnEvents?.[0]?.phase, 'player-start');
  assert.ok((resetStage1.turnEvents?.[0]?.lines.length ?? 0) >= 2);
});

test('custom turnEvents and emptyFieldIntro survive save/load round-trip', () => {
  installMemoryStorage();
  let store = createInitialCampaignDialogueStore();
  store = upsertStageDialogueKit(store, {
    stageNumber: 3,
    trigger: 'battle-start',
    enabled: true,
    emptyFieldIntro: true,
    lines: [
      {
        id: 's3-l1',
        speakerCardId: 'card-terrabane-lvl1',
        side: 'player',
        text: 'Hold the ridge!',
        summonOnShow: true,
        summonSlot: 2,
      },
    ],
    turnEvents: [
      {
        id: 's3-t5',
        triggerTurn: 5,
        phase: 'player-start',
        lines: [
          {
            id: 's3-t5-l1',
            speakerCardId: 'card-blightfang-lvl1',
            side: 'enemy',
            text: 'Reinforcements arrive!',
            summonOnShow: true,
            summonSlot: 7,
          },
        ],
      },
    ],
  });
  savePersistedCampaignDialogues(store);
  const reloaded = loadPersistedCampaignDialogues(SEED_CARDS);
  const s3 = getStageDialogueKit(reloaded, 3);
  assert.equal(s3.emptyFieldIntro, true);
  assert.equal(s3.lines[0].summonOnShow, true);
  assert.equal(s3.lines[0].summonSlot, 2);
  assert.equal(s3.turnEvents?.[0]?.triggerTurn, 5);
  assert.equal(s3.turnEvents?.[0]?.lines[0]?.summonSlot, 7);
});

test('Stage 1 kit includes Blightfang & Terrabane post-victory endLines and persists custom endLines cleanly', () => {
  installMemoryStorage();
  const s1 = getDefaultStageDialogueKit(1);
  assert.equal(s1.endDialogueEnabled, true);
  assert.ok((s1.endLines?.length ?? 0) >= 3);
  assert.equal(s1.endLines?.[0]?.speakerCardId, 'card-blightfang-lvl1');
  assert.equal(s1.endLines?.[1]?.speakerCardId, 'card-terrabane-lvl1');

  let store = createInitialCampaignDialogueStore();
  store = upsertStageDialogueKit(store, {
    ...s1,
    endDialogueEnabled: true,
    endLines: [
      {
        id: 's1-end-custom',
        speakerCardId: 'card-blightfang-lvl1',
        side: 'enemy',
        text: 'I swear fealty to you, Terrabane!',
        ctaLabel: 'CONTINUE!',
      },
    ],
  });
  savePersistedCampaignDialogues(store);
  const reloaded = loadPersistedCampaignDialogues(SEED_CARDS);
  const reloadedS1 = getStageDialogueKit(reloaded, 1);
  assert.equal(reloadedS1.endDialogueEnabled, true);
  assert.equal(reloadedS1.endLines?.length, 1);
  assert.equal(reloadedS1.endLines?.[0]?.text, 'I swear fealty to you, Terrabane!');
});

