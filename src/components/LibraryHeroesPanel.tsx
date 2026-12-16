import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Download,
  Image as ImageIcon,
  RotateCcw,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  UserMinus,
  UserPlus,
  Wand2,
} from 'lucide-react';
import type {
  CardData,
  GameSettings,
  HeroCircleFrameStyle,
  HeroFieldConfig,
} from '../types/game';
import {
  DEFAULT_HERO_CONFIG,
  DEFAULT_HERO_NAMES,
  ENEMY_HERO_CIRCLE_FRAME_URL,
  HERO_CIRCLE_FRAME_PRESETS,
  PLAYER_HERO_CIRCLE_FRAME_URL,
  buildCharacterFamilySummaries,
  normalizeCharacterName,
} from '../game/heroLogic';
import {
  HERO_FRAME_SOLID_BACKDROP_PROMPT,
  extractHeroCircleFrameFromImageUrl,
  type BrowserHeroFrameCutoutOutput,
} from '../game/heroFrameExtractor';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import { HeroCircleMedallion } from './HeroCircleMedallion';
import { FantasyArt } from './FantasyArt';

interface LibraryHeroesPanelProps {
  cards: CardData[];
  cachedArtMap: Record<string, string>;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
}

export const LibraryHeroesPanel: React.FC<LibraryHeroesPanelProps> = ({
  cards,
  cachedArtMap,
  settings,
  onUpdateSettings,
}) => {
  const heroConfig: HeroFieldConfig = settings.heroConfig ?? DEFAULT_HERO_CONFIG;

  const [charSearch, setCharSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'heroes' | 'non-heroes'>('all');

  // Extract Auto: Hero Circle Frame interactive cutout state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceFrameUrl, setSourceFrameUrl] = useState<string>(PLAYER_HERO_CIRCLE_FRAME_URL);
  const [extTolerance, setExtTolerance] = useState<number>(12);
  const [cenTolerance, setCenTolerance] = useState<number>(15);
  const [centerYRatio, setCenterYRatio] = useState<number>(0.44);
  const [cutoutResult, setCutoutResult] = useState<BrowserHeroFrameCutoutOutput | null>(null);
  const [cutoutBusy, setCutoutBusy] = useState<boolean>(false);
  const [cutoutNotice, setCutoutNotice] = useState<string>('');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const updateHeroConfig = (patch: Partial<HeroFieldConfig>) => {
    onUpdateSettings({
      ...settings,
      heroConfig: {
        ...heroConfig,
        ...patch,
      },
    });
  };

  const families = useMemo(
    () => buildCharacterFamilySummaries(cards, heroConfig),
    [cards, heroConfig]
  );

  const heroCount = useMemo(
    () => families.filter((f) => f.isHero).length,
    [families]
  );
  const nonHeroCount = families.length - heroCount;

  const filteredFamilies = useMemo(() => {
    const q = charSearch.trim().toLowerCase();
    return families.filter((f) => {
      if (roleFilter === 'heroes' && !f.isHero) return false;
      if (roleFilter === 'non-heroes' && f.isHero) return false;
      if (
        q &&
        !f.baseName.toLowerCase().includes(q) &&
        !(f.sampleCard.classification ?? '').toLowerCase().includes(q) &&
        !f.sampleCard.element.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [families, charSearch, roleFilter]);

  const previewPlayerHero = useMemo(
    () =>
      cards.find((c) => c.id === 'card-terrabane-lvl1') ??
      families.find((f) => f.isHero)?.sampleCard ??
      cards[0],
    [cards, families]
  );

  const previewEnemyHero = useMemo(
    () =>
      cards.find((c) => c.id === 'card-malakor-lvl1') ??
      families.find((f) => f.isHero && f.baseName !== 'TERRABANE')?.sampleCard ??
      cards[1] ??
      cards[0],
    [cards, families]
  );

  const toggleCharacterHero = (baseName: string) => {
    soundEngine.playClick();
    const norm = normalizeCharacterName(baseName);
    const exists = heroConfig.heroNames.some(
      (n) => normalizeCharacterName(n) === norm
    );
    const nextNames = exists
      ? heroConfig.heroNames.filter((n) => normalizeCharacterName(n) !== norm)
      : [...heroConfig.heroNames, norm];
    updateHeroConfig({ heroNames: nextNames });
  };

  const resetDefaultFewHeroes = () => {
    soundEngine.playClick();
    updateHeroConfig({ heroNames: [...DEFAULT_HERO_NAMES] });
  };

  const resetFrameSettings = () => {
    soundEngine.playClick();
    updateHeroConfig({
      circleShapeEnabled: DEFAULT_HERO_CONFIG.circleShapeEnabled,
      playerFrameStyle: DEFAULT_HERO_CONFIG.playerFrameStyle,
      enemyFrameStyle: DEFAULT_HERO_CONFIG.enemyFrameStyle,
      playerRingColor: DEFAULT_HERO_CONFIG.playerRingColor,
      enemyRingColor: DEFAULT_HERO_CONFIG.enemyRingColor,
      ringThickness: DEFAULT_HERO_CONFIG.ringThickness,
      glowIntensity: DEFAULT_HERO_CONFIG.glowIntensity,
      circleScale: DEFAULT_HERO_CONFIG.circleScale,
      fieldDividerStyle: DEFAULT_HERO_CONFIG.fieldDividerStyle,
      stonePedestalSlots: DEFAULT_HERO_CONFIG.stonePedestalSlots,
      customPlayerFrameUrl: undefined,
      customEnemyFrameUrl: undefined,
    });
  };

  const runExtractAutoFrameCutout = async (
    targetSrc = sourceFrameUrl,
    extTol = extTolerance,
    cenTol = cenTolerance,
    cyRatio = centerYRatio
  ) => {
    setCutoutBusy(true);
    setCutoutNotice('');
    try {
      const output = await extractHeroCircleFrameFromImageUrl(targetSrc, {
        exteriorTolerance: extTol,
        centerTolerance: cenTol,
        centerYRatio: cyRatio,
        decontaminateEdges: true,
        maxDimension: 512,
      });
      setCutoutResult(output);
      setCutoutNotice(
        `Extracted ${output.width}×${output.height} transparent PNG (${output.exteriorKind} backdrop + hollow center).`
      );
    } catch (err) {
      setCutoutNotice(
        err instanceof Error ? err.message : 'Unable to extract transparent frame PNG.'
      );
    } finally {
      setCutoutBusy(false);
    }
  };

  useEffect(() => {
    void runExtractAutoFrameCutout(sourceFrameUrl, extTolerance, cenTolerance, centerYRatio);
    // Run initial preview once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFrameFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      soundEngine.playClick();
      setSourceFrameUrl(dataUrl);
      void runExtractAutoFrameCutout(dataUrl, extTolerance, cenTolerance, centerYRatio);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const arenaPreviewBg = cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg;

  return (
    <div className="space-y-6">
      {/* Header Summary Banner */}
      <div className="fantasy-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Crown className="w-5 h-5 text-amber-300" />
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f5d28c]">
              HEROES UPGRADE · FIELD CIRCLE FRAME &amp; HERO ROSTER
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#c8b99f] max-w-3xl">
            Customize the circular battlefield Hero medallion frame and decide which characters qualify as{' '}
            <strong className="text-amber-200">Heroes</strong> ({heroCount} Heroes · {nonHeroCount} Non-Hero Units).
            Only designated Heroes can be equipped as Lead Hero in Deck Edit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetFrameSettings}
            className="btn-bronze-stone px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Frame Defaults
          </button>
          <button
            type="button"
            onClick={resetDefaultFewHeroes}
            className="btn-bronze-gold px-3.5 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Default Few Heroes ({DEFAULT_HERO_NAMES.length})
          </button>
        </div>
      </div>

      {/* Section 1: Live Hero Circle Frame Studio & Battlefield Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Arena Hero Circle Preview */}
        <div className="lg:col-span-5 fantasy-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#5b472f]/60 pb-2.5">
            <span className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
              LIVE BATTLEFIELD HERO PREVIEW
            </span>
            <span className="text-[11px] font-mono-nums text-amber-300">
              {heroConfig.circleShapeEnabled ? 'CIRCLE MEDALLION' : 'CLASSIC CARD'}
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-[#5b472f] min-h-[380px] flex flex-col items-center justify-center p-5 gap-4">
            <img
              src={arenaPreviewBg}
              alt="Battlefield Backdrop"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-85"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/65"
            />

            {/* Enemy Hero Circle Preview + Flanking Stone Slots */}
            <div className="relative z-10 flex items-center justify-center gap-3">
              {heroConfig.stonePedestalSlots && (
                <div className="hidden sm:flex w-[56px] h-[78px] rounded-[7px] border border-[#56432e] bg-[#16120f]/90 items-center justify-center opacity-70">
                  <div className="w-5 h-5 rounded-full border border-[#7c613b]/60" />
                </div>
              )}

              {previewEnemyHero && (
                <HeroCircleMedallion
                  card={previewEnemyHero}
                  cachedArtMap={cachedArtMap}
                  side="enemy"
                  heroConfig={heroConfig}
                  diameterPx={Math.round(118 * (heroConfig.circleScale || 1))}
                />
              )}

              {heroConfig.stonePedestalSlots && (
                <div className="hidden sm:flex w-[56px] h-[78px] rounded-[7px] border border-[#56432e] bg-[#16120f]/90 items-center justify-center opacity-70">
                  <div className="w-5 h-5 rounded-full border border-[#7c613b]/60" />
                </div>
              )}
            </div>

            {/* Center Divider Line Preview */}
            <div className="relative z-10 w-full max-w-[320px] h-6 flex items-center justify-center">
              <div
                className="absolute inset-x-0 h-[2px] rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(168,125,68,0.45) 14%, rgba(245,185,66,0.8) 50%, rgba(168,125,68,0.45) 86%, transparent 100%)',
                }}
              />
              {heroConfig.fieldDividerStyle === 'sleek-plus' ? (
                <div className="relative z-10 w-6 h-6 rounded-full border border-[#c89a54] bg-[#14110e] flex items-center justify-center text-amber-200 text-xs font-bold shadow">
                  +
                </div>
              ) : (
                <div className="relative z-10 w-8 h-8 rounded-full border-2 border-[#8f6c3f] bg-[#1a1511] flex items-center justify-center">
                  <div className="w-3 h-3 rotate-45 bg-amber-400/80" />
                </div>
              )}
            </div>

            {/* Player Hero Circle Preview + Flanking Stone Slots */}
            <div className="relative z-10 flex items-center justify-center gap-3">
              {heroConfig.stonePedestalSlots && (
                <div className="hidden sm:flex w-[56px] h-[78px] rounded-[7px] border border-[#56432e] bg-[#16120f]/90 items-center justify-center opacity-70">
                  <div className="w-5 h-5 rounded-full border border-[#7c613b]/60" />
                </div>
              )}

              {previewPlayerHero && (
                <HeroCircleMedallion
                  card={previewPlayerHero}
                  cachedArtMap={cachedArtMap}
                  side="player"
                  heroConfig={heroConfig}
                  diameterPx={Math.round(118 * (heroConfig.circleScale || 1))}
                />
              )}

              {heroConfig.stonePedestalSlots && (
                <div className="hidden sm:flex w-[56px] h-[78px] rounded-[7px] border border-[#56432e] bg-[#16120f]/90 items-center justify-center opacity-70">
                  <div className="w-5 h-5 rounded-full border border-[#7c613b]/60" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Circle Frame & Battlefield Layout Controls */}
        <div className="lg:col-span-7 fantasy-panel rounded-xl p-5 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#5b472f]/60 pb-2.5">
            <Sliders className="w-4 h-4 text-amber-300" />
            <h3 className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
              CUSTOMIZE HERO CIRCLE FRAME &amp; FIELD LAYOUT
            </h3>
          </div>

          {/* Primary Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                updateHeroConfig({ circleShapeEnabled: !heroConfig.circleShapeEnabled });
              }}
              className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                heroConfig.circleShapeEnabled
                  ? 'bg-[#2a2114] border-amber-400 text-amber-100'
                  : 'bg-[#120f0d] border-[#4b3a26] text-[#bfb097]'
              }`}
            >
              <div className="font-display text-xs font-bold">HERO SHAPE</div>
              <div className="text-[11px] text-[#c8b99f] mt-0.5">
                {heroConfig.circleShapeEnabled ? 'Circular Medallion (ON)' : 'Classic Card (OFF)'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                updateHeroConfig({
                  fieldDividerStyle:
                    heroConfig.fieldDividerStyle === 'sleek-plus' ? 'carved-rune' : 'sleek-plus',
                });
              }}
              className="p-3 rounded-lg border bg-[#191511] border-[#664e31] hover:border-amber-400 text-left cursor-pointer transition-all"
            >
              <div className="font-display text-xs font-bold text-[#f3cf88]">FIELD DIVIDER</div>
              <div className="text-[11px] text-[#c8b99f] mt-0.5">
                {heroConfig.fieldDividerStyle === 'sleek-plus'
                  ? 'Sleek (+) Horizon Line'
                  : 'Carved Rune Crest'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                updateHeroConfig({ stonePedestalSlots: !heroConfig.stonePedestalSlots });
              }}
              className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                heroConfig.stonePedestalSlots
                  ? 'bg-[#2a2114] border-amber-400 text-amber-100'
                  : 'bg-[#120f0d] border-[#4b3a26] text-[#bfb097]'
              }`}
            >
              <div className="font-display text-xs font-bold">FIELD SLOTS</div>
              <div className="text-[11px] text-[#c8b99f] mt-0.5">
                {heroConfig.stonePedestalSlots ? 'Carved Stone Pedestals' : 'Standard Rune Grid'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                updateHeroConfig({ heroNoAttack: !heroConfig.heroNoAttack });
              }}
              className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                heroConfig.heroNoAttack
                  ? 'bg-[#2b1718] border-rose-400 text-rose-100'
                  : 'bg-[#120f0d] border-[#4b3a26] text-[#bfb097] hover:border-amber-400/60'
              }`}
            >
              <div className="font-display text-xs font-bold">HERO ATTACK</div>
              <div className="text-[11px] text-[#c8b99f] mt-0.5">
                {heroConfig.heroNoAttack ? 'No Attack (Unarmed)' : 'Base Attack Shown'}
              </div>
            </button>
          </div>

          {/* Player & Enemy Frame Presets */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="fantasy-inset rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold tracking-wider text-amber-300">
                  PLAYER HERO CIRCLE FRAME
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#c8b99f] cursor-pointer">
                  Ring Color
                  <input
                    type="color"
                    value={heroConfig.playerRingColor}
                    onChange={(e) => updateHeroConfig({ playerRingColor: e.target.value })}
                    className="w-6 h-5 rounded border border-[#5b472f] bg-transparent cursor-pointer"
                  />
                </label>
              </div>
              <div className="space-y-1.5">
                {HERO_CIRCLE_FRAME_PRESETS.map((preset) => {
                  const active = heroConfig.playerFrameStyle === preset.id;
                  return (
                    <button
                      key={`player-frame-${preset.id}`}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        updateHeroConfig({
                          playerFrameStyle: preset.id as HeroCircleFrameStyle,
                          playerRingColor: preset.defaultRingColor,
                        });
                      }}
                      className={`w-full px-2.5 py-1.5 rounded border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#332514] border-amber-400 text-amber-100'
                          : 'bg-[#120f0c] border-[#443423] text-[#cbb89a] hover:border-amber-500/60'
                      }`}
                    >
                      <span className="text-xs font-semibold">{preset.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="fantasy-inset rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold tracking-wider text-sky-300">
                  ENEMY HERO CIRCLE FRAME
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#c8b99f] cursor-pointer">
                  Ring Color
                  <input
                    type="color"
                    value={heroConfig.enemyRingColor}
                    onChange={(e) => updateHeroConfig({ enemyRingColor: e.target.value })}
                    className="w-6 h-5 rounded border border-[#5b472f] bg-transparent cursor-pointer"
                  />
                </label>
              </div>
              <div className="space-y-1.5">
                {HERO_CIRCLE_FRAME_PRESETS.map((preset) => {
                  const active = heroConfig.enemyFrameStyle === preset.id;
                  return (
                    <button
                      key={`enemy-frame-${preset.id}`}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        updateHeroConfig({
                          enemyFrameStyle: preset.id as HeroCircleFrameStyle,
                          enemyRingColor: preset.defaultRingColor,
                        });
                      }}
                      className={`w-full px-2.5 py-1.5 rounded border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#1c2635] border-sky-400 text-sky-100'
                          : 'bg-[#120f0c] border-[#443423] text-[#cbb89a] hover:border-sky-500/60'
                      }`}
                    >
                      <span className="text-xs font-semibold">{preset.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Circle Proportions & Glow Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 fantasy-inset rounded-lg p-3.5">
            <label className="space-y-1.5 block">
              <div className="flex justify-between text-xs text-[#dfd1ba]">
                <span className="font-display font-bold">RING THICKNESS</span>
                <span className="font-mono-nums text-amber-300">{heroConfig.ringThickness}px</span>
              </div>
              <input
                type="range"
                min={2}
                max={8}
                step={1}
                value={heroConfig.ringThickness}
                onChange={(e) => updateHeroConfig({ ringThickness: Number(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </label>

            <label className="space-y-1.5 block">
              <div className="flex justify-between text-xs text-[#dfd1ba]">
                <span className="font-display font-bold">AURA GLOW</span>
                <span className="font-mono-nums text-amber-300">{heroConfig.glowIntensity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={heroConfig.glowIntensity}
                onChange={(e) => updateHeroConfig({ glowIntensity: Number(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </label>

            <label className="space-y-1.5 block">
              <div className="flex justify-between text-xs text-[#dfd1ba]">
                <span className="font-display font-bold">CIRCLE SCALE</span>
                <span className="font-mono-nums text-amber-300">
                  {heroConfig.circleScale.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.35}
                step={0.05}
                value={heroConfig.circleScale}
                onChange={(e) => updateHeroConfig({ circleScale: Number(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </label>
          </div>

          {(heroConfig.customPlayerFrameUrl || heroConfig.customEnemyFrameUrl) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1d160e] border border-amber-500/45 text-xs text-amber-200">
              <span>
                Custom extracted PNG active:{' '}
                {heroConfig.customPlayerFrameUrl ? 'Player Frame' : ''}{' '}
                {heroConfig.customPlayerFrameUrl && heroConfig.customEnemyFrameUrl ? '·' : ''}{' '}
                {heroConfig.customEnemyFrameUrl ? 'Enemy Frame' : ''}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  updateHeroConfig({
                    customPlayerFrameUrl: undefined,
                    customEnemyFrameUrl: undefined,
                  });
                }}
                className="px-2.5 py-1 rounded bg-[#2c1918] border border-rose-500/50 text-rose-200 hover:bg-rose-900/50 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Clear Custom PNGs
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Section 1B: Extract Auto Hero Circle Frame Studio (Solid Backdrop -> Transparent PNG) */}
      <div className="fantasy-panel rounded-xl p-5 space-y-4 border border-amber-500/45">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#5b472f]/60 pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-amber-300" />
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#f5d28c]">
                EXTRACT AUTO: HERO CIRCLE FRAME (TRANSPARENT CUTOUT)
              </h3>
            </div>
            <p className="text-xs text-[#c8b99f] max-w-3xl">
              Upload any generated hollow frame on a solid black or white backdrop. Extract Auto strips both the outer background and inner portrait hole into a transparent PNG overlay while keeping portraits and stats live.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFrameFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSourceFrameUrl(PLAYER_HERO_CIRCLE_FRAME_URL);
                void runExtractAutoFrameCutout(
                  PLAYER_HERO_CIRCLE_FRAME_URL,
                  extTolerance,
                  cenTolerance,
                  centerYRatio
                );
              }}
              className="btn-bronze-stone px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
              Player Bronze Frame
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSourceFrameUrl(ENEMY_HERO_CIRCLE_FRAME_URL);
                void runExtractAutoFrameCutout(
                  ENEMY_HERO_CIRCLE_FRAME_URL,
                  extTolerance,
                  cenTolerance,
                  centerYRatio
                );
              }}
              className="btn-bronze-stone px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
              Enemy Iron Frame
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-bronze-gold px-3.5 py-1.5 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Frame Photo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Source vs Transparent Cutout Checkerboard */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-3">
            <div className="fantasy-inset rounded-lg p-3 space-y-2 text-center">
              <div className="text-[11px] font-display font-bold tracking-wider text-[#cfc1aa]">
                SOURCE FRAME
              </div>
              <div className="aspect-square rounded-lg bg-[#0b0a0c] border border-[#473826] flex items-center justify-center p-2 overflow-hidden">
                <img
                  src={sourceFrameUrl}
                  alt="Source Hero frame"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            <div className="fantasy-inset rounded-lg p-3 space-y-2 text-center">
              <div className="text-[11px] font-display font-bold tracking-wider text-emerald-300">
                TRANSPARENT CUTOUT
              </div>
              <div
                className="aspect-square rounded-lg border border-emerald-500/45 flex items-center justify-center p-2 overflow-hidden"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #1b1d24 25%, transparent 25%), linear-gradient(-45deg, #1b1d24 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1d24 75%), linear-gradient(-45deg, transparent 75%, #1b1d24 75%)',
                  backgroundSize: '18px 18px',
                  backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
                  backgroundColor: '#2b2f3a',
                }}
              >
                {cutoutResult?.dataUrl ? (
                  <img
                    src={cutoutResult.dataUrl}
                    alt="Extracted transparent Hero frame"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#b9ab94]">Extracting…</span>
                )}
              </div>
            </div>
          </div>

          {/* Sliders, Apply Actions, & Best-Practice Prompt */}
          <div className="lg:col-span-6 space-y-3.5">
            <div className="fantasy-inset rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <div className="flex justify-between text-[11px] text-[#dfd1ba]">
                  <span className="font-display font-bold">OUTER CUT</span>
                  <span className="font-mono-nums text-amber-300">{extTolerance}</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={45}
                  step={1}
                  value={extTolerance}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setExtTolerance(next);
                    void runExtractAutoFrameCutout(sourceFrameUrl, next, cenTolerance, centerYRatio);
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between text-[11px] text-[#dfd1ba]">
                  <span className="font-display font-bold">HOLE CUT</span>
                  <span className="font-mono-nums text-amber-300">{cenTolerance}</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={45}
                  step={1}
                  value={cenTolerance}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setCenTolerance(next);
                    void runExtractAutoFrameCutout(sourceFrameUrl, extTolerance, next, centerYRatio);
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between text-[11px] text-[#dfd1ba]">
                  <span className="font-display font-bold">CENTER Y</span>
                  <span className="font-mono-nums text-amber-300">{centerYRatio.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={0.55}
                  step={0.01}
                  value={centerYRatio}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setCenterYRatio(next);
                    void runExtractAutoFrameCutout(sourceFrameUrl, extTolerance, cenTolerance, next);
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </label>
            </div>

            {cutoutNotice && (
              <div className="text-[11px] text-emerald-300 font-medium px-1">
                {cutoutBusy ? 'Processing cutout…' : cutoutNotice}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!cutoutResult?.dataUrl || cutoutBusy}
                onClick={() => {
                  if (!cutoutResult?.dataUrl) return;
                  soundEngine.playClick();
                  updateHeroConfig({
                    circleShapeEnabled: true,
                    customPlayerFrameUrl: cutoutResult.dataUrl,
                  });
                }}
                className="btn-bronze-gold px-3 py-1.5 rounded-lg text-xs font-display font-bold tracking-wider cursor-pointer disabled:opacity-50"
              >
                Apply to Player Frame
              </button>

              <button
                type="button"
                disabled={!cutoutResult?.dataUrl || cutoutBusy}
                onClick={() => {
                  if (!cutoutResult?.dataUrl) return;
                  soundEngine.playClick();
                  updateHeroConfig({
                    circleShapeEnabled: true,
                    customEnemyFrameUrl: cutoutResult.dataUrl,
                  });
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-display font-bold tracking-wider border border-sky-400/60 bg-[#182334] text-sky-100 hover:bg-[#22324a] cursor-pointer disabled:opacity-50"
              >
                Apply to Enemy Frame
              </button>

              {cutoutResult?.dataUrl && (
                <a
                  href={cutoutResult.dataUrl}
                  download="hero-circle-frame-transparent.png"
                  className="btn-bronze-stone px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PNG
                </a>
              )}
            </div>

            <div className="rounded-lg border border-[#544028] bg-[#120e0a] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[11px] font-bold tracking-wider text-amber-300">
                  BEST AI GENERATION TRICK (EMPTY RING + SOLID BACKDROP)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(HERO_FRAME_SOLID_BACKDROP_PROMPT);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 1800);
                  }}
                  className="px-2 py-0.5 rounded border border-amber-500/40 bg-[#221910] text-[10.5px] font-bold text-amber-200 hover:border-amber-300 flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  {copiedPrompt ? 'Copied!' : 'Copy Prompt'}
                </button>
              </div>
              <p className="text-[11px] text-[#bfb097] leading-relaxed">
                Generate an <strong className="text-[#f3ead8]">empty hollow bezel ring</strong> with pure solid <code className="text-amber-200">#FFFFFF</code> outside bright bronze (or <code className="text-amber-200">#000000</code> black for iron), zero portrait inside, and zero baked numbers—then Extract Auto cuts out both outer backdrop and center opening cleanly.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Hero Roster Assignment (Few Characters = Heroes, All Others = Non-Heroes) */}
      <div className="fantasy-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#5b472f]/60 pb-3">
          <div>
            <h3 className="font-display text-base font-bold tracking-wider text-[#f5d28c]">
              DESIGNATED HERO CHARACTERS ({heroCount} HEROES · {nonHeroCount} NON-HEROES)
            </h3>
            <p className="text-xs text-[#c8b99f]">
              Only selected Hero names can lead your deck in Deck Edit (Slot 5). All other characters act purely as battlefield units.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[210px]">
              <Search className="w-3.5 h-3.5 text-[#a9987e] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={charSearch}
                onChange={(e) => setCharSearch(e.target.value)}
                placeholder="Search character..."
                aria-label="Search hero characters"
                className="w-full fantasy-inset rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#f3ead8] placeholder-[#7e705c] focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            </div>

            <div className="inline-flex rounded-lg overflow-hidden border border-[#5b472f] bg-[#0e0b0a]">
              {(
                [
                  ['all', `ALL (${families.length})`],
                  ['heroes', `HEROES (${heroCount})`],
                  ['non-heroes', `UNITS (${nonHeroCount})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRoleFilter(key)}
                  className={`px-3 py-1.5 text-[11px] font-display font-bold tracking-wider cursor-pointer ${
                    roleFilter === key
                      ? 'bg-amber-400 text-[#241a0c]'
                      : 'text-[#c8b99f] hover:text-amber-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredFamilies.map((fam) => {
            const sample = fam.sampleCard;
            return (
              <div
                key={fam.baseName}
                className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                  fam.isHero
                    ? 'bg-[#231b11] border-amber-400/75 shadow-[0_0_16px_rgba(245,158,11,0.14)]'
                    : 'bg-[#110f12] border-[#3d3124] opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-full overflow-hidden border-2 shrink-0 bg-[#090b10] ${
                      fam.isHero ? 'border-amber-400' : 'border-[#544636]'
                    }`}
                  >
                    <FantasyArt
                      artKey={sample.artKey}
                      customArtUrl={sample.customArtUrl}
                      cachedArtMap={cachedArtMap}
                      alt={fam.baseName}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {fam.isHero ? (
                        <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      ) : (
                        <Shield className="w-3.5 h-3.5 text-[#7c6e5c] shrink-0" />
                      )}
                      <span className="font-display text-xs font-bold text-[#f3ead8] truncate">
                        {fam.baseName}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#b5a58d] truncate">
                      {sample.element} · {fam.cards.length} {fam.cards.length === 1 ? 'Card' : 'Lvls'}
                    </div>
                    <div
                      className={`text-[10px] font-display font-bold tracking-wider ${
                        fam.isHero ? 'text-amber-300' : 'text-[#847765]'
                      }`}
                    >
                      {fam.isHero ? 'HERO ELIGIBLE' : 'NON-HERO UNIT'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleCharacterHero(fam.baseName)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-display font-bold tracking-wider flex items-center gap-1 cursor-pointer border transition-colors ${
                    fam.isHero
                      ? 'bg-[#2c1918] border-rose-500/50 text-rose-200 hover:bg-rose-900/50'
                      : 'bg-[#1c1a14] border-amber-500/60 text-amber-200 hover:bg-amber-500/20'
                  }`}
                >
                  {fam.isHero ? (
                    <>
                      <UserMinus className="w-3.5 h-3.5" />
                      Demote
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      Make Hero
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
