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
  assert.equal(getStageDialogueKit(afterReset, 1).lines[0].speakerCardId, 'card-blightfang-lvl1');
});
