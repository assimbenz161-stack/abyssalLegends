import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Database,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  Volume2,
  Settings,
  X,
  Layers,
  Flame,
  Maximize2,
  Eye,
  ChevronDown,
  Sparkles,
  Layout,
  Search,
  Upload,
  Zap,
  Shield,
  Save,
  Crown,
  Move,
  Crosshair,
  RotateCcw,
  Magnet,
} from 'lucide-react';
import type { BackupCategoryId, FullGameBackupFile, GameSettings, HeroFieldConfig } from '../types/game';
import {
  DEFAULT_OPTIONS_SECTIONS_OPEN,
  getEffectiveDefaultSettings,
  sanitizeSettings,
} from '../game/cardLogic';
import { DEFAULT_HERO_CONFIG, sanitizeHeroConfig } from '../game/heroLogic';
import { HeroCircleMedallion } from './HeroCircleMedallion';
import { SEED_CARDS } from '../data/seedCards';
import { soundEngine } from '../audio/soundEngine';

const FadeSlider: React.FC<{
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}> = ({ label, value, onChange, min = 0, max = 2000, step = 50 }) => (
  <div>
    <div className="flex items-center justify-between mb-1">
      <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">{label}</span>
      <span className="font-mono-nums text-[11px] font-bold text-amber-200">
        {max >= 3000 ? `${value}ms (${(value / 1000).toFixed(1)}s)` : `${value}ms`}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={label}
      className="fantasy-slider w-full cursor-pointer"
      style={{
        background: `linear-gradient(90deg, #e59a34 ${((value - min) / (max - min)) * 100}%, #14100d ${
          ((value - min) / (max - min)) * 100
        }%)`,
      }}
    />
  </div>
);

/** Collapsible options block. Its open/closed state is saved with the settings. */
const OptionsSection: React.FC<{
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  /** When searching Options, non-matching sections render nothing. */
  hidden?: boolean;
  children: React.ReactNode;
}> = ({ title, icon, isOpen, onToggle, hidden = false, children }) => {
  if (hidden) return null;
  const panelId = `options-section-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <div className="fantasy-inset rounded-lg">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="w-full flex items-center gap-2 px-4 py-3 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        {icon}
        <span className="flex-1 font-display text-sm font-bold tracking-wider text-[#f3cf88]">
          {title}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#e6b96d] transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && (
        <div id={panelId} className="px-4 pb-4">
          {children}
        </div>
      )}
    </div>
  );
};

/** Search index for Options sections: keywords name the actual controls inside each panel. */
export const OPTIONS_SECTION_INDEX: { id: string; title: string; category: string; keywords: string }[] = [
  { id: 'store-all-data', title: 'STORE ALL THINGS · SAVE UPGRADES & DATA', category: 'cat-data', keywords: 'import store all things save upgrade backup export data archive cloud deleted campaign hero decks' },
  { id: 'cloud-sync', title: 'CLOUD SAVE SYNC', category: 'cat-data', keywords: 'cloud sync google save backup account sign in' },
  { id: 'sound', title: 'SOUND', category: 'cat-data', keywords: 'sound volume ambient audio mute' },
  { id: 'hand-card-hover', title: 'HAND CARD HOVER', category: 'cat-display', keywords: 'hand hover enlarge preview scale small hover' },
  { id: 'battle-field-sizes', title: 'BATTLE FIELD SIZES', category: 'cat-display', keywords: 'battle field sizes scale slot hero monster hand deck graveyard gap subtitle' },
  { id: 'hero-adjust', title: 'HERO ADJUST', category: 'cat-display', keywords: 'hero adjust type position power position sizes width height scale commander circular medallion emblem orb socket offset auto magnet no attack unarmed weapon' },
  { id: 'card-preview-timing', title: 'CARD PREVIEW TIMING', category: 'cat-display', keywords: 'card preview timing hover long hover normal preview right click big preview appear disappear fade subtitle rarity' },
  { id: 'fade-options', title: 'FADE OPTIONS', category: 'cat-display', keywords: 'fade preview hand field timing opacity' },
  { id: 'card-display', title: 'CARD TEXT & EFFECT BUTTON', category: 'cat-display', keywords: 'card text subtitle disable subtitle hide subtitle name hand field rarity gem crest effect button overlay terrabane text field card scale hover spent attacked acted disable hover scale' },
  { id: 'explain-banner', title: 'EXPLAIN BANNER & SCROLL WHEEL', category: 'cat-display', keywords: 'explain banner scroll wheel wheel side shape nameplate hover banner text' },
  { id: 'speed-draw-card', title: 'SPEED DRAW CARD', category: 'cat-speed', keywords: 'speed draw card hand spread timing animation' },
  { id: 'ai-control-speed', title: 'AI CONTROL SPEED', category: 'cat-speed', keywords: 'ai control speed delay summon attack turn enemy' },
  { id: 'battle-start-intro', title: 'BATTLE START INTRO', category: 'cat-speed', keywords: 'battle start intro hero alert speed portrait dialogue text typewriter slow normal fast instant backdrop transparency opacity darkness' },
  { id: 'summon-grow', title: 'SUMMON GROW ANIMATION', category: 'cat-speed', keywords: 'summon grow enlarge animation delay pop' },
  { id: 'testing', title: 'TESTING', category: 'cat-data', keywords: 'testing heroes never die cost one power all cards cheap power grow increase per turn growth rate ramp mana' },
  { id: 'admin', title: 'ADMIN', category: 'cat-data', keywords: 'admin credentials password activation' },
];

const BACKUP_CATEGORY_OPTIONS: {
  id: BackupCategoryId;
  label: string;
  description: string;
}[] = [
  {
    id: 'cards',
    label: 'CARDS & FORGED CARDS (WITH CUSTOM ATTACK & STATS)',
    description: 'Custom forged cards, edited card attacks & health, forge & ability presets & deleted seed state.',
  },
  {
    id: 'settings',
    label: 'SETTINGS & HEROES LAB CONFIGURATION',
    description: 'Heroes Lab role profiles & frames, audio, board sizes, hover timings & admin preferences.',
  },
  {
    id: 'decks',
    label: 'DECKS & HERO SQUAD BACKUP',
    description: 'All saved battle decks, commanders & chosen hero squad.',
  },
  {
    id: 'targetImpacts',
    label: 'TARGET IMPACTS & EFFECTS',
    description: 'Continuous target impact visuals, timings, speeds & opacity settings.',
  },
  {
    id: 'battlefieldVfx',
    label: 'BATTLEFIELD VFX PRESETS',
    description: 'Battlefield floor circles, summon vortex, ability banners & impact visuals.',
  },
  {
    id: 'campaign',
    label: 'CAMPAIGN PROGRESS & DIALOGUES',
    description: 'Campaign acts, completed stages, earned reward packs, and custom dialogue stores.',
  },
  {
    id: 'deletedItems',
    label: 'DELETED STUFF ARCHIVE',
    description: 'Archived deleted cards & forge presets waiting to be restored.',
  },
  {
    id: 'customArt',
    label: 'CUSTOM ARTWORK & CARD BACKS',
    description: 'Generated or uploaded custom card/arena art & custom card backs.',
  },
];

const DEFAULT_BACKUP_SELECTION: Record<BackupCategoryId, boolean> = {
  settings: true,
  decks: true,
  cards: true,
  targetImpacts: true,
  battlefieldVfx: true,
  campaign: true,
  deletedItems: true,
  customArt: true,
};

interface BackupCounts {
  decks: number;
  cards: number;
  forgedCards: number;
  forgePresets: number;
  heroProfiles?: number;
  deletedItems: number;
  customArt: number;
  campaignStages?: number;
  campaignUnlocked?: number;
}

export interface CloudUserSummary {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
}

interface OptionsModalProps {
  isOpen: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
  onOpenCardForge: () => void;
  onOpenLibraries: () => void;
  /** When true, modal is draggable with transparent background for in-battle adjustments */
  battleMode?: boolean;
  cachedArtMap?: Record<string, string>;
  backupCounts?: BackupCounts;
  onExportBackup?: (selected: Record<BackupCategoryId, boolean>) => FullGameBackupFile;
  onImportBackup?: (
    rawJson: unknown,
    selected: Record<BackupCategoryId, boolean>
  ) => Promise<{
    importedCategories: BackupCategoryId[];
    availableCategories: BackupCategoryId[];
  }>;
  cloudUser?: CloudUserSummary | null;
  cloudSyncStatus?: 'signed-out' | 'syncing' | 'synced' | 'error';
  cloudLastSyncedAt?: number | null;
  cloudSyncMessage?: string | null;
  onCloudSignIn?: () => Promise<void> | void;
  onCloudSignOut?: () => Promise<void> | void;
  onCloudSyncNow?: () => Promise<void> | void;
  onSaveAsGlobalDefault?: (settings: GameSettings) => Promise<void> | void;
  onSaveAllAsGlobalDefault?: () => Promise<{
    cardsCount: number;
    heroProfilesCount: number;
    decksCount: number;
    campaignStagesCount?: number;
    savedAt: number;
  } | void>;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  isOpen,
  settings,
  onUpdateSettings,
  onClose,
  onOpenCardForge,
  onOpenLibraries,
  battleMode = false,
  cachedArtMap,
  backupCounts,
  onExportBackup,
  onImportBackup,
  cloudUser = null,
  cloudSyncStatus = 'signed-out',
  cloudLastSyncedAt = null,
  cloudSyncMessage = null,
  onCloudSignIn,
  onCloudSignOut,
  onCloudSyncNow,
  onSaveAsGlobalDefault,
  onSaveAllAsGlobalDefault,
}) => {
  const [position, setPosition] = useState(() => ({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
  }));
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 0;
  const [isDragging, setIsDragging] = useState(false);
  const [selectedBackupCategories, setSelectedBackupCategories] = useState<
    Record<BackupCategoryId, boolean>
  >(() => ({ ...DEFAULT_BACKUP_SELECTION }));
  const [isBackupBusy, setIsBackupBusy] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [isSavingGlobalDefault, setIsSavingGlobalDefault] = useState(false);
  const [globalDefaultStatus, setGlobalDefaultStatus] = useState<{
    type: 'saved' | 'error';
    text: string;
  } | null>(null);
  const [optionsSearch, setOptionsSearch] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const restoreAllInputRef = useRef<HTMLInputElement | null>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });

  const [previewHeroSide, setPreviewHeroSide] = useState<'player' | 'enemy'>('player');
  const [previewFitMode, setPreviewFitMode] = useState<'fit' | 'actual'>('fit');
  const previewPlayerHeroRef = useRef(
    SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1') ?? SEED_CARDS[0]
  );
  const previewEnemyHeroRef = useRef(
    SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1') ?? SEED_CARDS[1] ?? SEED_CARDS[0]
  );

  const currentHeroConfig: HeroFieldConfig = settings.heroConfig ?? DEFAULT_HERO_CONFIG;
  const heroScale = currentHeroConfig.heroScale ?? 1.0;
  const heroWidthScale = currentHeroConfig.heroWidthScale ?? 100;
  const heroHeightScale = currentHeroConfig.heroHeightScale ?? 100;
  const heroOffsetX = currentHeroConfig.heroOffsetX ?? 0;
  const heroOffsetY = currentHeroConfig.heroOffsetY ?? 0;
  const typeSize = currentHeroConfig.typeSize ?? 100;
  const typeAutoMagnet = currentHeroConfig.typeAutoMagnet ?? true;
  const typeOffsetX = currentHeroConfig.typeOffsetX ?? 0;
  const typeOffsetY = currentHeroConfig.typeOffsetY ?? 0;
  const powerSize = currentHeroConfig.powerSize ?? 100;
  const powerAutoMagnet = currentHeroConfig.powerAutoMagnet ?? true;
  const powerOffsetX = currentHeroConfig.powerOffsetX ?? 0;
  const powerOffsetY = currentHeroConfig.powerOffsetY ?? 0;
  const heroNoAttack = currentHeroConfig.heroNoAttack ?? false;

  const updateHeroConfig = (partial: Partial<HeroFieldConfig>) => {
    const updated = sanitizeHeroConfig({
      ...currentHeroConfig,
      ...partial,
    });
    onUpdateSettings({
      ...settings,
      heroConfig: updated,
    });
  };

  const handleResetHeroAdjust = () => {
    updateHeroConfig({
      heroScale: 1.0,
      heroWidthScale: 100,
      heroHeightScale: 100,
      heroOffsetX: 0,
      heroOffsetY: 0,
      typeSize: 100,
      typeAutoMagnet: true,
      typeOffsetX: 0,
      typeOffsetY: 0,
      powerSize: 100,
      powerAutoMagnet: true,
      powerOffsetX: 0,
      powerOffsetY: 0,
      heroNoAttack: false,
    });
  };

  // Update position to center when opening in battle mode,
  // and follow mouse when scrolling so it doesn't disappear
  useEffect(() => {
    if (isOpen && battleMode) {
      const handleScroll = () => {
        setPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
      };
      const handleResize = () => {
        setPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
      };
      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('resize', handleResize);
      return () => {
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [isOpen, battleMode]);

  // Keep the newest settings here, so two fast clicks cannot overwrite each other.
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Drag handlers for battle mode
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!battleMode) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('label')) return;

    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  const handleMouseMove = (e: any) => {
    if (!isDragging || !battleMode) return;
    setPosition({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (battleMode) {
      window.addEventListener('mousemove', handleMouseMove as any);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove as any);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [battleMode, isDragging, position]);

  if (!isOpen) return null;

  const handleVolumeChange = (value: number) => {
    soundEngine.setVolume(value);
    onUpdateSettings({ ...settings, soundVolume: value });
  };

  const handleToggleAdmin = () => {
    const nextAdmin = !settings.adminActivated;
    soundEngine.playToggle(nextAdmin);
    onUpdateSettings({ ...settings, adminActivated: nextAdmin });
  };

  const handleResetAll = () => {
    const defaults = getEffectiveDefaultSettings();
    soundEngine.playToggle(false);
    soundEngine.setVolume(defaults.soundVolume);
    onUpdateSettings({
      ...defaults,
      optionsSectionsOpen: { ...DEFAULT_OPTIONS_SECTIONS_OPEN },
    });
  };

  const handleSaveAllAsGlobalClick = async () => {
    if (!onSaveAllAsGlobalDefault || isSavingGlobalDefault) return;
    setIsSavingGlobalDefault(true);
    setGlobalDefaultStatus(null);
    try {
      const res = await onSaveAllAsGlobalDefault();
      soundEngine.playVictory();
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const campaignPart =
        res && typeof res === 'object' && typeof res.campaignStagesCount === 'number'
          ? `, ${res.campaignStagesCount} campaign stages`
          : '';
      const details =
        res && typeof res === 'object' && 'cardsCount' in res
          ? `Stored All Things & Upgrades! Saved ${res.cardsCount} cards (attacks/stats), ${res.heroProfilesCount} hero upgrades, ${res.decksCount} decks${campaignPart}, VFX & settings at ${timeStr}.`
          : `All cards, hero upgrades, decks, campaign progress, and settings stored at ${timeStr}!`;
      setGlobalDefaultStatus({
        type: 'saved',
        text: details,
      });
    } catch (err: any) {
      setGlobalDefaultStatus({
        type: 'error',
        text: err?.message || 'Could not save full game state to server.',
      });
    } finally {
      setIsSavingGlobalDefault(false);
    }
  };

  const handleSaveAsGlobalDefaultClick = async () => {
    if (onSaveAllAsGlobalDefault) {
      await handleSaveAllAsGlobalClick();
      return;
    }
    if (!onSaveAsGlobalDefault || isSavingGlobalDefault) return;
    setIsSavingGlobalDefault(true);
    setGlobalDefaultStatus(null);
    try {
      await onSaveAsGlobalDefault(settingsRef.current);
      soundEngine.playClick();
      setGlobalDefaultStatus({
        type: 'saved',
        text: 'Saved as global default settings (applies automatically on fresh opens & Reset All).',
      });
    } catch {
      setGlobalDefaultStatus({
        type: 'error',
        text: 'Could not save global defaults to server.',
      });
    } finally {
      setIsSavingGlobalDefault(false);
    }
  };

  const handleExportFullGameUnified = () => {
    try {
      const fullSelection: Record<BackupCategoryId, boolean> = {
        settings: true,
        decks: true,
        cards: true,
        targetImpacts: true,
        battlefieldVfx: true,
        campaign: true,
        deletedItems: true,
        customArt: true,
      };
      const payload = onExportBackup
        ? onExportBackup(fullSelection)
        : {
            format: 'abyssal-legends-full-backup',
            version: 3,
            exportedAt: new Date().toISOString(),
            categories: Object.keys(fullSelection) as BackupCategoryId[],
            settings,
          };
      const dateStr = new Date().toISOString().slice(0, 10);
      const fileName = `abyssal-legends-full-unified-backup-${dateStr}.json`;
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      soundEngine.playClick();
      setBackupError(null);
      setBackupMessage('Complete full-game unified backup downloaded successfully.');
    } catch {
      setBackupMessage(null);
      setBackupError('Could not export full unified backup.');
    }
  };

  const handleRestoreFullGame = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsBackupBusy(true);
    setBackupMessage(null);
    setBackupError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as unknown;
        if (!onImportBackup) {
          throw new Error('Import unavailable');
        }
        const { importedCategories, availableCategories } = await onImportBackup(parsed, {
          ...DEFAULT_BACKUP_SELECTION,
        });
        if (importedCategories.length === 0) {
          const availNames = availableCategories
            .map((id) => BACKUP_CATEGORY_OPTIONS.find((opt) => opt.id === id)?.label ?? id)
            .join(', ');
          setBackupError(
            availableCategories.length > 0
              ? `This backup contains: ${availNames}.`
              : 'No importable data found in this file.'
          );
        } else {
          const importedNames = importedCategories
            .map((id) => BACKUP_CATEGORY_OPTIONS.find((opt) => opt.id === id)?.label ?? id)
            .join(', ');
          soundEngine.playClick();
          setBackupMessage(`Restored full backup: ${importedNames}.`);
        }
      } catch {
        setBackupMessage(null);
        setBackupError('This file is not a valid Abyssal Legends backup file.');
      } finally {
        setIsBackupBusy(false);
      }
    };
    reader.onerror = () => {
      setIsBackupBusy(false);
      setBackupMessage(null);
      setBackupError('Could not read the selected backup file.');
    };
    reader.readAsText(file);
  };

  const selectedCategoryCount = BACKUP_CATEGORY_OPTIONS.filter(
    (opt) => selectedBackupCategories[opt.id]
  ).length;

  const toggleBackupCategory = (id: BackupCategoryId) => {
    soundEngine.playClick();
    setBackupMessage(null);
    setBackupError(null);
    setSelectedBackupCategories((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllBackupCategories = (checked: boolean) => {
    soundEngine.playClick();
    setBackupMessage(null);
    setBackupError(null);
    setSelectedBackupCategories({
      settings: checked,
      decks: checked,
      cards: checked,
      targetImpacts: checked,
      battlefieldVfx: checked,
      campaign: checked,
      deletedItems: checked,
      customArt: checked,
    });
  };

  const getCategoryMetaLabel = (id: BackupCategoryId): string | null => {
    if (!backupCounts) return null;
    switch (id) {
      case 'decks':
        return `${backupCounts.decks} ${backupCounts.decks === 1 ? 'deck' : 'decks'}`;
      case 'cards':
        return `${backupCounts.forgedCards} custom · ${backupCounts.cards} cards · ${backupCounts.forgePresets} presets`;
      case 'settings':
        return backupCounts.heroProfiles ? `${backupCounts.heroProfiles} hero profiles · UI sizes` : 'UI sizes & audio';
      case 'battlefieldVfx':
        return 'Floor circles & auras';
      case 'campaign':
        return typeof backupCounts.campaignStages === 'number'
          ? `${backupCounts.campaignStages} cleared · ${backupCounts.campaignUnlocked ?? 0} unlocked`
          : 'Acts, stages & dialogue';
      case 'deletedItems':
        return `${backupCounts.deletedItems} archived`;
      case 'customArt':
        return `${backupCounts.customArt} cached`;
      default:
        return null;
    }
  };

  const handleExportAllData = () => {
    if (selectedCategoryCount === 0) {
      setBackupMessage(null);
      setBackupError('Select at least one data checkbox to export.');
      return;
    }
    try {
      const payload = onExportBackup
        ? onExportBackup(selectedBackupCategories)
        : {
            format: 'abyssal-legends-settings',
            version: 1,
            exportedAt: new Date().toISOString(),
            settings,
          };
      const dateStr = new Date().toISOString().slice(0, 10);
      const isFull = selectedCategoryCount === BACKUP_CATEGORY_OPTIONS.length;
      const fileName = isFull
        ? `abyssal-legends-full-backup-${dateStr}.json`
        : `abyssal-legends-backup-${dateStr}.json`;

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      soundEngine.playClick();
      setBackupError(null);
      setBackupMessage(
        isFull
          ? 'Complete game backup downloaded in one JSON file.'
          : `Exported ${selectedCategoryCount} selected ${selectedCategoryCount === 1 ? 'category' : 'categories'} into one JSON file.`
      );
    } catch {
      setBackupMessage(null);
      setBackupError('Could not create the backup file.');
    }
  };

  const handleImportAllData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (selectedCategoryCount === 0) {
      setBackupMessage(null);
      setBackupError('Check at least one category before importing a backup file.');
      return;
    }

    setIsBackupBusy(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as unknown;
        if (onImportBackup) {
          const { importedCategories, availableCategories } = await onImportBackup(
            parsed,
            selectedBackupCategories
          );
          if (importedCategories.length === 0) {
            const availNames = availableCategories
              .map(
                (id) => BACKUP_CATEGORY_OPTIONS.find((opt) => opt.id === id)?.label ?? id
              )
              .join(', ');
            setBackupMessage(null);
            setBackupError(
              availableCategories.length > 0
                ? `This backup contains: ${availNames}. Check the matching boxes above to import them.`
                : 'No importable data found in this file.'
            );
          } else {
            const importedNames = importedCategories
              .map(
                (id) => BACKUP_CATEGORY_OPTIONS.find((opt) => opt.id === id)?.label ?? id
              )
              .join(', ');
            soundEngine.playClick();
            setBackupError(null);
            setBackupMessage(`Imported: ${importedNames}.`);
          }
        } else {
          const legacy = parsed as { format?: string; settings?: unknown };
          if (legacy.format !== 'abyssal-legends-settings' || legacy.settings === undefined) {
            throw new Error('Invalid backup format');
          }
          const restored = sanitizeSettings(legacy.settings);
          soundEngine.setVolume(restored.soundVolume);
          onUpdateSettings(restored);
          soundEngine.playClick();
          setBackupError(null);
          setBackupMessage('Settings imported successfully.');
        }
      } catch {
        setBackupMessage(null);
        setBackupError('This file is not a valid Abyssal Legends backup file.');
      } finally {
        setIsBackupBusy(false);
      }
    };
    reader.onerror = () => {
      setIsBackupBusy(false);
      setBackupMessage(null);
      setBackupError('Could not read the selected backup file.');
    };
    reader.readAsText(file);
  };

  const searchQuery = optionsSearch.trim().toLowerCase();
  const sectionMatchesSearch = (id: string): boolean => {
    if (!searchQuery) return true;
    const entry = OPTIONS_SECTION_INDEX.find((s) => s.id === id);
    if (!entry) return true;
    const haystack = `${entry.title} ${entry.keywords} ${entry.category}`.toLowerCase();
    return searchQuery.split(/\s+/).every((term) => haystack.includes(term));
  };
  const searchMatchCount = OPTIONS_SECTION_INDEX.filter((s) => sectionMatchesSearch(s.id)).length;

  // While searching, matching sections are forced open and non-matches hidden (see `hidden` prop).
  const isSectionOpen = (id: string) =>
    searchQuery ? sectionMatchesSearch(id) : (settings.optionsSectionsOpen?.[id] ?? false);

  const handleToggleSection = (id: string) => {
    const current = settingsRef.current;
    const nextOpen = !(current.optionsSectionsOpen?.[id] ?? false);
    const nextSettings = {
      ...current,
      optionsSectionsOpen: { ...current.optionsSectionsOpen, [id]: nextOpen },
    };
    settingsRef.current = nextSettings;
    soundEngine.playToggle(nextOpen);
    onUpdateSettings(nextSettings);
  };

  const handleSetAllSectionsOpen = (open: boolean) => {
    const current = settingsRef.current;
    const nextSections: Record<string, boolean> = {};
    for (const key of Object.keys(DEFAULT_OPTIONS_SECTIONS_OPEN)) {
      nextSections[key] = open;
    }
    const nextSettings = {
      ...current,
      optionsSectionsOpen: { ...current.optionsSectionsOpen, ...nextSections },
    };
    settingsRef.current = nextSettings;
    soundEngine.playToggle(open);
    onUpdateSettings(nextSettings);
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] overflow-y-auto p-3 sm:p-4 pt-10 sm:pt-4 ${battleMode ? 'bg-transparent pointer-events-none' : 'bg-black/75 flex items-start justify-center sm:items-center'}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="options-modal-title"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{
        scrollBehavior: 'auto',
        // Constrain modal position to viewport when in battle mode
        ...(battleMode && {
          left: Math.max(0, Math.min(position.x - 230, viewportWidth - 460)),
          top: Math.max(0, Math.min(position.y - 230, viewportHeight - 680)),
        }),
      }}
    >
      <div
        className={`relative w-full max-w-[460px] my-auto fantasy-panel rounded-xl p-5 sm:p-6 text-[#f3ead8] max-h-[calc(100vh-2rem)] overflow-y-auto overscroll-contain ${
          battleMode ? 'pointer-events-auto' : ''
        }`}
        style={
          battleMode
            ? {
                position: 'fixed',
                left: `${position.x}px`,
                top: `${position.y}px`,
                transform: 'translate(-50%, -50%)',
                background: 'rgba(28, 22, 16, 0.95)',
                border: '2px solid #8a6a3e',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                opacity: 1,
              }
            : undefined
        }
        onMouseDown={handleMouseDown}
      >
        {/* Corner sapphire jewel rivets matching mockup */}
        <span className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-cyan-100 shadow-[0_0_8px_#22d3ee]" />
        <span className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-cyan-100 shadow-[0_0_8px_#22d3ee]" />
        <span className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-cyan-100 shadow-[0_0_8px_#22d3ee]" />

        {/* Keep the close control inside the panel and visible while this panel scrolls. */}
        <div className="sticky top-0 z-[10000] -mx-2 -mt-2 mb-1 flex h-8 justify-end pointer-events-none">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Close options"
            className="pointer-events-auto w-8 h-8 rounded flex items-center justify-center bg-gradient-to-b from-[#99382f] to-[#631e18] border border-[#d69f5c] text-amber-100 hover:brightness-115 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shadow-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Draggable handle indicator in battle mode */}
        {battleMode && (
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2 py-1 rounded bg-[#1c1612]/80 border border-[#8a6a3e]/60 text-[#a99a82] text-[10px] font-semibold cursor-move">
            <Settings className="w-3 h-3" />
            <span>DRAG TO MOVE</span>
          </div>
        )}

        {/* Title Plaque */}
        <div className="flex justify-center -mt-10 mb-3">
          <div className="px-8 py-2 rounded-lg bg-gradient-to-b from-[#3d3126] to-[#211a14] border-2 border-[#b78c4f] shadow-[0_6px_18px_rgba(0,0,0,0.8)]">
            <h2
              id="options-modal-title"
              className="font-display text-xl font-bold tracking-[0.14em] text-[#f5cf87]"
            >
              OPTIONS
            </h2>
          </div>
        </div>

        {/* Search Options — filters sections by their control keywords */}
        <div className="sticky top-8 z-[9998] mb-3 rounded-lg border border-amber-500/45 bg-[#171008]/95 backdrop-blur px-2.5 py-2 space-y-1.5">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-amber-300 shrink-0" />
            <input
              type="search"
              value={optionsSearch}
              onChange={(e) => setOptionsSearch(e.target.value)}
              placeholder="Search options… try “subtitle”, “rarity”, “hover”, “speed”"
              aria-label="Search options"
              data-testid="options-search-input"
              className="flex-1 min-w-0 bg-[#0d0a08] border border-[#5a4630] rounded-md px-2.5 py-1.5 text-xs text-[#f3ead8] placeholder:text-[#7a6c58] focus:outline-none focus:border-amber-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setOptionsSearch('')}
                className="px-2 py-1 rounded border border-[#5a442e] bg-[#181310] text-[9.5px] font-display font-bold tracking-wider text-[#a99a82] hover:border-amber-400 cursor-pointer"
              >
                CLEAR
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['cat-display', 'DISPLAY & PREVIEWS'],
                ['cat-speed', 'BATTLE SPEED'],
                ['cat-data', 'SOUND & DATA'],
              ] as const
            ).map(([token, label]) => (
              <button
                key={token}
                type="button"
                onClick={() => setOptionsSearch(optionsSearch.trim() === token ? '' : token)}
                className={`px-2 py-0.5 rounded border text-[9px] font-display font-bold tracking-wider cursor-pointer ${
                  searchQuery === token
                    ? 'border-amber-400 bg-[#2f2214] text-amber-200'
                    : 'border-[#5a442e] bg-[#181310] text-[#a99a82] hover:border-amber-400'
                }`}
              >
                {label}
              </button>
            ))}
            <span className="ml-auto text-[9.5px] text-[#a99a82]">
              {searchQuery
                ? `${searchMatchCount} panel${searchMatchCount === 1 ? '' : 's'} match`
                : `${OPTIONS_SECTION_INDEX.length} panels`}
            </span>
          </div>
          {searchQuery && searchMatchCount === 0 && (
            <p className="text-[10px] text-rose-200">
              No option panel matches “{optionsSearch.trim()}”. Try: subtitle, rarity, hover,
              preview, speed, sound, cloud, scale.
            </p>
          )}
        </div>

        {/* ALWAYS-VISIBLE MASTER STORE ALL THINGS & SAVE UPGRADES CARD */}
        {(onSaveAllAsGlobalDefault || onSaveAsGlobalDefault || onExportBackup) && (
          <div className="mb-3 p-3.5 rounded-xl border-2 border-[#b58b4b] bg-gradient-to-b from-[#2e241c] to-[#1a1410] shadow-[0_6px_20px_rgba(0,0,0,0.7)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="font-display text-xs font-bold tracking-wider text-[#ffe39f]">
                    STORE ALL THINGS · SAVE UPGRADES &amp; GAME DATA
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#d7c8b0]">
                  Save all <strong>card upgrades &amp; forged cards</strong>, <strong>Heroes Lab upgrades &amp; frames</strong>, <strong>battle decks</strong>, <strong>campaign progress</strong>, and <strong>settings</strong> permanently (local storage, server disk{cloudUser ? ', and cloud sync' : ''}).
                </p>
              </div>
            </div>

            {/* Live Upgrade & Data Telemetry */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
              <div className="flex flex-col p-2 rounded-lg bg-[#14100c] border border-[#5a442e]">
                <span className="text-[#a89981] font-display text-[9px] uppercase tracking-wider">Cards &amp; Upgrades</span>
                <span className="font-mono-nums font-bold text-amber-200 text-xs">
                  {backupCounts?.cards ?? 0} cards
                </span>
                <span className="text-[9px] text-[#8e7e68] truncate">
                  {backupCounts?.forgedCards ?? 0} custom forged
                </span>
              </div>

              <div className="flex flex-col p-2 rounded-lg bg-[#14100c] border border-[#5a442e]">
                <span className="text-[#a89981] font-display text-[9px] uppercase tracking-wider">Hero Upgrades</span>
                <span className="font-mono-nums font-bold text-amber-200 text-xs">
                  {backupCounts?.heroProfiles ?? Object.keys(settings.heroConfig?.heroProfilesByCardId ?? {}).length} profiles
                </span>
                <span className="text-[9px] text-[#8e7e68] truncate">
                  Stats, abilities &amp; frames
                </span>
              </div>

              <div className="flex flex-col p-2 rounded-lg bg-[#14100c] border border-[#5a442e]">
                <span className="text-[#a89981] font-display text-[9px] uppercase tracking-wider">Battle Decks</span>
                <span className="font-mono-nums font-bold text-amber-200 text-xs">
                  {backupCounts?.decks ?? 0} decks
                </span>
                <span className="text-[9px] text-[#8e7e68] truncate">
                  Equipped lead squad
                </span>
              </div>

              <div className="flex flex-col p-2 rounded-lg bg-[#14100c] border border-[#5a442e]">
                <span className="text-[#a89981] font-display text-[9px] uppercase tracking-wider">Campaign</span>
                <span className="font-mono-nums font-bold text-emerald-300 text-xs">
                  {backupCounts?.campaignStages ?? 0} cleared
                </span>
                <span className="text-[9px] text-[#8e7e68] truncate">
                  {backupCounts?.campaignUnlocked ?? 0} unlocked cards
                </span>
              </div>
            </div>

            {/* Primary One-Click Store & Backup Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
              {(onSaveAllAsGlobalDefault || onSaveAsGlobalDefault) && (
                <button
                  type="button"
                  data-testid="store-all-things-btn"
                  disabled={isSavingGlobalDefault}
                  onClick={handleSaveAsGlobalDefaultClick}
                  className="btn-bronze-orange py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 font-display text-[11px] font-bold tracking-wider text-white shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-amber-200" />
                  {isSavingGlobalDefault ? 'STORING ALL...' : 'STORE ALL THINGS (SAVE UPGRADES)'}
                </button>
              )}

              <button
                type="button"
                data-testid="backup-all-json-btn"
                disabled={isBackupBusy}
                onClick={handleExportFullGameUnified}
                className="btn-bronze-purple py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 font-display text-[11px] font-bold tracking-wider text-amber-100 shadow-md cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4 text-amber-200" />
                BACKUP ALL (JSON)
              </button>

              <button
                type="button"
                data-testid="restore-all-json-btn"
                disabled={isBackupBusy || !onImportBackup}
                onClick={() => restoreAllInputRef.current?.click()}
                className="btn-bronze-gold py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 font-display text-[11px] font-bold tracking-wider text-amber-100 shadow-md cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-4 h-4 text-amber-200" />
                {isBackupBusy ? 'RESTORING...' : 'RESTORE ALL (JSON)'}
              </button>
            </div>

            <input
              ref={restoreAllInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFullGame}
              className="hidden"
              aria-label="Restore full game backup JSON"
            />

            {globalDefaultStatus && (
              <p
                role={globalDefaultStatus.type === 'error' ? 'alert' : 'status'}
                className={`px-2.5 py-1.5 rounded border text-[10.5px] leading-snug ${
                  globalDefaultStatus.type === 'error'
                    ? 'border-rose-400/50 bg-rose-950/50 text-rose-200'
                    : 'border-emerald-400/50 bg-emerald-950/45 text-emerald-200'
                }`}
              >
                {globalDefaultStatus.text}
              </p>
            )}
            {backupMessage && (
              <p role="status" className="text-[10.5px] text-emerald-300 leading-relaxed">
                {backupMessage}
              </p>
            )}
            {backupError && (
              <p role="alert" className="text-[10.5px] text-rose-300 leading-relaxed">
                {backupError}
              </p>
            )}
          </div>
        )}

        {/* Expand / Collapse All + Save Global Default Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
          <span className="text-[10px] font-display tracking-wider text-[#a99a82]">
            ALL PANELS
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(onSaveAllAsGlobalDefault || onSaveAsGlobalDefault) && (
              <button
                type="button"
                data-testid="save-global-default-btn"
                disabled={isSavingGlobalDefault}
                onClick={handleSaveAsGlobalDefaultClick}
                className="px-2.5 py-1 rounded border border-emerald-400/60 bg-[#10261b] hover:border-emerald-300 text-[9.5px] font-display font-bold tracking-wider text-emerald-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3 h-3 text-amber-200" />
                {isSavingGlobalDefault ? 'SAVING ALL...' : 'SAVE ALL AS GLOBAL DEFAULT'}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSetAllSectionsOpen(true)}
              className="px-2.5 py-1 rounded border border-amber-500/45 bg-[#231910] text-[9.5px] font-display font-bold tracking-wider text-amber-200 hover:border-amber-300 cursor-pointer"
            >
              EXPAND ALL
            </button>
            <button
              type="button"
              onClick={() => handleSetAllSectionsOpen(false)}
              className="px-2.5 py-1 rounded border border-[#5a442e] bg-[#181310] text-[9.5px] font-display font-bold tracking-wider text-[#a99a82] hover:border-[#8e6e43] cursor-pointer"
            >
              COLLAPSE ALL
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {/* IMPORT / EXPORT & SELECTIVE BACKUP Section */}
          <OptionsSection
            title="STORE ALL THINGS · CATEGORY BACKUP & RESTORE"
            icon={<Database className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('store-all-data')} hidden={!sectionMatchesSearch('store-all-data')}
            onToggle={() => handleToggleSection('store-all-data')}
          >
            <div className="space-y-3">
              {/* Quick Upgrade & Testing Toggles */}
              <div className="p-2.5 rounded-lg bg-[#14100c] border border-[#5a442e] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10.5px] font-display font-bold tracking-wider text-[#f3cf88]">
                      QUICK TESTING UPGRADES (SAVED WITH SETTINGS)
                    </div>
                    <p className="text-[9.5px] text-[#a99a82]">
                      Toggle test upgrades directly before clicking Store All Things.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={settings.allCardsCostOnePower ?? false}
                    onClick={() => {
                      const next = !(settings.allCardsCostOnePower ?? false);
                      soundEngine.playToggle(next);
                      onUpdateSettings({ ...settings, allCardsCostOnePower: next });
                    }}
                    className={`px-2.5 py-1.5 rounded border text-[10px] font-display font-bold tracking-wider cursor-pointer transition-colors ${
                      settings.allCardsCostOnePower
                        ? 'border-sky-400 bg-sky-950/60 text-sky-200'
                        : 'border-[#5a442e] bg-[#1b1510] text-[#a99a82] hover:border-amber-400/60'
                    }`}
                  >
                    1 POWER COST: {settings.allCardsCostOnePower ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={settings.heroesNeverDie ?? false}
                    onClick={() => {
                      const next = !(settings.heroesNeverDie ?? false);
                      soundEngine.playToggle(next);
                      onUpdateSettings({ ...settings, heroesNeverDie: next });
                    }}
                    className={`px-2.5 py-1.5 rounded border text-[10px] font-display font-bold tracking-wider cursor-pointer transition-colors ${
                      settings.heroesNeverDie
                        ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
                        : 'border-[#5a442e] bg-[#1b1510] text-[#a99a82] hover:border-amber-400/60'
                    }`}
                  >
                    HEROES NEVER DIE: {settings.heroesNeverDie ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const current = settings.powerPerTurnGrowth ?? 2;
                      const steps = [1, 2, 3, 5, 10];
                      const nextIdx = (steps.indexOf(current) + 1) % steps.length;
                      const nextVal = steps[nextIdx];
                      soundEngine.playClick();
                      onUpdateSettings({ ...settings, powerPerTurnGrowth: nextVal });
                    }}
                    title="Click to cycle Power growth per turn (+1 / +2 / +3 / +5 / +10)"
                    className={`px-2.5 py-1.5 rounded border text-[10px] font-display font-bold tracking-wider cursor-pointer transition-colors ${
                      (settings.powerPerTurnGrowth ?? 2) !== 2
                        ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                        : 'border-[#5a442e] bg-[#1b1510] text-[#a99a82] hover:border-amber-400/60'
                    }`}
                  >
                    POWER / TURN: +{settings.powerPerTurnGrowth ?? 2}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#4a3a27]">
                <p className="text-[10.5px] leading-relaxed text-[#b8aa93]">
                  Customize categories below to export a targeted JSON backup file, or pick which data to restore when importing.
                </p>
                <span className="shrink-0 text-[9.5px] font-mono-nums font-bold px-2 py-0.5 rounded bg-[#181310] border border-[#5a442e] text-amber-200">
                  {selectedCategoryCount}/{BACKUP_CATEGORY_OPTIONS.length}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-display font-bold tracking-wider text-[#d9ccb4]">
                  INCLUDE IN BACKUP FILE
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAllBackupCategories(true)}
                    className="px-2 py-1 rounded border border-[#6e563a] bg-[#2a2420] text-[9.5px] font-display font-bold tracking-wider text-amber-200 hover:border-amber-400 cursor-pointer"
                  >
                    CHECK ALL
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllBackupCategories(false)}
                    className="px-2 py-1 rounded border border-[#5a442e] bg-[#181310] text-[9.5px] font-display font-bold tracking-wider text-[#a99a82] hover:border-[#8e6e43] cursor-pointer"
                  >
                    CLEAR
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                {BACKUP_CATEGORY_OPTIONS.map((opt) => {
                  const checked = selectedBackupCategories[opt.id];
                  const meta = getCategoryMetaLabel(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-all cursor-pointer select-none ${
                        checked
                          ? 'bg-[#261c12] border-amber-500/60 shadow-[0_0_10px_rgba(245,158,11,0.12)]'
                          : 'bg-[#15110e] border-[#3d2e20] opacity-75 hover:opacity-100 hover:border-[#6e563a]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBackupCategory(opt.id)}
                        className="sr-only"
                        aria-label={opt.label}
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-amber-500 border-amber-300 text-[#1a1106]'
                            : 'bg-[#120e0b] border-[#6e563a] text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            className={`font-display text-[11px] font-bold tracking-wider ${
                              checked ? 'text-[#f3cf88]' : 'text-[#b8aa93]'
                            }`}
                          >
                            {opt.label}
                          </span>
                          {meta && (
                            <span className="text-[9.5px] font-mono-nums text-[#a99a82]">
                              {meta}
                            </span>
                          )}
                        </div>
                        <p className="text-[9.5px] leading-snug text-[#a99a82] mt-0.5">
                          {opt.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={isBackupBusy || selectedCategoryCount === 0}
                  onClick={handleExportAllData}
                  className="btn-bronze-gold py-2.5 px-2 rounded-md flex items-center justify-center gap-1.5 font-display text-[10.5px] font-bold tracking-wider text-amber-100 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" />
                  EXPORT SELECTED
                </button>
                <button
                  type="button"
                  disabled={isBackupBusy || selectedCategoryCount === 0}
                  onClick={() => importInputRef.current?.click()}
                  className="btn-bronze-stone py-2.5 px-2 rounded-md flex items-center justify-center gap-1.5 font-display text-[10.5px] font-bold tracking-wider text-[#f3ead8] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {isBackupBusy ? 'IMPORTING...' : 'IMPORT FILE'}
                </button>
              </div>

              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportAllData}
                className="hidden"
                aria-label="Import game data backup"
              />

              {backupMessage && (
                <p role="status" className="text-[10.5px] text-emerald-300 leading-relaxed">
                  {backupMessage}
                </p>
              )}
              {backupError && (
                <p role="alert" className="text-[10.5px] text-rose-300 leading-relaxed">
                  {backupError}
                </p>
              )}
            </div>
          </OptionsSection>

          {/* CLOUD SAVE SYNC Section */}
          {(onCloudSignIn || onCloudSignOut) && (
            <OptionsSection
              title="CLOUD SAVE SYNC (AUTO ACROSS DEVICES)"
              icon={<Cloud className="w-5 h-5 text-sky-300" />}
              isOpen={isSectionOpen('cloud-sync')} hidden={!sectionMatchesSearch('cloud-sync')}
              onToggle={() => handleToggleSection('cloud-sync')}
            >
              <p className="text-[10.5px] leading-relaxed text-[#b8aa93] mb-3">
                Sign in with Google to automatically save and sync your cards, Player &amp; Enemy decks, settings, and character ability presets across PCs without manual JSON exports.
              </p>

              {cloudUser ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#14110e] border border-sky-500/35">
                    {cloudUser.photoURL ? (
                      <img
                        src={cloudUser.photoURL}
                        alt={cloudUser.displayName || 'Profile'}
                        className="w-8 h-8 rounded-full border border-sky-300/60 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-sky-900/60 border border-sky-400/50 flex items-center justify-center text-sky-200 font-display text-xs font-bold shrink-0">
                        {(cloudUser.displayName || cloudUser.email || 'C')[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#f3ead8] truncate">
                        {cloudUser.displayName || 'Commander'}
                      </div>
                      {cloudUser.email && (
                        <div className="text-[10px] text-[#a99a82] truncate">
                          {cloudUser.email}
                        </div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded text-[9.5px] font-display font-bold tracking-wider border ${
                        cloudSyncStatus === 'syncing'
                          ? 'bg-sky-950/60 border-sky-400/60 text-sky-200'
                          : cloudSyncStatus === 'error'
                            ? 'bg-rose-950/60 border-rose-400/60 text-rose-200'
                            : 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                      }`}
                    >
                      {cloudSyncStatus === 'syncing'
                        ? 'SYNCING...'
                        : cloudSyncStatus === 'error'
                          ? 'SYNC ERROR'
                          : 'CLOUD SYNCED'}
                    </span>
                  </div>

                  {cloudLastSyncedAt && (
                    <div className="text-[10px] text-[#a99a82]">
                      Last cloud sync: {new Date(cloudLastSyncedAt).toLocaleTimeString()}
                    </div>
                  )}
                  {cloudSyncMessage && (
                    <div className="text-[10px] text-sky-200">{cloudSyncMessage}</div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={cloudSyncStatus === 'syncing'}
                      onClick={() => {
                        soundEngine.playClick();
                        void onCloudSyncNow?.();
                      }}
                      className="btn-bronze-gold py-2 px-3 rounded-md flex items-center justify-center gap-1.5 font-display text-[10.5px] font-bold tracking-wider text-amber-100 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                      SYNC NOW
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        void onCloudSignOut?.();
                      }}
                      className="btn-bronze-stone py-2 px-3 rounded-md flex items-center justify-center gap-1.5 font-display text-[10.5px] font-bold tracking-wider text-[#f3ead8] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      SIGN OUT
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={cloudSyncStatus === 'syncing'}
                    onClick={() => {
                      soundEngine.playClick();
                      void onCloudSignIn?.();
                    }}
                    className="w-full py-2.5 px-4 rounded-lg border border-sky-400/70 bg-gradient-to-b from-sky-800/80 to-sky-950/90 hover:brightness-110 flex items-center justify-center gap-2 font-display text-xs font-bold tracking-wider text-sky-50 cursor-pointer shadow-[0_0_14px_rgba(56,189,248,0.28)] disabled:opacity-50"
                  >
                    <LogIn className="w-4 h-4 text-sky-300" />
                    {cloudSyncStatus === 'syncing' ? 'CONNECTING...' : 'SIGN IN WITH GOOGLE (AUTO-SYNC)'}
                  </button>
                  {cloudSyncMessage && (
                    <div className="text-[10px] text-rose-300">{cloudSyncMessage}</div>
                  )}
                </div>
              )}
            </OptionsSection>
          )}

          {/* SOUND Slider Section */}
          <OptionsSection
            title="SOUND"
            icon={<Volume2 className="w-5 h-5 text-[#e6b96d]" />}
            isOpen={isSectionOpen('sound')} hidden={!sectionMatchesSearch('sound')}
            onToggle={() => handleToggleSection('sound')}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-[#cbb89a]">Adjust Sound</span>
            </div>

            <div className="flex items-center gap-3">
              <input
                id="sound-volume-slider"
                type="range"
                min={0}
                max={100}
                value={settings.soundVolume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Adjust Sound Volume"
                className="fantasy-slider flex-1 cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${settings.soundVolume}%, #14100d ${settings.soundVolume}%)`,
                }}
              />
              <span className="w-12 text-right font-mono-nums text-sm font-bold text-amber-200">
                {settings.soundVolume}%
              </span>
            </div>

            <div className="mt-3 pt-3 border-t border-[#3b2d1f] flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[#d9ccb4]">
                AMBIENT SOUNDSCAPE
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.ambientEnabled}
                aria-label="Ambient Soundscape"
                onClick={() => {
                  const next = !settings.ambientEnabled;
                  soundEngine.playToggle(next);
                  onUpdateSettings({ ...settings, ambientEnabled: next });
                }}
                className={`px-3 py-1 rounded text-[11px] font-display font-bold tracking-wider border cursor-pointer transition-colors ${
                  settings.ambientEnabled
                    ? 'bg-emerald-900/80 border-emerald-400/70 text-emerald-200'
                    : 'bg-[#251f1b] border-[#5f4b32] text-[#a99a82]'
                }`}
              >
                {settings.ambientEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </OptionsSection>

          {/* HAND CARD HOVER Behaviour Section */}
          <OptionsSection
            title="HAND CARD HOVER"
            icon={
              settings.handPreviewMode === 'enlarge' ? (
                <Maximize2 className="w-4 h-4 text-[#e6b96d]" />
              ) : (
                <Eye className="w-4 h-4 text-[#e6b96d]" />
              )
            }
            isOpen={isSectionOpen('hand-card-hover')} hidden={!sectionMatchesSearch('hand-card-hover')}
            onToggle={() => handleToggleSection('hand-card-hover')}
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={settings.handPreviewMode === 'preview'}
                onClick={() => {
                  soundEngine.playToggle(false);
                  onUpdateSettings({ ...settings, handPreviewMode: 'preview' });
                }}
                className={`py-2 px-2 rounded-lg border text-[11px] font-display font-bold tracking-wider cursor-pointer transition-colors flex flex-col items-center gap-1 ${
                  settings.handPreviewMode === 'preview'
                    ? 'bg-amber-900/70 border-amber-400/70 text-amber-100'
                    : 'bg-[#251f1b] border-[#5f4b32] text-[#a99a82] hover:border-[#8e6e43]'
                }`}
              >
                <Eye className="w-4 h-4" />
                PREVIEW CARD
              </button>
              <button
                type="button"
                aria-pressed={settings.handPreviewMode === 'enlarge'}
                onClick={() => {
                  soundEngine.playToggle(true);
                  onUpdateSettings({ ...settings, handPreviewMode: 'enlarge' });
                }}
                className={`py-2 px-2 rounded-lg border text-[11px] font-display font-bold tracking-wider cursor-pointer transition-colors flex flex-col items-center gap-1 ${
                  settings.handPreviewMode === 'enlarge'
                    ? 'bg-amber-900/70 border-amber-400/70 text-amber-100'
                    : 'bg-[#251f1b] border-[#5f4b32] text-[#a99a82] hover:border-[#8e6e43]'
                }`}
              >
                <Maximize2 className="w-4 h-4" />
                ENLARGE
              </button>
            </div>
          </OptionsSection>

          {/* BATTLE FIELD SIZES Section */}
          <OptionsSection
            title="BATTLE FIELD SIZES"
            icon={<Layout className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('battle-field-sizes')} hidden={!sectionMatchesSearch('battle-field-sizes')}
            onToggle={() => handleToggleSection('battle-field-sizes')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              Adjust the size of cards and elements on the battlefield. Range: 60% to 150%.
            </p>
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">MONSTER SLOTS</span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.monsterSlotScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.1}
                value={settings.monsterSlotScale}
                onChange={(e) => onUpdateSettings({ ...settings, monsterSlotScale: Number(e.target.value) })}
                aria-label="Monster Slot Scale"
                className="fantasy-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${((settings.monsterSlotScale - 0.6) / 0.9) * 100}%, #14100d ${((settings.monsterSlotScale - 0.6) / 0.9) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>60%</span>
                <span>150%</span>
              </div>

              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">HERO SLOTS</span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.heroSlotScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.1}
                value={settings.heroSlotScale}
                onChange={(e) => onUpdateSettings({ ...settings, heroSlotScale: Number(e.target.value) })}
                aria-label="Hero Slot Scale"
                className="fantasy-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${((settings.heroSlotScale - 0.6) / 0.9) * 100}%, #14100d ${((settings.heroSlotScale - 0.6) / 0.9) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>60%</span>
                <span>150%</span>
              </div>

              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">HAND CARDS</span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.handCardScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.1}
                value={settings.handCardScale}
                onChange={(e) => onUpdateSettings({ ...settings, handCardScale: Number(e.target.value) })}
                aria-label="Hand Card Scale"
                className="fantasy-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${((settings.handCardScale - 0.6) / 0.9) * 100}%, #14100d ${((settings.handCardScale - 0.6) / 0.9) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>60%</span>
                <span>150%</span>
              </div>

              {/* SPELL HAND SIZE (WIDTH & HEIGHT) + HIGHLIGHT THICKNESS */}
              <div className="mt-3 p-3 rounded-lg bg-[#161b18]/80 border border-emerald-500/35 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-display font-bold tracking-wider text-emerald-300">
                    SPELL HAND SIZE &amp; HIGHLIGHT
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        spellHandWidthScale: 1.0,
                        spellHandHeightScale: 1.0,
                        spellHighlightThickness: 1.5,
                      })
                    }
                    className="text-[9.5px] font-display font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    RESET SPELLS
                  </button>
                </div>
                <p className="text-[9.5px] text-[#a99a82] leading-snug">
                  Adjust Spell Scroll visual width, height, and playable blue highlight thickness to match Monster cards cleanly (outer slot dimensions stay identical so neighboring cards never shift).
                </p>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10.5px] font-semibold tracking-wide text-[#d9ccb4]">SPELL CARD WIDTH</span>
                    <span className="font-mono-nums text-[11px] font-bold text-emerald-200">
                      {Math.round((settings.spellHandWidthScale ?? 1.0) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.02}
                    value={settings.spellHandWidthScale ?? 1.0}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        spellHandWidthScale: Number(e.target.value),
                      })
                    }
                    aria-label="Spell Card Width Scale"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #10b981 ${(((settings.spellHandWidthScale ?? 1.0) - 0.7) / 0.8) * 100}%, #14100d ${(((settings.spellHandWidthScale ?? 1.0) - 0.7) / 0.8) * 100}%)`,
                    }}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10.5px] font-semibold tracking-wide text-[#d9ccb4]">SPELL CARD HEIGHT</span>
                    <span className="font-mono-nums text-[11px] font-bold text-emerald-200">
                      {Math.round((settings.spellHandHeightScale ?? 1.0) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.02}
                    value={settings.spellHandHeightScale ?? 1.0}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        spellHandHeightScale: Number(e.target.value),
                      })
                    }
                    aria-label="Spell Card Height Scale"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #10b981 ${(((settings.spellHandHeightScale ?? 1.0) - 0.7) / 0.8) * 100}%, #14100d ${(((settings.spellHandHeightScale ?? 1.0) - 0.7) / 0.8) * 100}%)`,
                    }}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10.5px] font-semibold tracking-wide text-[#d9ccb4]">SPELL BLUE HIGHLIGHT THICKNESS</span>
                    <span className="font-mono-nums text-[11px] font-bold text-sky-300">
                      {(settings.spellHighlightThickness ?? 1.5).toFixed(1)} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.5}
                    value={settings.spellHighlightThickness ?? 1.5}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        spellHighlightThickness: Number(e.target.value),
                      })
                    }
                    aria-label="Spell Highlight Thickness"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #60a5fa ${((settings.spellHighlightThickness ?? 1.5) / 6) * 100}%, #14100d ${((settings.spellHighlightThickness ?? 1.5) / 6) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between gap-1.5 mt-1.5">
                    {[
                      { label: 'Off (0px)', val: 0 },
                      { label: 'Monster Match (1.5px)', val: 1.5 },
                      { label: 'Medium (3px)', val: 3 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            ...settings,
                            spellHighlightThickness: preset.val,
                          })
                        }
                        className={`flex-1 py-1 rounded text-[9px] font-display font-bold border cursor-pointer transition-colors ${
                          (settings.spellHighlightThickness ?? 1.5) === preset.val
                            ? 'bg-sky-900/60 border-sky-400 text-sky-100'
                            : 'bg-[#1a1612] border-[#493b2a] text-[#a99a82] hover:border-sky-400/50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">ENEMY HAND CARDS</span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.enemyHandCardScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.1}
                value={settings.enemyHandCardScale}
                onChange={(e) => onUpdateSettings({ ...settings, enemyHandCardScale: Number(e.target.value) })}
                aria-label="Enemy Hand Card Scale"
                className="fantasy-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${((settings.enemyHandCardScale - 0.6) / 0.9) * 100}%, #14100d ${((settings.enemyHandCardScale - 0.6) / 0.9) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>60%</span>
                <span>150%</span>
              </div>

              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">DECK PILES</span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.deckScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.1}
                value={settings.deckScale}
                onChange={(e) => onUpdateSettings({ ...settings, deckScale: Number(e.target.value) })}
                aria-label="Deck Scale"
                className="fantasy-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${((settings.deckScale - 0.6) / 0.9) * 100}%, #14100d ${((settings.deckScale - 0.6) / 0.9) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>60%</span>
                <span>150%</span>
              </div>

              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">GRAVEYARD PILES</span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.graveyardScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.1}
                value={settings.graveyardScale}
                onChange={(e) => onUpdateSettings({ ...settings, graveyardScale: Number(e.target.value) })}
                aria-label="Graveyard Scale"
                className="fantasy-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${((settings.graveyardScale - 0.6) / 0.9) * 100}%, #14100d ${((settings.graveyardScale - 0.6) / 0.9) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>60%</span>
                <span>150%</span>
              </div>

              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">SLOT GAP SPACING</span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.slotGapScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={settings.slotGapScale}
                onChange={(e) => onUpdateSettings({ ...settings, slotGapScale: Number(e.target.value) })}
                aria-label="Slot Gap Scale"
                className="fantasy-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${((settings.slotGapScale - 0.5) / 1.5) * 100}%, #14100d ${((settings.slotGapScale - 0.5) / 1.5) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>50%</span>
                <span>200%</span>
              </div>

              <div className="mt-4 pt-4 border-t border-[#3b2d1f]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">PREVIEW POSITION</span>
                  <span className="font-mono-nums text-[10px] font-bold text-amber-200">
                    {settings.previewPositionMode === 'follow-card' ? 'FOLLOW CARD' : 'CENTER SCREEN'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={settings.previewPositionMode === 'center'}
                    onClick={() => onUpdateSettings({ ...settings, previewPositionMode: 'center' })}
                    className={`py-2 px-2 rounded-lg border text-[10px] font-display font-bold tracking-wider cursor-pointer transition-colors ${
                      settings.previewPositionMode === 'center'
                        ? 'bg-amber-900/70 border-amber-400/70 text-amber-100'
                        : 'bg-[#251f1b] border-[#5f4b32] text-[#a99a82] hover:border-[#8e6e43]'
                    }`}
                  >
                    CENTER SCREEN
                  </button>
                  <button
                    type="button"
                    aria-pressed={settings.previewPositionMode === 'follow-card'}
                    onClick={() => onUpdateSettings({ ...settings, previewPositionMode: 'follow-card' })}
                    className={`py-2 px-2 rounded-lg border text-[10px] font-display font-bold tracking-wider cursor-pointer transition-colors ${
                      settings.previewPositionMode === 'follow-card'
                        ? 'bg-amber-900/70 border-amber-400/70 text-amber-100'
                        : 'bg-[#251f1b] border-[#5f4b32] text-[#a99a82] hover:border-[#8e6e43]'
                    }`}
                  >
                    FOLLOW CARD
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#3b2d1f]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">SMALL PREVIEW SIZE (DIRECT HOVER)</span>
                  <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.smallHoverScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={1.5}
                  step={0.05}
                  value={settings.smallHoverScale}
                  onChange={(e) => onUpdateSettings({ ...settings, smallHoverScale: Number(e.target.value) })}
                  aria-label="Small Preview Size"
                  className="fantasy-slider w-full cursor-pointer"
                  style={{
                    background: `linear-gradient(90deg, #e59a34 ${((settings.smallHoverScale - 1.0) / 0.5) * 100}%, #14100d ${((settings.smallHoverScale - 1.0) / 0.5) * 100}%)`,
                  }}
                />
                <div className="flex justify-between text-[10px] text-[#a99a82] mt-1">
                  <span>100%</span>
                  <span>150%</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#3b2d1f]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">RIGHT-CLICK PREVIEW SIZE (BIG PREVIEW)</span>
                  <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.rightClickPreviewScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={settings.rightClickPreviewScale}
                  onChange={(e) => onUpdateSettings({ ...settings, rightClickPreviewScale: Number(e.target.value) })}
                  aria-label="Right-Click Preview Size"
                  className="fantasy-slider w-full cursor-pointer"
                  style={{
                    background: `linear-gradient(90deg, #e59a34 ${((settings.rightClickPreviewScale - 0.5) / 1.5) * 100}%, #14100d ${((settings.rightClickPreviewScale - 0.5) / 1.5) * 100}%)`,
                  }}
                />
                <div className="flex justify-between text-[10px] text-[#a99a82] mt-1">
                  <span>50%</span>
                  <span>200%</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#3b2d1f]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">HOVER PREVIEW SIZE (LONGER HOVER)</span>
                  <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round(settings.hoverPreviewScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={settings.hoverPreviewScale}
                  onChange={(e) => onUpdateSettings({ ...settings, hoverPreviewScale: Number(e.target.value) })}
                  aria-label="Hover Preview Size"
                  className="fantasy-slider w-full cursor-pointer"
                  style={{
                    background: `linear-gradient(90deg, #e59a34 ${((settings.hoverPreviewScale - 0.5) / 1.5) * 100}%, #14100d ${((settings.hoverPreviewScale - 0.5) / 1.5) * 100}%)`,
                  }}
                />
                <div className="flex justify-between text-[10px] text-[#a99a82] mt-1">
                  <span>50%</span>
                  <span>200%</span>
                </div>
              </div>

              {/* Enlarge mode settings - only shown when enlarge is active */}
              {settings.handPreviewMode === 'enlarge' && (
                <div className="mt-4 pt-4 border-t border-[#3b2d1f]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">ENLARGE SIZE</span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-200">{Math.round((settings.handEnlargeScale - 1) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={1.0}
                    max={2.0}
                    step={0.1}
                    value={settings.handEnlargeScale}
                    onChange={(e) => onUpdateSettings({ ...settings, handEnlargeScale: Number(e.target.value) })}
                    aria-label="Enlarge Size"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #e59a34 ${((settings.handEnlargeScale - 1.0) / 1.0) * 100}%, #14100d ${((settings.handEnlargeScale - 1.0) / 1.0) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-1">
                    <span>100%</span>
                    <span>200%</span>
                  </div>
                </div>
              )}
            </div>
          </OptionsSection>

          {/* HERO ADJUST Section (adjust Type position/size, Power position/size, Hero dimensions & position) */}
          <OptionsSection
            title="HERO ADJUST"
            icon={<Crown className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('hero-adjust')}
            hidden={!sectionMatchesSearch('hero-adjust')}
            onToggle={() => handleToggleSection('hero-adjust')}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] leading-relaxed text-[#a99a82]">
                  Customize Hero Commander scale, width, height, position offsets, and socket emblems (Type &amp; Power).
                </p>
                <button
                  type="button"
                  onClick={handleResetHeroAdjust}
                  className="shrink-0 flex items-center gap-1 px-2 py-1 rounded bg-[#1c1510] hover:bg-[#2e2016] border border-[#523d24] text-[#d9ccb4] hover:text-amber-200 text-[10px] font-bold tracking-wider cursor-pointer transition-colors shadow-sm"
                  title="Reset all Hero adjustments to standard defaults"
                >
                  <RotateCcw className="w-3 h-3 text-amber-400" />
                  RESET HERO ADJUST
                </button>
              </div>

              {/* Live Hero Medallion Interactive Preview Box */}
              <div className="rounded-xl border border-[#483723] bg-gradient-to-b from-[#161210] to-[#0b0908] p-3 shadow-inner">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <Crosshair className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-[10px] font-bold tracking-wider text-amber-200">
                      LIVE HERO PREVIEW
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewHeroSide(previewHeroSide === 'player' ? 'enemy' : 'player')}
                      className="px-2 py-0.5 rounded border border-[#5a442b] bg-[#1a140f] text-[9px] font-bold text-[#e8dcba] hover:text-amber-300 cursor-pointer transition-colors"
                    >
                      {previewHeroSide === 'player' ? '🛡️ PLAYER HERO' : '⚔️ ENEMY HERO'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFitMode(previewFitMode === 'fit' ? 'actual' : 'fit')}
                      className="px-2 py-0.5 rounded border border-[#5a442b] bg-[#1a140f] text-[9px] font-bold text-[#e8dcba] hover:text-amber-300 cursor-pointer transition-colors"
                      title={previewFitMode === 'fit' ? 'Switch to actual scale preview' : 'Switch to fit box preview'}
                    >
                      {previewFitMode === 'fit' ? 'FIT PREVIEW' : '1:1 SCALE'}
                    </button>
                  </div>
                </div>

                {/* Preview viewport with subtle grid lines */}
                <div className="relative w-full h-56 rounded-lg overflow-hidden bg-[#090b0e] border border-[#2e2419] flex items-center justify-center select-none shadow-[inset_0_0_24px_rgba(0,0,0,0.85)]">
                  {/* Subtle crosshair grid */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(217,155,56,0.3) 1px, transparent 1px), linear-gradient(to bottom, rgba(217,155,56,0.3) 1px, transparent 1px)',
                      backgroundSize: '24px 24px',
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-[1px] bg-amber-500/30"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-0 right-0 h-[1px] bg-amber-500/30"
                  />

                  {/* Rendered Hero Medallion */}
                  <div
                    className="relative flex items-center justify-center transition-transform duration-75"
                    style={
                      previewFitMode === 'fit'
                        ? {
                            transform: `scale(${Math.min(1.0, 180 / Math.max(140, 152 * heroScale * Math.max(heroWidthScale / 100, heroHeightScale / 100)))})`,
                            transformOrigin: 'center center',
                          }
                        : {}
                    }
                  >
                    <div
                      style={{
                        position: 'relative',
                        left: `${heroOffsetX}px`,
                        top: `${heroOffsetY}px`,
                      }}
                    >
                      <HeroCircleMedallion
                        card={previewHeroSide === 'player' ? previewPlayerHeroRef.current : previewEnemyHeroRef.current}
                        cachedArtMap={cachedArtMap}
                        side={previewHeroSide}
                        heroConfig={currentHeroConfig}
                        diameterPx={Math.round(152 * heroScale)}
                        widthPx={Math.round(152 * heroScale * (heroWidthScale / 100))}
                        heightPx={Math.round(152 * heroScale * (heroHeightScale / 100))}
                      />
                    </div>
                  </div>
                </div>

                {/* Status Chips Row */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[9px] text-[#a99a82] font-mono-nums">
                  <span className="px-1.5 py-0.5 rounded bg-[#1f1710] border border-[#3b2a1a] text-amber-200">
                    Scale: {(heroScale * 100).toFixed(0)}% ({heroScale.toFixed(2)}×)
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#1f1710] border border-[#3b2a1a] text-amber-200">
                    Dimensions: {Math.round(152 * heroScale * (heroWidthScale / 100))} × {Math.round(152 * heroScale * (heroHeightScale / 100))}px
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#1f1710] border border-[#3b2a1a] text-amber-200">
                    Pos: ({heroOffsetX > 0 ? `+${heroOffsetX}` : heroOffsetX}, {heroOffsetY > 0 ? `+${heroOffsetY}` : heroOffsetY})
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#1f1710] border border-[#3b2a1a] text-sky-200">
                    Type: {typeSize}% {typeAutoMagnet ? '🧲 Magnet' : 'Manual'} ({typeOffsetX}, {typeOffsetY})
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#1f1710] border border-[#3b2a1a] text-amber-300">
                    Power: {powerSize}% {powerAutoMagnet ? '🧲 Magnet' : 'Manual'} ({powerOffsetX}, {powerOffsetY})
                  </span>
                  <span className={`px-1.5 py-0.5 rounded border ${heroNoAttack ? 'bg-rose-950/50 border-rose-500/40 text-rose-200' : 'bg-[#1f1710] border-[#3b2a1a] text-emerald-200'}`}>
                    Attack: {heroNoAttack ? 'Hidden (Unarmed)' : 'Active'}
                  </span>
                </div>
              </div>

              {/* Group 0: Hero Weapon / No-Attack Mode */}
              <div className="p-3 rounded-lg border border-[#382b1d] bg-[#14100c] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold tracking-wider text-amber-300">
                    HERO NO ATTACK (UNARMED)
                  </div>
                  <p className="text-[9.5px] leading-snug text-[#a99a82] mt-0.5">
                    Hide the Hero&apos;s Attack icon &amp; value when starting unarmed. Future weapon upgrades grant Attack &gt; 0 so it reappears.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={heroNoAttack}
                  aria-label="Hero No Attack Unarmed"
                  onClick={() => updateHeroConfig({ heroNoAttack: !heroNoAttack })}
                  className={`relative inline-flex items-center w-12 h-6 rounded-full border transition-colors cursor-pointer shrink-0 ${
                    heroNoAttack
                      ? 'bg-amber-600 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                      : 'bg-[#221c17] border-[#59432d]'
                  }`}
                >
                  <span
                    className={`inline-block w-4 h-4 rounded-full transition-transform duration-150 ${
                      heroNoAttack
                        ? 'translate-x-6 bg-gradient-to-b from-[#fff3c4] to-[#f59e0b]'
                        : 'translate-x-1 bg-[#837666]'
                    }`}
                  />
                </button>
              </div>

              {/* Group 1: Hero Scale & Proportions */}
              <div className="p-3 rounded-lg border border-[#382b1d] bg-[#14100c] space-y-3">
                <div className="flex items-center justify-between border-b border-[#2d2217] pb-1.5">
                  <span className="text-[11px] font-bold tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                    HERO SCALE &amp; PROPORTIONS
                  </span>
                  <span className="text-[9px] text-[#8e806c]">Capped at 5.0× (500%)</span>
                </div>

                {/* Overall Hero Scale */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      OVERALL HERO SCALE
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                      {Math.round(heroScale * 100)}% ({heroScale.toFixed(2)}×)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={5.0}
                    step={0.05}
                    value={heroScale}
                    onChange={(e) => updateHeroConfig({ heroScale: Number(e.target.value) })}
                    aria-label="Overall Hero Scale"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #e59a34 ${((heroScale - 0.4) / 4.6) * 100}%, #14100d ${((heroScale - 0.4) / 4.6) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>40% (0.4×)</span>
                    <span>100% (Normal)</span>
                    <span>250% (Big)</span>
                    <span>500% (5.0× Max)</span>
                  </div>

                  {/* Quick Scale Presets */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[
                      { label: '1.0× Normal', val: 1.0 },
                      { label: '1.5× Large', val: 1.5 },
                      { label: '2.0× Double', val: 2.0 },
                      { label: '3.0× Giant', val: 3.0 },
                      { label: '4.0× Massive', val: 4.0 },
                      { label: '5.0× Max', val: 5.0 },
                    ].map((p) => (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => updateHeroConfig({ heroScale: p.val })}
                        className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider border cursor-pointer transition-colors ${
                          Math.abs(heroScale - p.val) < 0.04
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-sm'
                            : 'bg-[#1b140e] border-[#443321] text-[#b3a48e] hover:text-amber-200 hover:border-[#63492e]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Width Size */}
                <div className="pt-2 border-t border-[#291f14]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      HERO WIDTH SIZE
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                      {heroWidthScale}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={400}
                    step={1}
                    value={heroWidthScale}
                    onChange={(e) => updateHeroConfig({ heroWidthScale: Number(e.target.value) })}
                    aria-label="Hero Width Size"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #e59a34 ${((heroWidthScale - 40) / 360) * 100}%, #14100d ${((heroWidthScale - 40) / 360) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>40%</span>
                    <span>100% (Default)</span>
                    <span>200%</span>
                    <span>400%</span>
                  </div>
                </div>

                {/* Height Size */}
                <div className="pt-2 border-t border-[#291f14]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      HERO HEIGHT SIZE
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                      {heroHeightScale}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={400}
                    step={1}
                    value={heroHeightScale}
                    onChange={(e) => updateHeroConfig({ heroHeightScale: Number(e.target.value) })}
                    aria-label="Hero Height Size"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #e59a34 ${((heroHeightScale - 40) / 360) * 100}%, #14100d ${((heroHeightScale - 40) / 360) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>40%</span>
                    <span>100% (Default)</span>
                    <span>200%</span>
                    <span>400%</span>
                  </div>
                </div>
              </div>

              {/* Group 2: Hero Battlefield Position (Offsets) */}
              <div className="p-3 rounded-lg border border-[#382b1d] bg-[#14100c] space-y-3">
                <div className="flex items-center justify-between border-b border-[#2d2217] pb-1.5">
                  <span className="text-[11px] font-bold tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Move className="w-3.5 h-3.5 text-amber-400" />
                    HERO POSITION OFFSETS
                  </span>
                  <button
                    type="button"
                    onClick={() => updateHeroConfig({ heroOffsetX: 0, heroOffsetY: 0 })}
                    className="px-2 py-0.5 rounded bg-[#1e1610] hover:bg-[#2c1f15] border border-[#483723] text-[9px] font-bold text-[#d9ccb4] hover:text-amber-200 cursor-pointer transition-colors"
                  >
                    CENTER (0, 0)
                  </button>
                </div>

                {/* Offset X */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      HORIZONTAL POSITION (X)
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                      {heroOffsetX > 0 ? `+${heroOffsetX}` : heroOffsetX}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-250}
                    max={250}
                    step={1}
                    value={heroOffsetX}
                    onChange={(e) => updateHeroConfig({ heroOffsetX: Number(e.target.value) })}
                    aria-label="Hero Horizontal Position X"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #e59a34 ${((heroOffsetX - -250) / 500) * 100}%, #14100d ${((heroOffsetX - -250) / 500) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>-250px (Left)</span>
                    <span>0px (Center)</span>
                    <span>+250px (Right)</span>
                  </div>
                </div>

                {/* Offset Y */}
                <div className="pt-2 border-t border-[#291f14]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      VERTICAL POSITION (Y)
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                      {heroOffsetY > 0 ? `+${heroOffsetY}` : heroOffsetY}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-250}
                    max={250}
                    step={1}
                    value={heroOffsetY}
                    onChange={(e) => updateHeroConfig({ heroOffsetY: Number(e.target.value) })}
                    aria-label="Hero Vertical Position Y"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #e59a34 ${((heroOffsetY - -250) / 500) * 100}%, #14100d ${((heroOffsetY - -250) / 500) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>-250px (Up)</span>
                    <span>0px (Center)</span>
                    <span>+250px (Down)</span>
                  </div>
                </div>
              </div>

              {/* Group 3: Type / Element Socket Adjustments */}
              <div className="p-3 rounded-lg border border-[#382b1d] bg-[#14100c] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2d2217] pb-1.5">
                  <span className="text-[11px] font-bold tracking-wider text-sky-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                    TYPE / ELEMENT EMBLEM (TOP-LEFT)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateHeroConfig(
                          typeAutoMagnet
                            ? { typeAutoMagnet: false }
                            : { typeAutoMagnet: true, typeOffsetX: 0, typeOffsetY: 0 }
                        )
                      }
                      aria-pressed={typeAutoMagnet}
                      title="Magnetically lock Type Emblem onto the circular Hero bezel so it scales and tracks with width, height, and size"
                      className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[9px] font-bold tracking-wider cursor-pointer transition-colors ${
                        typeAutoMagnet
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.28)]'
                          : 'bg-[#1e1610] border-[#483723] text-[#9c8d76] hover:text-[#e8dcba]'
                      }`}
                    >
                      <Magnet className={`w-3 h-3 ${typeAutoMagnet ? 'text-sky-300' : 'text-[#8e806c]'}`} />
                      {typeAutoMagnet ? 'AUTO MAGNET ON' : 'AUTO MAGNET OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateHeroConfig({
                          typeAutoMagnet: true,
                          typeSize: 100,
                          typeOffsetX: 0,
                          typeOffsetY: 0,
                        })
                      }
                      className="px-2 py-0.5 rounded bg-[#1e1610] hover:bg-[#2c1f15] border border-[#483723] text-[9px] font-bold text-[#d9ccb4] hover:text-sky-200 cursor-pointer transition-colors"
                    >
                      RESET TYPE
                    </button>
                  </div>
                </div>

                {typeAutoMagnet && (
                  <p className="text-[9.5px] leading-snug text-sky-200/80 bg-sky-950/35 border border-sky-500/25 rounded px-2 py-1">
                    Auto Magnet is active — Type socket locks magnetically onto the Hero bezel and tracks any width, height, or scale change. Offsets act as subtle fine-tuning.
                  </p>
                )}

                {/* Type Size */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      TYPE EMBLEM SIZE
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-sky-300">
                      {typeSize}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={300}
                    step={1}
                    value={typeSize}
                    onChange={(e) => updateHeroConfig({ typeSize: Number(e.target.value) })}
                    aria-label="Type Emblem Size"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #38bdf8 ${((typeSize - 30) / 270) * 100}%, #14100d ${((typeSize - 30) / 270) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>30%</span>
                    <span>100% (Default)</span>
                    <span>200%</span>
                    <span>300%</span>
                  </div>
                </div>

                {/* Type Offset X */}
                <div className="pt-2 border-t border-[#291f14]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      {typeAutoMagnet ? 'TYPE MAGNET FINE-TUNE (X)' : 'TYPE HORIZONTAL OFFSET (X)'}
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-sky-300">
                      {typeOffsetX > 0 ? `+${typeOffsetX}` : typeOffsetX}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={1}
                    value={typeOffsetX}
                    onChange={(e) => updateHeroConfig({ typeOffsetX: Number(e.target.value) })}
                    aria-label="Type Horizontal Offset X"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #38bdf8 ${((typeOffsetX - -120) / 240) * 100}%, #14100d ${((typeOffsetX - -120) / 240) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>-120px (Left)</span>
                    <span>0px</span>
                    <span>+120px (Right)</span>
                  </div>
                </div>

                {/* Type Offset Y */}
                <div className="pt-2 border-t border-[#291f14]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      {typeAutoMagnet ? 'TYPE MAGNET FINE-TUNE (Y)' : 'TYPE VERTICAL OFFSET (Y)'}
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-sky-300">
                      {typeOffsetY > 0 ? `+${typeOffsetY}` : typeOffsetY}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={1}
                    value={typeOffsetY}
                    onChange={(e) => updateHeroConfig({ typeOffsetY: Number(e.target.value) })}
                    aria-label="Type Vertical Offset Y"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #38bdf8 ${((typeOffsetY - -120) / 240) * 100}%, #14100d ${((typeOffsetY - -120) / 240) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>-120px (Up)</span>
                    <span>0px</span>
                    <span>+120px (Down)</span>
                  </div>
                </div>
              </div>

              {/* Group 4: Power Orb Adjustments */}
              <div className="p-3 rounded-lg border border-[#382b1d] bg-[#14100c] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2d2217] pb-1.5">
                  <span className="text-[11px] font-bold tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    POWER ORB (TOP-RIGHT)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateHeroConfig(
                          powerAutoMagnet
                            ? { powerAutoMagnet: false }
                            : { powerAutoMagnet: true, powerOffsetX: 0, powerOffsetY: 0 }
                        )
                      }
                      aria-pressed={powerAutoMagnet}
                      title="Magnetically lock Power Orb onto the circular Hero bezel so it scales and tracks with width, height, and size"
                      className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[9px] font-bold tracking-wider cursor-pointer transition-colors ${
                        powerAutoMagnet
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.28)]'
                          : 'bg-[#1e1610] border-[#483723] text-[#9c8d76] hover:text-[#e8dcba]'
                      }`}
                    >
                      <Magnet className={`w-3 h-3 ${powerAutoMagnet ? 'text-amber-300' : 'text-[#8e806c]'}`} />
                      {powerAutoMagnet ? 'AUTO MAGNET ON' : 'AUTO MAGNET OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateHeroConfig({
                          powerAutoMagnet: true,
                          powerSize: 100,
                          powerOffsetX: 0,
                          powerOffsetY: 0,
                        })
                      }
                      className="px-2 py-0.5 rounded bg-[#1e1610] hover:bg-[#2c1f15] border border-[#483723] text-[9px] font-bold text-[#d9ccb4] hover:text-amber-200 cursor-pointer transition-colors"
                    >
                      RESET POWER
                    </button>
                  </div>
                </div>

                {powerAutoMagnet && (
                  <p className="text-[9.5px] leading-snug text-amber-200/80 bg-amber-950/35 border border-amber-500/25 rounded px-2 py-1">
                    Auto Magnet is active — Power orb locks magnetically onto the Hero bezel and tracks any width, height, or scale change. Offsets act as subtle fine-tuning.
                  </p>
                )}

                {/* Power Size */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      POWER ORB SIZE
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-300">
                      {powerSize}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={300}
                    step={1}
                    value={powerSize}
                    onChange={(e) => updateHeroConfig({ powerSize: Number(e.target.value) })}
                    aria-label="Power Orb Size"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #f59e0b ${((powerSize - 30) / 270) * 100}%, #14100d ${((powerSize - 30) / 270) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>30%</span>
                    <span>100% (Default)</span>
                    <span>200%</span>
                    <span>300%</span>
                  </div>
                </div>

                {/* Power Offset X */}
                <div className="pt-2 border-t border-[#291f14]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      {powerAutoMagnet ? 'POWER MAGNET FINE-TUNE (X)' : 'POWER HORIZONTAL OFFSET (X)'}
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-300">
                      {powerOffsetX > 0 ? `+${powerOffsetX}` : powerOffsetX}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={1}
                    value={powerOffsetX}
                    onChange={(e) => updateHeroConfig({ powerOffsetX: Number(e.target.value) })}
                    aria-label="Power Horizontal Offset X"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #f59e0b ${((powerOffsetX - -120) / 240) * 100}%, #14100d ${((powerOffsetX - -120) / 240) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>-120px (Left)</span>
                    <span>0px</span>
                    <span>+120px (Right)</span>
                  </div>
                </div>

                {/* Power Offset Y */}
                <div className="pt-2 border-t border-[#291f14]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      {powerAutoMagnet ? 'POWER MAGNET FINE-TUNE (Y)' : 'POWER VERTICAL OFFSET (Y)'}
                    </span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-300">
                      {powerOffsetY > 0 ? `+${powerOffsetY}` : powerOffsetY}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={1}
                    value={powerOffsetY}
                    onChange={(e) => updateHeroConfig({ powerOffsetY: Number(e.target.value) })}
                    aria-label="Power Vertical Offset Y"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #f59e0b ${((powerOffsetY - -120) / 240) * 100}%, #14100d ${((powerOffsetY - -120) / 240) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-0.5">
                    <span>-120px (Up)</span>
                    <span>0px</span>
                    <span>+120px (Down)</span>
                  </div>
                </div>
              </div>
            </div>
          </OptionsSection>

          {/* CARD PREVIEW TIMING Section (hover appear/disappear, detected per card source) */}
          <OptionsSection
            title="CARD PREVIEW TIMING"
            icon={<Eye className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('card-preview-timing')} hidden={!sectionMatchesSearch('card-preview-timing')}
            onToggle={() => handleToggleSection('card-preview-timing')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              Control all three card previews: Small Preview (direct hover scale &amp; time), Longer
              Hover Preview (up to 6s), and Big Preview (right-click).
            </p>
            <div className="space-y-3">
              <div className="pb-3 border-b border-[#3b2d1f] space-y-3">
                <div className="text-[10px] font-display font-bold tracking-wider text-amber-300/90">
                  1. SMALL PREVIEW (DIRECT HOVER SCALE)
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">SMALL PREVIEW — SIZE</span>
                    <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                      {Math.round(settings.smallHoverScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.0}
                    max={1.5}
                    step={0.05}
                    value={settings.smallHoverScale}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, smallHoverScale: Number(e.target.value) })
                    }
                    aria-label="Small Hover Scale Size"
                    className="fantasy-slider w-full cursor-pointer"
                    style={{
                      background: `linear-gradient(90deg, #e59a34 ${((settings.smallHoverScale - 1.0) / 0.5) * 100}%, #14100d ${((settings.smallHoverScale - 1.0) / 0.5) * 100}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] text-[#a99a82] mt-1">
                    <span>100%</span>
                    <span>150%</span>
                  </div>
                </div>
                <FadeSlider
                  label="SMALL PREVIEW — SCALE AFTER"
                  value={settings.smallHoverDelayMs}
                  min={0}
                  max={2000}
                  step={50}
                  onChange={(value) =>
                    onUpdateSettings({ ...settings, smallHoverDelayMs: value })
                  }
                />
                <FadeSlider
                  label="SMALL PREVIEW — SCALE SPEED"
                  value={settings.smallHoverDurationMs}
                  min={50}
                  max={1000}
                  step={25}
                  onChange={(value) =>
                    onUpdateSettings({ ...settings, smallHoverDurationMs: value })
                  }
                />
              </div>

              <div className="text-[10px] font-display font-bold tracking-wider text-amber-300/90">
                2. LONGER HOVER PREVIEW (UP TO 6 SECONDS)
              </div>
              <FadeSlider
                label="HAND — APPEAR AFTER"
                value={settings.handPreviewAppearMs}
                max={6000}
                step={100}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, handPreviewAppearMs: value })
                }
              />
              <FadeSlider
                label="HAND — DISAPPEAR AFTER"
                value={settings.handPreviewDisappearMs}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, handPreviewDisappearMs: value })
                }
              />
              <FadeSlider
                label="FIELD — APPEAR AFTER"
                value={settings.fieldPreviewAppearMs}
                max={6000}
                step={100}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, fieldPreviewAppearMs: value })
                }
              />
              <FadeSlider
                label="FIELD — DISAPPEAR AFTER"
                value={settings.fieldPreviewDisappearMs}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, fieldPreviewDisappearMs: value })
                }
              />
            </div>
          </OptionsSection>

          {/* FADE OPTIONS Section (collapsed by default) */}
          <OptionsSection
            title="FADE OPTIONS"
            icon={<Eye className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('fade-options')} hidden={!sectionMatchesSearch('fade-options')}
            onToggle={() => handleToggleSection('fade-options')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              How fast the big card preview fades in and out. Hand cards default to 400ms, field
              cards to 1000ms in and 500ms out.
            </p>
            <div className="space-y-3">
              <FadeSlider
                label="HAND FADE IN"
                value={settings.handPreviewFadeInMs}
                onChange={(value) => onUpdateSettings({ ...settings, handPreviewFadeInMs: value })}
              />
              <FadeSlider
                label="HAND FADE OUT"
                value={settings.handPreviewFadeOutMs}
                onChange={(value) => onUpdateSettings({ ...settings, handPreviewFadeOutMs: value })}
              />
              <FadeSlider
                label="FIELD FADE IN"
                value={settings.fieldPreviewFadeInMs}
                onChange={(value) => onUpdateSettings({ ...settings, fieldPreviewFadeInMs: value })}
              />
              <FadeSlider
                label="FIELD FADE OUT"
                value={settings.fieldPreviewFadeOutMs}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, fieldPreviewFadeOutMs: value })
                }
              />
            </div>
          </OptionsSection>

          {/* SPEED DRAW CARD Section (collapsed by default) */}
          <OptionsSection
            title="SPEED DRAW CARD"
            icon={<Sparkles className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('speed-draw-card')} hidden={!sectionMatchesSearch('speed-draw-card')}
            onToggle={() => handleToggleSection('speed-draw-card')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              How long the card takes to fly from your deck into your hand, and how long the cards
              already in your hand take to spread aside for it. A lower value is faster. Defaults
              are 2800ms (2.8s) for the draw and 2600ms for the hand.
            </p>
            <FadeSlider
              label="CARD DRAW SPEED"
              value={settings.cardDrawSpeedMs}
              min={600}
              max={6000}
              step={100}
              onChange={(value) => onUpdateSettings({ ...settings, cardDrawSpeedMs: value })}
            />
            <div className="flex justify-between text-[10px] text-[#a99a82]">
              <span>FASTER</span>
              <span>SLOWER</span>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">DRAW MULTIPLE SPEED</span>
                <span className="font-mono-nums text-[11px] font-bold text-amber-200">{settings.drawMultipleSpeed}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                step={1}
                value={settings.drawMultipleSpeed}
                onChange={(e) => onUpdateSettings({ ...settings, drawMultipleSpeed: Number(e.target.value) })}
                aria-label="Draw Multiple Speed"
                className="fantasy-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(90deg, #e59a34 ${((settings.drawMultipleSpeed - 1) / 19) * 100}%, #14100d ${((settings.drawMultipleSpeed - 1) / 19) * 100}%)`,
                }}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82] mt-1">
                <span>SLOWER</span>
                <span>FASTER</span>
              </div>
              <p className="text-[10px] leading-relaxed text-[#a99a82] mt-2">
                When drawing several cards at once (e.g. TERRABANE LVL 6), per-card draw speed is divided by (this value × number of cards). Default 2 gives 10x for 5 cards.
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="CARD DRAG SPEED (ENEMY)"
                value={settings.cardDragSpeedMs}
                min={100}
                max={1500}
                step={50}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, cardDragSpeedMs: value })
                }
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>FASTER</span>
                <span>SLOWER</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="HAND SPREAD SPEED"
                value={settings.handSpreadSpeedMs}
                min={400}
                max={4000}
                step={100}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, handSpreadSpeedMs: value })
                }
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>FASTER</span>
                <span>SLOWER</span>
              </div>
            </div>
          </OptionsSection>

          {/* AI CONTROL SPEED Section */}
          <OptionsSection
            title="AI CONTROL SPEED"
            icon={<Sparkles className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('ai-control-speed')} hidden={!sectionMatchesSearch('ai-control-speed')}
            onToggle={() => handleToggleSection('ai-control-speed')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              How fast the enemy AI acts between draws, summons, and attacks. A lower value is
              faster. Default is 520ms.
            </p>
            <FadeSlider
              label="AI ACTION DELAY"
              value={settings.aiControlSpeedMs}
              min={200}
              max={2000}
              step={20}
              onChange={(value) =>
                onUpdateSettings({ ...settings, aiControlSpeedMs: value })
              }
            />
            <div className="flex justify-between text-[10px] text-[#a99a82]">
              <span>FASTER</span>
              <span>SLOWER</span>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="AI SUMMON DELAY"
                value={settings.aiSummonDelayMs}
                min={100}
                max={3000}
                step={20}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, aiSummonDelayMs: value })
                }
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>FASTER</span>
                <span>SLOWER</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="AI ATTACK DELAY"
                value={settings.aiAttackDelayMs}
                min={100}
                max={3000}
                step={20}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, aiAttackDelayMs: value })
                }
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>FASTER</span>
                <span>SLOWER</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="AI TURN TRANSITION DELAY"
                value={settings.aiTransitionDelayMs}
                min={100}
                max={3000}
                step={20}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, aiTransitionDelayMs: value })
                }
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>FASTER</span>
                <span>SLOWER</span>
              </div>
            </div>
          </OptionsSection>

          {/* BATTLE START INTRO Section */}
          <OptionsSection
            title="BATTLE START INTRO"
            icon={<Sparkles className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('battle-start-intro')} hidden={!sectionMatchesSearch('battle-start-intro')}
            onToggle={() => handleToggleSection('battle-start-intro')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              Cinematic intro: the battlefield fades in, both heroes appear as cards inside rising smoke, then travel into the field and summon. Lower values are faster.
            </p>

            {/* Play the intro, or skip it and go straight to the first draw */}
            <div className="mb-3 pb-3 border-b border-[#3b2d1f] flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                  PLAY BATTLE INTRO
                </span>
                <p className="text-[10px] leading-relaxed text-[#a99a82]">
                  ON shows the hero intro. OFF skips it and goes straight to the first card draw.
                </p>
              </div>
              <button
                type="button"
                aria-pressed={settings.playBattleIntro}
                onClick={() => {
                  soundEngine.playToggle(false);
                  onUpdateSettings({ ...settings, playBattleIntro: !settings.playBattleIntro });
                }}
                className={`shrink-0 px-3 py-1.5 rounded-lg border font-display text-[11px] font-bold tracking-wider cursor-pointer transition-colors ${
                  settings.playBattleIntro
                    ? 'border-amber-300 bg-gradient-to-b from-[#4a3620] to-[#241a10] text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                    : 'border-[#5a442e] bg-[#181310] text-[#a99a82] hover:border-amber-400/70'
                }`}
              >
                {settings.playBattleIntro ? 'ON' : 'OFF'}
              </button>
            </div>
            <FadeSlider
              label="FADE IN SPEED"
              value={settings.introFadeInMs}
              min={300}
              max={3000}
              step={50}
              onChange={(value) => onUpdateSettings({ ...settings, introFadeInMs: value })}
            />
            <div className="flex justify-between text-[10px] text-[#a99a82]">
              <span>FASTER</span>
              <span>SLOWER</span>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="HERO CARD TRANSFORM"
                value={settings.heroCardTransformMs}
                min={300}
                max={3000}
                step={50}
                onChange={(value) => onUpdateSettings({ ...settings, heroCardTransformMs: value })}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>FASTER</span>
                <span>SLOWER</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="HERO PORTRAIT SHOW TIME"
                value={settings.heroPortraitShowMs}
                min={1000}
                max={8000}
                step={100}
                onChange={(value) => onUpdateSettings({ ...settings, heroPortraitShowMs: value })}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>SHORTER</span>
                <span>LONGER</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="HERO SUMMON TRANSITION"
                value={settings.heroSummonTransitionMs}
                min={300}
                max={4000}
                step={50}
                onChange={(value) => onUpdateSettings({ ...settings, heroSummonTransitionMs: value })}
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>FASTER</span>
                <span>SLOWER</span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[#3b2d1f] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                  DIALOGUE TEXT SPEED
                </span>
                <span className="font-mono-nums text-[10px] font-bold uppercase text-amber-300">
                  {settings.dialogueSpeed ?? 'normal'}
                </span>
              </div>
              <p className="text-[10px] leading-relaxed text-[#a99a82]">
                Controls how fast campaign story dialogue writes across the scroll.
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'slow', label: 'SLOW' },
                    { id: 'normal', label: 'NORMAL' },
                    { id: 'fast', label: 'FAST' },
                    { id: 'instant', label: 'INSTANT' },
                  ] as const
                ).map((opt) => {
                  const active = (settings.dialogueSpeed ?? 'normal') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        soundEngine.playToggle(active);
                        onUpdateSettings({ ...settings, dialogueSpeed: opt.id });
                      }}
                      className={`px-2 py-1.5 rounded-lg border font-display text-[10.5px] font-bold tracking-wider cursor-pointer transition-colors ${
                        active
                          ? 'border-amber-300 bg-gradient-to-b from-[#4a3620] to-[#241a10] text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                          : 'border-[#4a3826] bg-[#16120f] text-[#a99a82] hover:border-amber-400/60 hover:text-[#f3ead8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Dialogue Backdrop Transparency Slider */}
              <div className="mt-3 pt-3 border-t border-[#3b2d1f] space-y-1.5">
                {(() => {
                  const pct = Math.round((settings.dialogueBackdropOpacity ?? 0.35) * 100);
                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                          DIALOGUE BACKDROP TRANSPARENCY
                        </span>
                        <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                          {pct}% DARK
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={95}
                        step={5}
                        value={pct}
                        aria-label="Dialogue backdrop transparency"
                        data-testid="dialogue-backdrop-opacity-slider"
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            dialogueBackdropOpacity: Number(e.target.value) / 100,
                          })
                        }
                        className="fantasy-slider w-full cursor-pointer"
                        style={{
                          background: `linear-gradient(90deg, #e59a34 ${(pct / 95) * 100}%, #14100d ${
                            (pct / 95) * 100
                          }%)`,
                        }}
                      />
                      <div className="flex justify-between text-[10px] text-[#a99a82]">
                        <span>CRYSTAL CLEAR (0%)</span>
                        <span>DARK (95%)</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </OptionsSection>

          {/* SUMMON GROW ANIMATION Section */}
          <OptionsSection
            title="SUMMON GROW ANIMATION"
            icon={<Sparkles className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('summon-grow')} hidden={!sectionMatchesSearch('summon-grow')}
            onToggle={() => handleToggleSection('summon-grow')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              A summoned monster now lands at normal size, then grows and settles. Set how long it waits after the summon before that grow starts.
            </p>
            <FadeSlider
              label="GROW START DELAY"
              value={settings.summonEnlargeDelayMs}
              min={0}
              max={2000}
              step={10}
              onChange={(value) => onUpdateSettings({ ...settings, summonEnlargeDelayMs: value })}
            />
            <div className="flex justify-between text-[10px] text-[#a99a82]">
              <span>SOONER</span>
              <span>LATER</span>
            </div>
          </OptionsSection>

          {/* EXPLAIN BANNER & SCROLL WHEEL Section */}
          {/* CARD TEXT & EFFECT BUTTON — subtitle + rarity toggles */}
          <OptionsSection
            title="CARD TEXT & EFFECT BUTTON"
            icon={<Eye className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('card-display')} hidden={!sectionMatchesSearch('card-display')}
            onToggle={() => handleToggleSection('card-display')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              Subtitle = the classification line under the card name plus the italic subtitle pill
              (e.g. “Granite Sentinel”). Hand and field cards are independent here, and previews
              follow the hand/field origin they came from.
            </p>
            {(
              [
                {
                  key: 'disableSubtitleInHand',
                  label: 'DISABLE SUBTITLE — IN HAND',
                  desc: 'Hide the subtitle text on cards in your hand (and hand-origin previews).',
                },
                {
                  key: 'disableNameInHand',
                  label: 'DISABLE TEXT — IN HAND',
                  desc: 'Hide the card name text printed over the artwork in your hand (e.g. “TERRABANE LV1”) — hand cards and hand-origin previews only; field cards keep their name.',
                },
                {
                  key: 'disableSubtitleInField',
                  label: 'DISABLE SUBTITLE — IN FIELD',
                  desc: 'Hide the subtitle text on battlefield cards, heroes, and field-origin previews.',
                },
                {
                  key: 'disableFieldCardHoverScale',
                  label: 'DISABLE FIELD CARD SCALE ON HOVER',
                  desc: 'Field cards stop scaling, lifting and tilting on hover — hovering them does nothing at all. Cards that already acted this turn (spent) never scale on hover either way. Hand cards are unaffected; right-click still opens the big preview.',
                },
                {
                  key: 'disableRarityEffectInField',
                  label: 'DISABLE RARITY EFFECT BUTTON — IN FIELD',
                  desc: 'The rarity gem/crest on battlefield cards and heroes does not show or toggle card effect text (clicking it selects or targets the unit instead). Hand cards and previews keep effect text unless disabled below.',
                },
                {
                  key: 'disableRarityEffectButton',
                  label: 'DISABLE RARITY EFFECT BUTTON',
                  desc: 'The rarity gem/crest stops toggling the effect overlay everywhere: hand, field, small hover preview, normal long-hover preview, and big right-click preview.',
                },
              ] as const
            ).map((item) => {
              const enabled = Boolean(settings[item.key]);
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 pt-3 border-t border-[#3b2d1f] mb-3"
                >
                  <div>
                    <div className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      {item.label}
                    </div>
                    <div className="text-[9.5px] text-[#a99a82]">{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={item.label}
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        [item.key]: !enabled,
                      } as GameSettings)
                    }
                    className={`relative inline-flex items-center w-12 h-6 rounded-full border transition-colors cursor-pointer shrink-0 ${
                      enabled
                        ? 'bg-amber-600 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                        : 'bg-[#221c17] border-[#59432d]'
                    }`}
                  >
                    <span
                      className={`inline-block w-4 h-4 rounded-full transition-transform duration-150 ${
                        enabled
                          ? 'translate-x-6 bg-gradient-to-b from-[#fff3c4] to-[#f59e0b]'
                          : 'translate-x-1 bg-[#837666]'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </OptionsSection>

          <OptionsSection
            title="EXPLAIN BANNER & SCROLL WHEEL"
            icon={<Sparkles className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('explain-banner')} hidden={!sectionMatchesSearch('explain-banner')}
            onToggle={() => handleToggleSection('explain-banner')}
          >
            <p className="text-[10px] leading-relaxed text-[#a99a82] mb-3">
              Configure the top battlefield explain text (turn counter, effect mode, and card hover banner) and the field mouse-wheel selector.
            </p>

            {/* Explain Text Style */}
            <div className="space-y-1.5 mb-3">
              <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                EXPLAIN TEXT STYLE
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'hover-nameplate', label: 'Hover Nameplate (Gold/Onyx)' },
                  { id: 'classic-bronze', label: 'Classic Bronze Plaque' },
                  { id: 'runic-stone', label: 'Runic Dark Stone' },
                  { id: 'minimal-onyx', label: 'Minimal Obsidian' },
                ].map((item) => {
                  const active = (settings.explainTextStyle ?? 'hover-nameplate') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          explainTextStyle: item.id as GameSettings['explainTextStyle'],
                        })
                      }
                      className={`px-2.5 py-1.5 rounded text-[10px] font-display font-bold tracking-wider text-left transition-all cursor-pointer border ${
                        active
                          ? 'bg-[#2f2214] border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                          : 'bg-[#181310] border-[#5a442e] text-[#a99a82] hover:border-[#8f6e43] hover:text-[#d6c4a8]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Explain Text Font */}
            <div className="space-y-1.5 mb-3 pt-3 border-t border-[#3b2d1f]">
              <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                EXPLAIN TEXT FONT
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'display', label: 'Cinzel Display' },
                  { id: 'serif', label: 'Classic Serif' },
                  { id: 'gothic', label: 'Medieval Gothic' },
                  { id: 'sans', label: 'Modern Sans' },
                ].map((item) => {
                  const active = (settings.explainTextFont ?? 'display') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          explainTextFont: item.id as GameSettings['explainTextFont'],
                        })
                      }
                      className={`px-2.5 py-1.5 rounded text-[10px] font-bold tracking-wider text-left transition-all cursor-pointer border ${
                        item.id === 'display' ? 'font-display' : item.id === 'serif' ? 'font-serif' : item.id === 'sans' ? 'font-sans' : 'font-display tracking-[0.18em]'
                      } ${
                        active
                          ? 'bg-[#2f2214] border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                          : 'bg-[#181310] border-[#5a442e] text-[#a99a82] hover:border-[#8f6e43] hover:text-[#d6c4a8]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Show Card Hover in Banner Toggle */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#3b2d1f] mb-3">
              <div>
                <div className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                  SHOW CARD HOVER IN BANNER
                </div>
                <div className="text-[9.5px] text-[#a99a82]">
                  Hovering hand/field cards explains their name in the top banner.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.explainTextHoverEnabled ?? true}
                aria-label="Show Card Hover In Banner"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    explainTextHoverEnabled: !(settings.explainTextHoverEnabled ?? true),
                  })
                }
                className={`relative inline-flex items-center w-12 h-6 rounded-full border transition-colors cursor-pointer shrink-0 ${
                  (settings.explainTextHoverEnabled ?? true)
                    ? 'bg-amber-600 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                    : 'bg-[#221c17] border-[#59432d]'
                }`}
              >
                <span
                  className={`inline-block w-4 h-4 rounded-full transition-transform duration-150 ${
                    (settings.explainTextHoverEnabled ?? true)
                      ? 'translate-x-6 bg-gradient-to-b from-[#fff3c4] to-[#f59e0b]'
                      : 'translate-x-1 bg-[#837666]'
                  }`}
                />
              </button>
            </div>

            {/* Show Card Hover Nameplates Toggle */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#3b2d1f] mb-3">
              <div>
                <div className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                  SHOW CARD HOVER NAMEPLATES
                </div>
                <div className="text-[9.5px] text-[#a99a82]">
                  Display floating name tag directly over cards on the field and hand on hover.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showCardHoverNameplates ?? false}
                aria-label="Show Card Hover Nameplates"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    showCardHoverNameplates: !(settings.showCardHoverNameplates ?? false),
                  })
                }
                className={`relative inline-flex items-center w-12 h-6 rounded-full border transition-colors cursor-pointer shrink-0 ${
                  (settings.showCardHoverNameplates ?? false)
                    ? 'bg-amber-600 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                    : 'bg-[#221c17] border-[#59432d]'
                }`}
              >
                <span
                  className={`inline-block w-4 h-4 rounded-full transition-transform duration-150 ${
                    (settings.showCardHoverNameplates ?? false)
                      ? 'translate-x-6 bg-gradient-to-b from-[#fff3c4] to-[#f59e0b]'
                      : 'translate-x-1 bg-[#837666]'
                  }`}
                />
              </button>
            </div>

            {/* Wheel Display Time Slider */}
            <div className="pt-3 border-t border-[#3b2d1f]">
              <FadeSlider
                label="WHEEL DISPLAY TIME"
                value={settings.scrollWheelDurationMs ?? 2000}
                min={500}
                max={10000}
                step={250}
                onChange={(value) =>
                  onUpdateSettings({ ...settings, scrollWheelDurationMs: value })
                }
              />
              <div className="flex justify-between text-[10px] text-[#a99a82]">
                <span>SHORTER (0.5s)</span>
                <span>LONGER (10s)</span>
              </div>
            </div>
          </OptionsSection>

          {/* BATTLE TESTING Section */}
          <OptionsSection
            title="TESTING"
            icon={<Zap className="w-4 h-4 text-sky-300" />}
            isOpen={isSectionOpen('testing')} hidden={!sectionMatchesSearch('testing')}
            onToggle={() => handleToggleSection('testing')}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold tracking-wide text-[#f3ead8]">
                    ALL CARDS COST 1 POWER (TESTING)
                  </div>
                  <p className="text-[10px] leading-relaxed text-[#a99a82] mt-0.5">
                    Normally cards cost their Power rating and max Power increases by +{settings.powerPerTurnGrowth ?? 2} each turn
                    (Turn 1 = {settings.powerPerTurnGrowth ?? 2}, Turn 10 = {(settings.powerPerTurnGrowth ?? 2) * 10}). Turn this ON to make every card cost 1 Power for testing.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.allCardsCostOnePower ?? false}
                  aria-label="All Cards Cost 1 Power For Testing"
                  onClick={() => {
                    const nextVal = !(settings.allCardsCostOnePower ?? false);
                    soundEngine.playToggle(nextVal);
                    onUpdateSettings({
                      ...settings,
                      allCardsCostOnePower: nextVal,
                    });
                  }}
                  className={`relative inline-flex items-center w-14 h-7 rounded-full border-2 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
                    settings.allCardsCostOnePower
                      ? 'bg-sky-600 border-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.55)]'
                      : 'bg-[#221c17] border-[#59432d]'
                  }`}
                >
                  <span
                    className={`inline-block w-5 h-5 rounded-full transition-transform duration-150 ${
                      settings.allCardsCostOnePower
                        ? 'translate-x-7 bg-gradient-to-b from-[#e0f2fe] to-[#38bdf8]'
                        : 'translate-x-1 bg-[#837666]'
                    }`}
                  />
                </button>
              </div>

              {/* POWER INCREASE PER TURN (GROWTH) */}
              <div className="pt-3 border-t border-[#4b3a26]/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold tracking-wide text-[#f3ead8]">
                      POWER INCREASE PER TURN (GROWTH)
                    </div>
                    <p className="text-[10px] leading-relaxed text-[#a99a82] mt-0.5">
                      Choose how much max Power grows each turn in battle.
                      Turn 1 = {settings.powerPerTurnGrowth ?? 2} · Turn 5 = {(settings.powerPerTurnGrowth ?? 2) * 5} · Turn 10 = {(settings.powerPerTurnGrowth ?? 2) * 10}.
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-mono-nums font-bold px-2 py-0.5 rounded bg-[#0f172a] border border-sky-500/60 text-sky-200">
                    +{settings.powerPerTurnGrowth ?? 2} / Turn
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={1}
                  aria-label="Power Increase Per Turn"
                  value={settings.powerPerTurnGrowth ?? 2}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      powerPerTurnGrowth: Math.max(1, Math.min(20, Math.round(Number(e.target.value)))),
                    })
                  }
                  className="w-full accent-sky-400 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[9px] font-mono-nums text-[#8a7a64]">
                  <span>+1 (Slow)</span>
                  <span>+2 (Default)</span>
                  <span>+10</span>
                  <span>+20 (Max)</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[
                    { value: 1, label: '+1 (Tactical)' },
                    { value: 2, label: '+2 (Default)' },
                    { value: 3, label: '+3 (Fast)' },
                    { value: 5, label: '+5 (Hyper)' },
                    { value: 10, label: '+10 (Blitz)' },
                  ].map((preset) => {
                    const active = (settings.powerPerTurnGrowth ?? 2) === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onUpdateSettings({
                            ...settings,
                            powerPerTurnGrowth: preset.value,
                          });
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-display font-bold tracking-wide border cursor-pointer transition-colors ${
                          active
                            ? 'bg-sky-700/80 border-sky-300 text-sky-100 shadow-[0_0_8px_rgba(56,189,248,0.4)]'
                            : 'bg-[#1e1915] border-[#59432d] text-[#b8aa93] hover:border-sky-400/60 hover:text-sky-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* HEROES NEVER DIE (TESTING) */}
              <div className="pt-3 border-t border-[#4b3a26]/70 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#f3ead8]">
                      <Shield className="w-3.5 h-3.5 text-emerald-400" />
                      <span>HEROES NEVER DIE (TESTING)</span>
                    </div>
                    <p className="text-[10px] leading-relaxed text-[#a99a82] mt-0.5">
                      Prevents hero/commander cards from dying or dropping below 1 HP from attacks, wheel triggers, or DoT ticks. Perfect for testing VFX, scroll wheel interactions, and long combat sequences without losing the board.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.heroesNeverDie ?? false}
                    aria-label="Heroes Never Die For Testing"
                    onClick={() => {
                      const nextVal = !(settings.heroesNeverDie ?? false);
                      soundEngine.playToggle(nextVal);
                      onUpdateSettings({
                        ...settings,
                        heroesNeverDie: nextVal,
                      });
                    }}
                    className={`relative inline-flex items-center w-14 h-7 rounded-full border-2 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                      settings.heroesNeverDie
                        ? 'bg-emerald-600 border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.55)]'
                        : 'bg-[#221c17] border-[#59432d]'
                    }`}
                  >
                    <span
                      className={`inline-block w-5 h-5 rounded-full transition-transform duration-150 ${
                        settings.heroesNeverDie
                          ? 'translate-x-7 bg-gradient-to-b from-[#d1fae5] to-[#10b981]'
                          : 'translate-x-1 bg-[#837666]'
                      }`}
                    />
                  </button>
                </div>

                {settings.heroesNeverDie && (
                  <div className="mt-2.5 p-2.5 rounded border border-emerald-800/40 bg-emerald-950/25 space-y-2">
                    <span className="text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                      Immortality Scope:
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onUpdateSettings({
                            ...settings,
                            heroesNeverDieScope: 'player',
                          });
                        }}
                        className={`px-2.5 py-1.5 rounded text-[10px] font-bold tracking-wide transition-all cursor-pointer ${
                          (settings.heroesNeverDieScope ?? 'player') === 'player'
                            ? 'bg-emerald-600 text-white border border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                            : 'bg-[#1e1915] text-[#bcaaa4] border border-[#59432d] hover:border-emerald-500/50'
                        }`}
                      >
                        PLAYER HERO ONLY
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onUpdateSettings({
                            ...settings,
                            heroesNeverDieScope: 'both',
                          });
                        }}
                        className={`px-2.5 py-1.5 rounded text-[10px] font-bold tracking-wide transition-all cursor-pointer ${
                          settings.heroesNeverDieScope === 'both'
                            ? 'bg-emerald-600 text-white border border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                            : 'bg-[#1e1915] text-[#bcaaa4] border border-[#59432d] hover:border-emerald-500/50'
                        }`}
                      >
                        BOTH HEROES (ENDLESS)
                      </button>
                    </div>
                    <p className="text-[9px] text-[#9ca3af] italic leading-tight">
                      {(settings.heroesNeverDieScope ?? 'player') === 'player'
                        ? 'Your Commander survives all lethal blows. Enemy Commander can be defeated to win.'
                        : 'Both Commanders are immortal. The battle continues endlessly for continuous testing.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </OptionsSection>

          {/* ADMIN Toggle Section */}
          <OptionsSection
            title="ADMIN"
            icon={<Settings className="w-4 h-4 text-[#e6b96d]" />}
            isOpen={isSectionOpen('admin')} hidden={!sectionMatchesSearch('admin')}
            onToggle={() => handleToggleSection('admin')}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-bold tracking-wide text-[#f3ead8]">
                ADMIN ACTIVATE
              </span>

              <button
                type="button"
                role="switch"
                aria-checked={settings.adminActivated}
                aria-label="Admin Activate"
                onClick={handleToggleAdmin}
                className={`relative inline-flex items-center w-16 h-8 rounded-full border-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  settings.adminActivated
                    ? 'bg-emerald-600 border-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.55)]'
                    : 'bg-[#2a2420] border-[#6e563a]'
                }`}
              >
                <span
                  className={`inline-block w-6 h-6 rounded-full border border-amber-100 shadow-md transition-transform duration-150 ${
                    settings.adminActivated
                      ? 'translate-x-8 bg-gradient-to-b from-[#fff3c4] to-[#eab308]'
                      : 'translate-x-1 bg-gradient-to-b from-[#9ca3af] to-[#4b5563]'
                  }`}
                />
              </button>
            </div>

            {/* Revealed Admin Buttons when ADMIN ACTIVATE is ON */}
            {settings.adminActivated && (
              <div className="mt-4 pt-4 border-t border-[#4b3a26] space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenCardForge();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg btn-bronze-crimson flex items-center justify-center gap-2.5 font-display text-sm font-bold tracking-wider text-amber-100 cursor-pointer whitespace-nowrap"
                >
                  <Flame className="w-4 h-4 text-amber-300" />
                  CARD FORGE
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenLibraries();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg btn-bronze-gold flex items-center justify-center gap-2.5 font-display text-sm font-bold tracking-wider text-amber-100 cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-4 h-4 text-amber-300" />
                  CARDS LIBRARIES
                </button>

                {/* POWER badge tuning for the big card views */}
                <div className="pt-3 border-t border-[#4b3a26] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      POWER BADGE TUNING
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playToggle(false);
                        onUpdateSettings({
                          ...settings,
                          powerBadgeScale: 1.0,
                          powerBadgeOffsetX: 0,
                          powerBadgeOffsetY: 0,
                        });
                      }}
                      className="px-2 py-1 rounded border border-[#6e563a] bg-[#2a2420] text-[10px] font-display font-bold tracking-wider text-[#d9ccb4] hover:border-[#8e6e43] cursor-pointer"
                    >
                      RESET
                    </button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-[#a99a82]">
                    Move and resize the blue POWER circle on the big card previews.
                  </p>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">BADGE SIZE</span>
                      <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                        {Math.round(settings.powerBadgeScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.6}
                      step={0.1}
                      value={settings.powerBadgeScale}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, powerBadgeScale: Number(e.target.value) })
                      }
                      aria-label="Power Badge Size"
                      className="fantasy-slider w-full cursor-pointer"
                      style={{
                        background: `linear-gradient(90deg, #e59a34 ${((settings.powerBadgeScale - 0.6) / 1.0) * 100}%, #14100d ${((settings.powerBadgeScale - 0.6) / 1.0) * 100}%)`,
                      }}
                    />
                    <div className="flex justify-between text-[10px] text-[#a99a82]">
                      <span>60%</span>
                      <span>160%</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">HORIZONTAL POSITION</span>
                      <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                        {settings.powerBadgeOffsetX}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      step={1}
                      value={settings.powerBadgeOffsetX}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, powerBadgeOffsetX: Number(e.target.value) })
                      }
                      aria-label="Power Badge Horizontal Position"
                      className="fantasy-slider w-full cursor-pointer"
                      style={{
                        background: `linear-gradient(90deg, #e59a34 ${((settings.powerBadgeOffsetX + 60) / 120) * 100}%, #14100d ${((settings.powerBadgeOffsetX + 60) / 120) * 100}%)`,
                      }}
                    />
                    <div className="flex justify-between text-[10px] text-[#a99a82]">
                      <span>LEFT -60px</span>
                      <span>RIGHT +60px</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">VERTICAL POSITION</span>
                      <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                        {settings.powerBadgeOffsetY}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-60}
                      max={60}
                      step={1}
                      value={settings.powerBadgeOffsetY}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, powerBadgeOffsetY: Number(e.target.value) })
                      }
                      aria-label="Power Badge Vertical Position"
                      className="fantasy-slider w-full cursor-pointer"
                      style={{
                        background: `linear-gradient(90deg, #e59a34 ${((settings.powerBadgeOffsetY + 60) / 120) * 100}%, #14100d ${((settings.powerBadgeOffsetY + 60) / 120) * 100}%)`,
                      }}
                    />
                    <div className="flex justify-between text-[10px] text-[#a99a82]">
                      <span>UP -60px</span>
                      <span>DOWN +60px</span>
                    </div>
                  </div>
                </div>

                {/* Scroll wheel size and opacity beside field cards */}
                <div className="pt-3 border-t border-[#4b3a26] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      SCROLL WHEEL TUNING
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playToggle(false);
                        onUpdateSettings({
                          ...settings,
                          scrollWheelScale: 1.0,
                          scrollWheelOpacity: 1.0,
                        });
                      }}
                      className="px-2 py-1 rounded border border-[#6e563a] bg-[#2a2420] text-[10px] font-display font-bold tracking-wider text-[#d9ccb4] hover:border-[#8e6e43] cursor-pointer"
                    >
                      RESET
                    </button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-[#a99a82]">
                    Size and opacity of the effect wheel that opens when you scroll on a field card.
                    It shows above every card, on the side that has room.
                  </p>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                        WHEEL SIZE
                      </span>
                      <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                        {Math.round(settings.scrollWheelScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.8}
                      step={0.1}
                      value={settings.scrollWheelScale}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, scrollWheelScale: Number(e.target.value) })
                      }
                      aria-label="Scroll Wheel Size"
                      className="fantasy-slider w-full cursor-pointer"
                      style={{
                        background: `linear-gradient(90deg, #e59a34 ${
                          ((settings.scrollWheelScale - 0.6) / 1.2) * 100
                        }%, #14100d ${((settings.scrollWheelScale - 0.6) / 1.2) * 100}%)`,
                      }}
                    />
                    <div className="flex justify-between text-[10px] text-[#a99a82]">
                      <span>60%</span>
                      <span>180%</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                        WHEEL OPACITY
                      </span>
                      <span className="font-mono-nums text-[11px] font-bold text-amber-200">
                        {Math.round(settings.scrollWheelOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={settings.scrollWheelOpacity}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, scrollWheelOpacity: Number(e.target.value) })
                      }
                      aria-label="Scroll Wheel Opacity"
                      className="fantasy-slider w-full cursor-pointer"
                      style={{
                        background: `linear-gradient(90deg, #e59a34 ${
                          ((settings.scrollWheelOpacity - 0.2) / 0.8) * 100
                        }%, #14100d ${((settings.scrollWheelOpacity - 0.2) / 0.8) * 100}%)`,
                      }}
                    />
                    <div className="flex justify-between text-[10px] text-[#a99a82]">
                      <span>20%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>

                {/* Which side the wheel opens on, set per board slot */}
                <div className="pt-3 border-t border-[#4b3a26] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-wide text-[#d9ccb4]">
                      WHEEL SIDE PER SLOT
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playToggle(false);
                        onUpdateSettings({
                          ...settings,
                          scrollWheelSideBySlot: ['auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
                        });
                      }}
                      className="px-2 py-1 rounded border border-[#6e563a] bg-[#2a2420] text-[10px] font-display font-bold tracking-wider text-[#d9ccb4] hover:border-[#8e6e43] cursor-pointer"
                    >
                      RESET
                    </button>
                  </div>
                  <p className="text-[10px] leading-relaxed text-[#a99a82]">
                    Pick where the wheel opens for each board slot. AUTO uses the side that has room.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {Array.from({ length: 9 }).map((_, slotIndex) => {
                      const side = settings.scrollWheelSideBySlot?.[slotIndex] ?? 'auto';
                      return (
                        <div key={slotIndex} className="flex items-center gap-1.5">
                          <span className="w-10 shrink-0 text-[10px] font-display font-bold tracking-wide text-[#a99a82]">
                            SLOT {slotIndex + 1}
                          </span>
                          <div className="flex-1 grid grid-cols-3 gap-0.5">
                            {(['auto', 'left', 'right'] as const).map((option) => (
                              <button
                                key={option}
                                type="button"
                                aria-pressed={side === option}
                                onClick={() => {
                                  soundEngine.playClick();
                                  const next: ('auto' | 'left' | 'right')[] = [
                                    ...(settings.scrollWheelSideBySlot ?? []),
                                  ];
                                  next[slotIndex] = option;
                                  onUpdateSettings({ ...settings, scrollWheelSideBySlot: next });
                                }}
                                className={`px-0.5 py-1 rounded border font-display text-[9px] font-bold tracking-wider cursor-pointer transition-colors ${
                                  side === option
                                    ? 'border-amber-300 bg-gradient-to-b from-[#4a3620] to-[#241a10] text-amber-100'
                                    : 'border-[#5a442e] bg-[#181310] text-[#a99a82] hover:border-amber-400/70'
                                }`}
                              >
                                {option === 'auto' ? 'AUTO' : option === 'left' ? 'LEFT' : 'RIGHT'}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </OptionsSection>

        </div>

        {/* Bottom Buttons */}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {(onSaveAllAsGlobalDefault || onSaveAsGlobalDefault) && (
            <button
              type="button"
              disabled={isSavingGlobalDefault}
              onClick={handleSaveAsGlobalDefaultClick}
              className="btn-bronze-orange px-5 py-2 rounded-md font-display text-sm font-bold tracking-widest text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-amber-200" />
              {isSavingGlobalDefault ? 'STORING...' : 'STORE ALL THINGS'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="btn-bronze-stone px-8 py-2 rounded-md font-display text-sm font-bold tracking-widest text-[#f3ead8] cursor-pointer"
          >
            BACK
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            aria-label="Reset all settings to default"
            className="btn-bronze-crimson px-6 py-2 rounded-md font-display text-sm font-bold tracking-widest text-[#f3ead8] cursor-pointer"
          >
            RESET ALL
          </button>
        </div>
      </div>
    </div>
  );
};
