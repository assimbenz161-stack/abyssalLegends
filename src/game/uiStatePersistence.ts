/**
 * Tiny localStorage helpers for "restore my last place" UI state:
 * the app screen, the Libraries tabs, and the Card Forge draft.
 * All reads are defensive (invalid/missing data falls back to defaults).
 */

export const APP_SCREEN_STORAGE_KEY = 'abyssal_last_screen_v1';
export const LIBRARIES_TABS_STORAGE_KEY = 'abyssal_libraries_tabs_v1';
export const FORGE_DRAFT_STORAGE_KEY = 'abyssal_forge_draft_v1';
export const DECK_BUILDER_TAB_STORAGE_KEY = 'abyssal_deck_builder_tab_v1';

const APP_SCREENS = [
  'title',
  'campaign',
  'battle',
  'battle-grid',
  'deck-edit-select',
  'deck-edit',
  'battle-deck-edit',
  'create-card',
  'battle-card-forge',
  'libraries',
] as const;
export type PersistedAppScreen = (typeof APP_SCREENS)[number];

export function loadPersistedAppScreen(): PersistedAppScreen | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(APP_SCREEN_STORAGE_KEY);
    if (!raw) return null;
    return (APP_SCREENS as readonly string[]).includes(raw)
      ? (raw as PersistedAppScreen)
      : null;
  } catch {
    return null;
  }
}

export function savePersistedAppScreen(screen: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if ((APP_SCREENS as readonly string[]).includes(screen)) {
      localStorage.setItem(APP_SCREEN_STORAGE_KEY, screen);
    }
  } catch {}
}

export interface PersistedLibrariesTabs {
  mainCategory: 'art-forge' | 'general';
  generalSubTab:
    | 'tutorial'
    | 'all'
    | 'heroes'
    | 'arena-art'
    | 'deleted'
    | 'story-codex'
    | 'campaign-mode';
  artForgeSubTab: 'abilities-animations' | 'card-forge' | 'movie' | 'combat-rules';
}

const LIBRARIES_TABS_DEFAULT: PersistedLibrariesTabs = {
  mainCategory: 'art-forge',
  generalSubTab: 'all',
  artForgeSubTab: 'abilities-animations',
};

export function loadPersistedLibrariesTabs(): PersistedLibrariesTabs {
  try {
    if (typeof localStorage === 'undefined') return { ...LIBRARIES_TABS_DEFAULT };
    const raw = localStorage.getItem(LIBRARIES_TABS_STORAGE_KEY);
    if (!raw) return { ...LIBRARIES_TABS_DEFAULT };
    const parsed = JSON.parse(raw) as Partial<PersistedLibrariesTabs>;
    return {
      mainCategory: parsed.mainCategory === 'general' ? 'general' : 'art-forge',
      generalSubTab:
        parsed.generalSubTab === 'tutorial' ||
        parsed.generalSubTab === 'heroes' ||
        parsed.generalSubTab === 'arena-art' ||
        parsed.generalSubTab === 'deleted' ||
        parsed.generalSubTab === 'story-codex' ||
        parsed.generalSubTab === 'campaign-mode'
          ? parsed.generalSubTab
          : 'all',
      artForgeSubTab:
        parsed.artForgeSubTab === 'card-forge' ||
        parsed.artForgeSubTab === 'movie' ||
        parsed.artForgeSubTab === 'combat-rules'
          ? parsed.artForgeSubTab
          : 'abilities-animations',
    };
  } catch {
    return { ...LIBRARIES_TABS_DEFAULT };
  }
}

export function savePersistedLibrariesTabs(tabs: PersistedLibrariesTabs): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LIBRARIES_TABS_STORAGE_KEY, JSON.stringify(tabs));
  } catch {}
}

/** Load + JSON-parse a forge draft object; returns null when absent/corrupt. */
export function loadForgeDraft<T extends Record<string, unknown>>(): T | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(FORGE_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function saveForgeDraft(draft: Record<string, unknown>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FORGE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {}
}

export function clearForgeDraft(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(FORGE_DRAFT_STORAGE_KEY);
  } catch {}
}

/** Last Deck Builder army tab ('player' | 'enemy'), restored after reload. */
export function loadPersistedDeckBuilderTab(): 'player' | 'enemy' {
  try {
    if (typeof localStorage === 'undefined') return 'player';
    return localStorage.getItem(DECK_BUILDER_TAB_STORAGE_KEY) === 'enemy'
      ? 'enemy'
      : 'player';
  } catch {
    return 'player';
  }
}

export function savePersistedDeckBuilderTab(tab: 'player' | 'enemy'): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(DECK_BUILDER_TAB_STORAGE_KEY, tab);
  } catch {}
}

export const TUTORIAL_SHOWCASE_STORAGE_KEY = 'abyssal_tutorial_showcase_v1';

const TUTORIAL_SECTIONS = [
  'extract-auto',
  'extract-s',
  'extract-z-showcase',
  'extract-z3-super-power',
  'battlefield-vfx',
  'attack-sequences',
  'movie-studio',
  'next-gen-upgrades',
] as const;

const TUTORIAL_DEMO_ACTIONS = [
  'terrabane-attack',
  'terrabane-z1',
  'terrabane-z2',
  'terrabane-z3-super',
  'terrabane-summon',
  'malakor-attack',
  'malakor-summon',
] as const;

export interface PersistedTutorialShowcaseState {
  activeSection: (typeof TUTORIAL_SECTIONS)[number];
  demoAction: (typeof TUTORIAL_DEMO_ACTIONS)[number];
  showLocation: boolean;
}

const TUTORIAL_SHOWCASE_DEFAULT: PersistedTutorialShowcaseState = {
  activeSection: 'extract-z-showcase',
  demoAction: 'terrabane-z2',
  showLocation: true,
};

export function loadPersistedTutorialShowcaseState(): PersistedTutorialShowcaseState {
  try {
    if (typeof localStorage === 'undefined') return { ...TUTORIAL_SHOWCASE_DEFAULT };
    const raw = localStorage.getItem(TUTORIAL_SHOWCASE_STORAGE_KEY);
    if (!raw) return { ...TUTORIAL_SHOWCASE_DEFAULT };
    const parsed = JSON.parse(raw) as Partial<PersistedTutorialShowcaseState>;
    const activeSection = (TUTORIAL_SECTIONS as readonly string[]).includes(
      String(parsed.activeSection)
    )
      ? (parsed.activeSection as PersistedTutorialShowcaseState['activeSection'])
      : TUTORIAL_SHOWCASE_DEFAULT.activeSection;
    const demoAction = (TUTORIAL_DEMO_ACTIONS as readonly string[]).includes(
      String(parsed.demoAction)
    )
      ? (parsed.demoAction as PersistedTutorialShowcaseState['demoAction'])
      : TUTORIAL_SHOWCASE_DEFAULT.demoAction;
    const showLocation =
      typeof parsed.showLocation === 'boolean'
        ? parsed.showLocation
        : TUTORIAL_SHOWCASE_DEFAULT.showLocation;
    return { activeSection, demoAction, showLocation };
  } catch {
    return { ...TUTORIAL_SHOWCASE_DEFAULT };
  }
}

export function savePersistedTutorialShowcaseState(
  state: PersistedTutorialShowcaseState
): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TUTORIAL_SHOWCASE_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

