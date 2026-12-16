import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_SCREEN_STORAGE_KEY,
  FORGE_DRAFT_STORAGE_KEY,
  LIBRARIES_TABS_STORAGE_KEY,
  TUTORIAL_SHOWCASE_STORAGE_KEY,
  clearForgeDraft,
  loadForgeDraft,
  loadPersistedAppScreen,
  loadPersistedDeckBuilderTab,
  loadPersistedLibrariesTabs,
  loadPersistedTutorialShowcaseState,
  saveForgeDraft,
  savePersistedAppScreen,
  savePersistedDeckBuilderTab,
  savePersistedLibrariesTabs,
  savePersistedTutorialShowcaseState,
} from './uiStatePersistence.ts';

function installMemoryStorage() {
  const mem = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => (mem.has(k) ? (mem.get(k) as string) : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
  return mem;
}

test('app screen persists and invalid values fall back to null', () => {
  const mem = installMemoryStorage();
  assert.equal(loadPersistedAppScreen(), null);
  savePersistedAppScreen('libraries');
  assert.equal(mem.get(APP_SCREEN_STORAGE_KEY), 'libraries');
  assert.equal(loadPersistedAppScreen(), 'libraries');
  savePersistedAppScreen('campaign');
  assert.equal(loadPersistedAppScreen(), 'campaign');
  mem.set(APP_SCREEN_STORAGE_KEY, 'not-a-screen');
  assert.equal(loadPersistedAppScreen(), null);
  savePersistedAppScreen('battle-grid');
  assert.equal(loadPersistedAppScreen(), 'battle-grid');
});

test('libraries tabs persist with safe defaults on corrupt data', () => {
  const mem = installMemoryStorage();
  assert.deepEqual(loadPersistedLibrariesTabs(), {
    mainCategory: 'art-forge',
    generalSubTab: 'all',
    artForgeSubTab: 'abilities-animations',
  });
  savePersistedLibrariesTabs({
    mainCategory: 'general',
    generalSubTab: 'deleted',
    artForgeSubTab: 'card-forge',
  });
  assert.deepEqual(loadPersistedLibrariesTabs(), {
    mainCategory: 'general',
    generalSubTab: 'deleted',
    artForgeSubTab: 'card-forge',
  });
  savePersistedLibrariesTabs({
    mainCategory: 'general',
    generalSubTab: 'campaign-mode',
    artForgeSubTab: 'movie',
  });
  assert.deepEqual(loadPersistedLibrariesTabs(), {
    mainCategory: 'general',
    generalSubTab: 'campaign-mode',
    artForgeSubTab: 'movie',
  });
  savePersistedLibrariesTabs({
    mainCategory: 'general',
    generalSubTab: 'heroes',
    artForgeSubTab: 'abilities-animations',
  });
  assert.deepEqual(loadPersistedLibrariesTabs(), {
    mainCategory: 'general',
    generalSubTab: 'heroes',
    artForgeSubTab: 'abilities-animations',
  });
  mem.set(LIBRARIES_TABS_STORAGE_KEY, '{not json');
  assert.deepEqual(loadPersistedLibrariesTabs(), {
    mainCategory: 'art-forge',
    generalSubTab: 'all',
    artForgeSubTab: 'abilities-animations',
  });
});

test('forge draft round-trips and clears', () => {
  const mem = installMemoryStorage();
  assert.equal(loadForgeDraft(), null);
  saveForgeDraft({ name: 'MALAKOR', power: 42, selectedElements: ['FIRE'] });
  assert.deepEqual(loadForgeDraft(), {
    name: 'MALAKOR',
    power: 42,
    selectedElements: ['FIRE'],
  });
  mem.set(FORGE_DRAFT_STORAGE_KEY, '[1,2,3]');
  assert.equal(loadForgeDraft(), null);
  saveForgeDraft({ name: 'X' });
  clearForgeDraft();
  assert.equal(mem.has(FORGE_DRAFT_STORAGE_KEY), false);
  assert.equal(loadForgeDraft(), null);
});

test('deck builder tab persists player/enemy', () => {
  installMemoryStorage();
  assert.equal(loadPersistedDeckBuilderTab(), 'player');
  savePersistedDeckBuilderTab('enemy');
  assert.equal(loadPersistedDeckBuilderTab(), 'enemy');
  savePersistedDeckBuilderTab('player');
  assert.equal(loadPersistedDeckBuilderTab(), 'player');
});

test('tutorial showcase state persists active section, demo action, and location toggle safely', () => {
  const mem = installMemoryStorage();
  assert.deepEqual(loadPersistedTutorialShowcaseState(), {
    activeSection: 'extract-z-showcase',
    demoAction: 'terrabane-z2',
    showLocation: true,
  });
  savePersistedTutorialShowcaseState({
    activeSection: 'attack-sequences',
    demoAction: 'terrabane-z1',
    showLocation: false,
  });
  assert.deepEqual(loadPersistedTutorialShowcaseState(), {
    activeSection: 'attack-sequences',
    demoAction: 'terrabane-z1',
    showLocation: false,
  });
  savePersistedTutorialShowcaseState({
    activeSection: 'extract-auto',
    demoAction: 'terrabane-z3-super',
    showLocation: true,
  });
  assert.deepEqual(loadPersistedTutorialShowcaseState(), {
    activeSection: 'extract-auto',
    demoAction: 'terrabane-z3-super',
    showLocation: true,
  });
  mem.set(TUTORIAL_SHOWCASE_STORAGE_KEY, '{corrupt');
  assert.deepEqual(loadPersistedTutorialShowcaseState(), {
    activeSection: 'extract-z-showcase',
    demoAction: 'terrabane-z2',
    showLocation: true,
  });
});

