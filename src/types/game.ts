export type AppScreen =
  | 'title'
  | 'battle'
  | 'battle-grid'
  | 'battle-deck-edit'
  | 'deck-edit-select'
  | 'deck-edit'
  | 'libraries'
  | 'campaign'
  | 'create-card'
  | 'battle-card-forge';

export type PlayMode =
  | 'standard'
  | 'battle-arena'
  | 'battle-grid'
  | 'campaign'
  | 'sandbox'
  | 'quick-battle'
  | 'ai-duel'
  | 'custom-battle'
  | (string & {});

export type ElementType =
  | 'DARK'
  | 'FIRE'
  | 'LIGHT'
  | 'POISON / DARK'
  | 'LIGHTNING'
  | 'FROST'
  | 'EARTH';

export type RarityTier = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

export type CardType = 'unit' | 'spell';

export type PowerSocketId =
  | 'burn'
  | 'armor'
  | 'haste'
  | 'drain'
  | 'crit'
  | 'poison'
  | 'fury'
  | 'curse'
  | 'blood'
  | 'thorns'
  | 'ice'
  | 'ward'
  | 'freeze'
  | 'speed'
  | 'pierce'
  | 'storm'
  | 'dark'
  | 'earth'
  | 'guard'
  | 'fortify'
  | 'fire'
  | 'heal'
  | 'rebirth'
  | 'spell';

export type WheelEffectId =
  | 'strike'
  | 'draw'
  | 'drag'
  | 'heal'
  | 'shield'
  | 'burn'
  | 'curse'
  | 'overcharge'
  | 'poison'
  | 'drain'
  | 'blood'
  | 'fury'
  | 'thorns'
  | 'crit'
  | 'summon-burst'
  | 'summon-bless'
  | 'transform'
  | 'super-power'
  | 'acidic-corrosion'
  | 'upgrade-super-power';

export type EffectModeId = 'strike' | 'heal' | 'shield' | 'lightning' | 'curse';

export type WheelShapeId =
  | 'octagon'
  | 'circle'
  | 'hexagon'
  | 'diamond'
  | 'shield'
  | 'square'
  | (string & {});

export type SkillVfxType =
  | 'flame'
  | 'fire'
  | 'frost'
  | 'ice'
  | 'lightning'
  | 'storm'
  | 'shadow'
  | 'dark'
  | 'light'
  | 'earth'
  | 'poison'
  | 'heal'
  | 'shield'
  | 'slash'
  | 'strike'
  | 'curse'
  | 'blood'
  | 'drain'
  | 'spell'
  | (string & {});

export type AttackIconId =
  | 'sword'
  | 'swords'
  | 'axe'
  | 'flame'
  | 'zap'
  | 'bolt'
  | 'skull'
  | 'crosshair'
  | 'none';

export type HealthIconId =
  | 'heart'
  | 'shield'
  | 'heart-pulse'
  | 'sparkles'
  | 'droplet'
  | 'plus'
  | 'gem'
  | 'none';

export type ArtPresetKey = string;
export type CardFrameId = string;
export type CardStyleId = string;
export type PowerStyleId = string;
export type TypeShapeId = string;
export type CrestButtonId = string;
export type CardAttackSequenceId = string;
export type CardSummonSequenceId = string;
export type CardAbilitySequenceId = string;
export type VisualArtId = string;
export type CardAttackRange = string;

export type AttackArtId =
  | 'element'
  | 'frost-beam'
  | 'shadow-beam'
  | 'flame-beam'
  | 'storm-lightning'
  | 'solar-beam'
  | 'venom-beam'
  | 'earth-beam'
  | 'void-rift'
  | 'crimson-slash'
  | 'skull-curse'
  | 'blood-pact'
  | 'storm-surge'
  | 'flame-slash'
  | 'aegis-ward'
  | 'venom-fang'
  | 'titan-roar'
  | 'spike-carapace'
  | (string & {});

export type SummonArtId =
  | 'element'
  | 'soul-rift'
  | 'azure-ascent'
  | 'emerald-veil'
  | 'crimson-forge'
  | 'golden-halo'
  | 'frost-gate'
  | 'void-storm'
  | 'earth-monolith'
  | 'hero-smoke'
  | 'blood-ritual'
  | (string & {});

export type TargetImpactEffectId =
  | 'strike'
  | 'heal'
  | 'shield'
  | 'burn'
  | 'curse'
  | 'overcharge'
  | 'poison'
  | 'acidic-corrosion'
  | 'drain';

export type TargetImpactArtworkId =
  | 'fire-burning'
  | 'hellfire-conflagration'
  | 'ember-smoke'
  | 'volcanic-rupture'
  | 'crimson-slash-impact'
  | 'divine-radiance'
  | 'aegis-barrier'
  | 'soul-hex-miasma'
  | 'storm-surge-arc'
  | 'venom-cloud'
  | 'acidic-corrosion-layer'
  | 'void-corruption'
  | 'none'
  | (string & {});

export type TargetImpactTiming = 'start-of-turn' | 'end-of-turn' | 'always';

export interface TargetImpactConfig {
  effectId: TargetImpactEffectId;
  artworkId: TargetImpactArtworkId;
  timing: TargetImpactTiming;
  enabled?: boolean;
  scale?: number;
  opacity?: number;
  durationMs?: number;
  soundEnabled?: boolean;
  label?: string;
  customArtUrl?: string;
  colorPrimary?: string;
  colorSecondary?: string;
  offsetX?: number;
  offsetY?: number;
  blendMode?: string;
  [key: string]: any;
}

export type TargetImpactsMap = Record<TargetImpactEffectId, TargetImpactConfig>;

export interface ActiveBoardTargetImpact {
  id?: string;
  effectId: TargetImpactEffectId;
  artworkId: TargetImpactArtworkId;
  timing?: TargetImpactTiming;
  sourceSide?: 'player' | 'enemy';
  targetSide?: 'player' | 'enemy';
  targetSlot?: number;
  sourceCardName?: string;
  value?: number;
  label?: string;
  durationMs?: number;
  startedAt?: number;
  turnsRemaining?: number;
  scale?: number;
  opacity?: number;
  customArtUrl?: string;
  [key: string]: any;
}

export type BattlefieldVfxCategoryId =
  | 'summoning-effect'
  | 'ability-trigger-effect'
  | 'death-effect'
  | 'touched-by-effect'
  | 'card-scroll-effect'
  | 'impact-attack-effect'
  | (string & {});

export interface BattlefieldVfxSlotConfig {
  categoryId: BattlefieldVfxCategoryId;
  presetId: string;
  enabled: boolean;
  intensity?: number;
  scale?: number;
  durationMs?: number;
  primaryColor?: string;
  secondaryColor?: string;
  opacity?: number;
  [key: string]: any;
}

export type BattlefieldVfxConfigMap = Record<string, BattlefieldVfxSlotConfig>;

export interface PowerSocketDef {
  id: PowerSocketId;
  name: string;
  archetypeTag?: string;
  triggerTitle?: string;
  shortLabel?: string;
  formulaText?: string;
  effectText?: string;
  description?: string;
  color?: string;
  cooldownTurns?: number;
  powerValue?: number;
  baseDamage?: number;
  attackScaling?: number;
  healAmount?: number;
  armorGain?: number;
  reflectRatio?: number;
  statusApplied?: {
    kind: string;
    label: string;
    stacks: number;
    turns?: number;
    [key: string]: any;
  };
  beamColor?: string;
  beamSecondary?: string;
  ringBg?: string;
  ringBorder?: string;
  vfxType?: SkillVfxType;
  [key: string]: any;
}

export interface CardEffectRuleMeta {
  id?: string;
  label?: string;
  description?: string;
  trigger?: string;
  value?: number;
  secondaryValue?: number;
  durationTurns?: number;
  target?: string;
  [key: string]: any;
}

export interface CardWheelSlot {
  slotNumber: number;
  slotIndex?: number;
  effectId: WheelEffectId | null;
  label?: string;
  description?: string;
  value?: number;
  secondaryValue?: number;
  requiredTurns?: number;
  unlockTurn?: number;
  durationTurns?: number;
  durationMs: number;
  enabled: boolean;
  isSuperPower?: boolean;
  superPowerName?: string;
  targetMode?: string;
  targetCardId?: string;
  targetSide?: 'enemy' | 'ally' | 'self' | 'all-enemies' | 'all-allies' | 'any';
  dragsPerTurn?: number;
  transformCardId?: string;
  transformTargetId?: string;
  drawCount?: number;
  healAmount?: number;
  shieldAmount?: number;
  damageAmount?: number;
  burnStacks?: number;
  poisonStacks?: number;
  curseStacks?: number;
  corrosionStacks?: number;
  overchargeAmount?: number;
  sequenceId?: CardAbilitySequenceId;
  customArtUrl?: string;
  color?: string;
  meta?: CardEffectRuleMeta;
  [key: string]: any;
}

export type EffectArtByMode = Partial<Record<EffectModeId, string>>;

export type SpellTargetMode =
  | 'enemy-unit'
  | 'ally-unit'
  | 'all-enemies'
  | 'all-allies'
  | 'none'
  | (string & {});

export type SpellEffectKind =
  | 'slay-below-power'
  | 'slay-below-hp'
  | 'damage'
  | 'aoe-damage'
  | 'heal'
  | 'shield'
  | 'draw'
  | 'gain-power'
  | 'buff-atk'
  | 'buff-hp'
  | 'poison'
  | 'burn'
  | 'curse'
  | 'freeze'
  | 'stun'
  | 'drain'
  | (string & {});

export interface SpellEffectConfig {
  kind: SpellEffectKind;
  value?: number;
  secondaryValue?: number;
  thresholdHp?: number;
  thresholdPower?: number;
  bonusPower?: number;
  durationTurns?: number;
  label?: string;
  [key: string]: any;
}

export type SpellPortraitFrameStyle = string;

export interface SpellScrollConfig {
  showClosedTitle?: boolean;
  bannerScale?: number;
  bannerCurve?: number;
  bannerTiltDeg?: number;
  bannerOffsetX?: number;
  bannerOffsetY?: number;
  bannerLetterSpacing?: number;
  bannerColor?: string;
  portraitWidthPct?: number;
  portraitHeightPct?: number;
  portraitOffsetX?: number;
  portraitOffsetY?: number;
  portraitFrameStyle?: SpellPortraitFrameStyle;
  portraitBorderPx?: number;
  portraitRadiusPx?: number;
  scrollFrameScaleX?: number;
  scrollFrameScaleY?: number;
  scrollWidthPct?: number;
  scrollHeightPct?: number;
  bottomBarThickness?: number;
  bottomBarOffsetY?: number;
  powerOffsetX?: number;
  powerOffsetY?: number;
  powerScale?: number;
  textOffsetX?: number;
  textOffsetY?: number;
  textScale?: number;
  titleOffsetY?: number;
  titleFontScale?: number;
  effectTextOffsetY?: number;
  effectFontScale?: number;
  textLineHeight?: number;
}

export interface CardData {
  id: string;
  name: string;
  subtitle?: string;
  classification?: string;
  cardType?: CardType;
  element: ElementType;
  power: number;
  attack: number;
  health: number;
  rarity: RarityTier;
  effectText: string;
  sockets: PowerSocketId[];
  artKey?: ArtPresetKey;
  customArtUrl?: string;
  cardFrame?: CardFrameId;
  cardStyle?: CardStyleId;
  crestButton?: CrestButtonId;
  powerStyle?: PowerStyleId;
  typeShape?: TypeShapeId;
  attackIcon?: AttackIconId;
  attackIconColor?: string;
  healthIcon?: HealthIconId;
  healthIconColor?: string;
  frameId?: CardFrameId;
  styleId?: CardStyleId;
  powerStyleId?: PowerStyleId;
  typeShapeId?: TypeShapeId;
  crestButtonId?: CrestButtonId;
  attackIconId?: AttackIconId;
  healthIconId?: HealthIconId;
  attackArtId?: AttackArtId;
  summonArtId?: SummonArtId;
  attackSequence?: CardAttackSequenceId;
  summonSequence?: CardSummonSequenceId;
  abilitySequence?: CardAbilitySequenceId;
  attackSequenceId?: CardAttackSequenceId;
  summonSequenceId?: CardSummonSequenceId;
  abilitySequenceId?: CardAbilitySequenceId;
  attackRange?: CardAttackRange;
  attackMode?: EffectModeId;
  attackArt?: any;
  attackArtByMode?: any;
  attackArtByWheel?: any;
  effectArtByWheel?: any;
  effectDurationByMode?: any;
  effectDurationByWheel?: any;
  drawOnSummon?: number;
  effectTrigger?: any;
  effectSlots?: CardWheelSlot[];
  wheelSlots?: CardWheelSlot[];
  effectArtByMode?: EffectArtByMode;
  visualArtId?: VisualArtId;
  spellSchool?: string;
  spellTarget?: SpellTargetMode;
  spellEffect?: SpellEffectConfig;
  spellScrollConfig?: SpellScrollConfig;
  isCustom?: boolean;
  isHero?: boolean;
  isForged?: boolean;
  originCardId?: string;
  evolutionLevel?: number;
  evolutionFamilyId?: string;
  nextEvolutionCardId?: string;
  flavorText?: string;
  artPrompt?: string;
  createdAt?: number;
  updatedAt?: number;
  [key: string]: any;
}

export interface StatusState {
  burn: number;
  burnTurns?: number;
  curse: number;
  curseTurns?: number;
  poison: number;
  poisonTurns?: number;
  freeze?: number;
  freezeTurns?: number;
  shield?: number;
  armor?: number;
  reflectRatio?: number;
  acidicCorrosion?: number;
  acidicCorrosionTurns?: number;
  corrosion?: number;
  stun?: number;
  fury?: number;
  thorns?: number;
  ward?: number;
  haste?: number;
  overcharge?: number;
  [key: string]: any;
}

export interface BattleBoardUnit {
  uid: string;
  instanceId?: string;
  card: CardData;
  side?: 'player' | 'enemy';
  slotIndex?: number;
  attack?: number;
  currentAttack?: number;
  currentHealth: number;
  maxHealth: number;
  baseAttack?: number;
  baseHealth?: number;
  shield?: number;
  statuses?: StatusState;
  hasAttacked?: boolean;
  hasAttackedThisTurn?: boolean;
  summonedOnTurn?: number;
  turnsOnBoard?: number;
  dragsUsedThisTurn?: number;
  isCommander?: boolean;
  isHero?: boolean;
  allowTransform?: boolean;
  heroEffectSlots?: CardWheelSlot[];
  superPowerCapMs?: number;
  canAct?: boolean;
  isExhausted?: boolean;
  exhausted?: boolean;
  superPowerCharge?: number;
  superPowerReady?: boolean;
  activeTargetImpacts?: ActiveBoardTargetImpact[];
  evolutionLevel?: number;
  [key: string]: any;
}

export interface CombatantState {
  id?: string;
  instanceId?: string;
  card: CardData;
  side?: 'player' | 'enemy';
  attack?: number;
  currentAttack?: number;
  health?: number;
  currentHealth: number;
  maxHealth: number;
  shield?: number;
  armor?: number;
  statuses?: StatusState;
  status?: StatusState;
  usedSocketIndices?: number[];
  socketCooldowns?: Record<number, number>;
  cooldowns?: Record<number, number>;
  isAlive?: boolean;
  [key: string]: any;
}

export interface CombatTriggerCallout {
  id?: string | number;
  side: 'player' | 'enemy';
  slotIndex?: number;
  label?: string;
  abilityName?: string;
  damage?: number;
  heal?: number;
  armor?: number;
  reflectedDamage?: number;
  bonusStrikeDamage?: number;
  value?: number | string;
  color?: string;
  effectId?: WheelEffectId | TargetImpactEffectId | string;
  timestamp?: number;
  [key: string]: any;
}

export interface BattleDeckEntry {
  id?: string;
  name: string;
  leadHeroId: string | null;
  cardIds: string[];
  heroIds?: string[];
  testMode?: boolean;
  updatedAt?: number;
  [key: string]: any;
}

export interface BattleDecksState {
  decks: BattleDeckEntry[];
  equippedIndex: number;
  enemyDecks?: BattleDeckEntry[];
  enemyEquippedIndex?: number;
  [key: string]: any;
}

export interface BattleGridSnapshot {
  turnNumber?: number;
  playerPower?: number;
  playerMaxPower?: number;
  enemyPower?: number;
  enemyMaxPower?: number;
  playerBoard?: (BattleBoardUnit | null)[];
  enemyBoard?: (BattleBoardUnit | null)[];
  playerHand?: CardData[];
  enemyHand?: CardData[];
  playerDeck?: CardData[];
  enemyDeck?: CardData[];
  playerGraveyard?: CardData[];
  enemyGraveyard?: CardData[];
  [key: string]: any;
}

export interface BattleStatsSnapshot {
  turns: number;
  totalDamageDealt: number;
  abilitiesTriggered?: number;
  unitsSummoned?: number;
  enemiesDefeated: number;
  totalEnemies?: number;
  heroesRemaining?: number;
  turnsPlayed?: number;
  spellsCast?: number;
  victory: boolean;
  [key: string]: any;
}

export type HeroCircleFrameStyle =
  | 'gilded-bronze'
  | 'spiked-iron'
  | 'runic-obsidian'
  | 'emerald-grove'
  | 'solar-crown';

export type HeroSummonMode = 'fade' | 'instant' | 'cinematic' | (string & {});

export type FieldDividerStyle =
  | 'sleek-plus'
  | 'runic-line'
  | 'ember-rift'
  | 'obsidian-bar'
  | 'none'
  | (string & {});

export interface HeroRoleProfile {
  cardId?: string;
  enabled?: boolean;
  roleTitle?: string;
  customFrameStyle?: HeroCircleFrameStyle;
  ringColor?: string;
  heroNoAttack?: boolean;
  startingSlotIndex?: number;
  bonusHealth?: number;
  bonusAttack?: number;
  commanderWheelSlots?: CardWheelSlot[];
  wheelSlots?: CardWheelSlot[];
  effectSlots?: CardWheelSlot[];
  [key: string]: any;
}

export interface HeroFieldConfig {
  heroNames: string[];
  heroOverridesEnabled: boolean;
  heroCardIds?: string[];
  heroProfilesByCardId: Record<string, HeroRoleProfile>;
  heroSummonMode: HeroSummonMode;
  circleShapeEnabled: boolean;
  playerFrameStyle: HeroCircleFrameStyle;
  enemyFrameStyle: HeroCircleFrameStyle;
  playerRingColor: string;
  enemyRingColor: string;
  ringThickness: number;
  glowIntensity: number;
  circleScale: number;
  fieldDividerStyle: FieldDividerStyle;
  stonePedestalSlots: boolean;
  heroScale: number;
  heroWidthScale: number;
  heroHeightScale: number;
  heroOffsetX: number;
  heroOffsetY: number;
  typeSize: number;
  typeAutoMagnet: boolean;
  typeOffsetX: number;
  typeOffsetY: number;
  powerSize: number;
  powerAutoMagnet: boolean;
  powerOffsetX: number;
  powerOffsetY: number;
  statAutoMagnet: boolean;
  statSize: number;
  atkOffsetX: number;
  atkOffsetY: number;
  hpOffsetX: number;
  hpOffsetY: number;
  claspOffsetY: number;
  heroNoAttack: boolean;
  [key: string]: any;
}

export type DialogueSpeed = 'slow' | 'normal' | 'fast' | 'instant';

export interface GameSettings {
  soundVolume: number;
  ambientEnabled: boolean;
  adminActivated: boolean;
  handPreviewMode: 'preview' | 'enlarge' | 'off' | (string & {});
  handEnlargeScale: number;
  handPreviewFadeInMs: number;
  handPreviewFadeOutMs: number;
  fieldPreviewFadeInMs: number;
  fieldPreviewFadeOutMs: number;
  handPreviewAppearMs: number;
  handPreviewDisappearMs: number;
  fieldPreviewAppearMs: number;
  fieldPreviewDisappearMs: number;
  cardDrawSpeedMs: number;
  handSpreadSpeedMs: number;
  monsterSlotScale: number;
  heroSlotScale: number;
  handCardScale: number;
  spellHandWidthScale: number;
  spellHandHeightScale: number;
  spellHighlightThickness: number;
  enemyHandCardScale: number;
  deckScale: number;
  graveyardScale: number;
  slotGapScale: number;
  smallHoverScale: number;
  smallHoverDelayMs: number;
  smallHoverDurationMs: number;
  rightClickPreviewScale: number;
  hoverPreviewScale: number;
  powerBadgeScale: number;
  powerBadgeOffsetX: number;
  powerBadgeOffsetY: number;
  previewPositionMode: 'center' | 'cursor' | 'side' | (string & {});
  aiControlSpeedMs: number;
  aiSummonDelayMs: number;
  aiAttackDelayMs: number;
  aiTransitionDelayMs: number;
  cardDragSpeedMs: number;
  drawMultipleSpeed: number;
  heroStartSpeedMs: number;
  startAlertSpeedMs: number;
  startAlertSize: number;
  playBattleIntro: boolean;
  summonEnlargeDelayMs: number;
  introFadeInMs: number;
  heroPortraitShowMs: number;
  heroCardTransformMs: number;
  heroSummonTransitionMs: number;
  dialogueSpeed: DialogueSpeed;
  dialogueBackdropOpacity: number;
  introTextOffsetX: number;
  introTextOffsetY: number;
  introTextDepth: number;
  introTextRotateX: number;
  introTextRotateY: number;
  introTextRotateZ: number;
  scrollWheelDurationMs: number;
  scrollWheelScale: number;
  scrollWheelOpacity: number;
  scrollWheelSideBySlot: ('auto' | 'left' | 'right')[];
  scrollWheelShape: WheelShapeId;
  explainTextStyle: string;
  explainTextFont: string;
  explainTextHoverEnabled: boolean;
  showCardHoverNameplates: boolean;
  allCardsCostOnePower: boolean;
  powerPerTurnGrowth: number;
  heroesNeverDie: boolean;
  heroesNeverDieScope: 'player' | 'both';
  disableSubtitleInHand: boolean;
  disableNameInHand: boolean;
  disableSubtitleInField: boolean;
  disableFieldCardHoverScale: boolean;
  disableRarityEffectInField: boolean;
  disableRarityEffectButton: boolean;
  heroConfig: HeroFieldConfig;
  optionsSectionsOpen: Record<string, boolean>;
  [key: string]: any;
}

export interface ForgePreset {
  id: string;
  name: string;
  cardName?: string;
  cardType?: CardType;
  element?: ElementType;
  rarity?: RarityTier;
  power?: number;
  attack?: number;
  health?: number;
  effectText?: string;
  sockets?: PowerSocketId[];
  cardFrame?: CardFrameId;
  cardStyle?: CardStyleId;
  crestButton?: CrestButtonId;
  powerStyle?: PowerStyleId;
  typeShape?: TypeShapeId;
  attackIcon?: AttackIconId;
  healthIcon?: HealthIconId;
  frameId?: CardFrameId;
  styleId?: CardStyleId;
  powerStyleId?: PowerStyleId;
  typeShapeId?: TypeShapeId;
  crestButtonId?: CrestButtonId;
  attackIconId?: AttackIconId;
  healthIconId?: HealthIconId;
  attackArtId?: AttackArtId;
  summonArtId?: SummonArtId;
  artKey?: ArtPresetKey;
  customArtUrl?: string;
  effectSlots?: CardWheelSlot[];
  wheelSlots?: CardWheelSlot[];
  card?: CardData;
  isBuiltIn?: boolean;
  createdAt?: number;
  updatedAt?: number;
  [key: string]: any;
}

export interface CharacterAbilityPreset {
  id: string;
  name: string;
  characterName?: string;
  description?: string;
  wheelSlots?: CardWheelSlot[];
  effectSlots?: CardWheelSlot[];
  sockets?: PowerSocketId[];
  attackArtId?: AttackArtId;
  summonArtId?: SummonArtId;
  attackSequence?: CardAttackSequenceId;
  summonSequence?: CardSummonSequenceId;
  abilitySequence?: CardAbilitySequenceId;
  attackSequenceId?: CardAttackSequenceId;
  summonSequenceId?: CardSummonSequenceId;
  abilitySequenceId?: CardAbilitySequenceId;
  isBuiltIn?: boolean;
  createdAt?: number;
  updatedAt?: number;
  [key: string]: any;
}

export interface ExtractYPreset {
  id: string;
  name: string;
  description?: string;
  kind?: 'summon' | 'attack' | 'ability' | 'impact' | 'death' | 'transform' | string;
  sheetUrl?: string;
  cleanSheetUrl?: string;
  gifUrl?: string;
  webpUrl?: string;
  frameCount?: number;
  cols?: number;
  rows?: number;
  fps?: number;
  durationMs?: number;
  createdAt?: number;
  [key: string]: any;
}

export type DeletedArchiveItem =
  | {
      id: string;
      kind: 'card';
      deletedAt: number;
      card: CardData;
      itemType?: string;
      name?: string;
      payload?: any;
      [key: string]: any;
    }
  | {
      id: string;
      kind: 'forge-preset';
      deletedAt: number;
      preset: ForgePreset;
      itemType?: string;
      name?: string;
      payload?: any;
      [key: string]: any;
    }
  | {
      id: string;
      kind: 'effect';
      deletedAt: number;
      title?: string;
      summary?: string;
      scope?: 'all-effects' | 'wheel-slot' | 'card-effects' | string;
      cardSnapshots?: CardData[];
      battlefieldVfxSnapshot?: BattlefieldVfxConfigMap;
      itemType?: string;
      name?: string;
      payload?: any;
      [key: string]: any;
    };

export type BackupCategoryId =
  | 'settings'
  | 'decks'
  | 'cards'
  | 'targetImpacts'
  | 'battlefieldVfx'
  | 'campaign'
  | 'deletedItems'
  | 'customArt';

export interface FullGameBackupFile {
  format: string;
  version: number;
  exportedAt: string;
  categories: BackupCategoryId[];
  settings?: GameSettings;
  battleDecks?: BattleDecksState;
  chosenHeroIds?: string[];
  cards?: CardData[];
  forgePresets?: ForgePreset[];
  abilityPresets?: CharacterAbilityPreset[];
  extractYPresets?: ExtractYPreset[];
  deletedSeedIds?: string[];
  targetImpacts?: TargetImpactsMap;
  battlefieldVfx?: Record<string, any>;
  deletedItems?: DeletedArchiveItem[];
  customArt?: Record<string, string>;
  customCardBackKeys?: string[];
  campaign?: CampaignState;
  campaignDialogues?: CampaignDialogueStore;
  campaignStageOverrides?: CampaignStageOverrideStore;
  [key: string]: any;
}

export type CampaignStageType = 'skirmish' | 'ally' | 'boss' | 'final-boss';

export type CampaignUnlockedEffectStyle =
  | 'auto'
  | 'emerald-pulse'
  | 'golden-burst'
  | 'arcane-flame'
  | 'none';

export type CampaignAllyDeckMode = 'inherit' | 'delta' | 'custom';

export interface CampaignActDefinition {
  actNumber: number;
  title: string;
  subtitle: string;
  startStage: number;
  endStage: number;
  theme: string;
  [key: string]: any;
}

export interface CampaignStageDefinition {
  stageNumber: number;
  actNumber: number;
  title: string;
  description: string;
  missionObjective?: string;
  stageType: CampaignStageType;
  rewardNote?: string;
  rewardGold: number;
  rewardPacks: number;
  rewardCardIds?: string[];
  enemyLevel: number;
  enemyHeroId?: string | null;
  enemyHeroIds?: string[];
  enemyCardIds?: string[];
  enemyAssigned?: boolean;
  unlockedEffectStyle?: CampaignUnlockedEffectStyle;
  [key: string]: any;
}

export interface CampaignDeck {
  leadHeroId: string | null;
  cardIds: string[];
  [key: string]: any;
}

export interface CampaignPack {
  id: string;
  stageNumber?: number;
  title?: string;
  cards?: string[];
  cardIds?: string[];
  opened?: boolean;
  earnedAt?: number;
  rarity?: RarityTier;
  [key: string]: any;
}

export interface CampaignState {
  currentStage?: number;
  selectedStage?: number;
  highestUnlockedStage: number;
  completedStages?: number[];
  defeatedStages?: number[];
  gold: number;
  unlockedCardIds: string[];
  pendingRewardCardIds: string[];
  claimedRewardCardIds?: string[];
  deck?: CampaignDeck;
  campaignDeck?: CampaignDeck;
  campaignDecks?: BattleDeckEntry[];
  campaignEquippedDeckIndex?: number;
  unopenedPacks: CampaignPack[];
  totalPacksEarned?: number;
  openedHistory?: any[];
  openedPacksCount?: number;
  stageBestTurns?: Record<number, number>;
  [key: string]: any;
}

export interface CampaignStageOverrideConfig {
  stageNumber?: number;
  title?: string;
  description?: string;
  missionObjective?: string;
  stageType?: CampaignStageType;
  enemyLevel?: number;
  enemyHeroId?: string | null;
  enemyCardIds?: string[];
  enemyAssigned?: boolean;
  allyMode?: CampaignAllyDeckMode;
  allyHeroId?: string | null;
  allyCardIds?: string[];
  allyAddedCardIds?: string[];
  allyRemovedCardIds?: string[];
  rewardGold?: number;
  rewardPacks?: number;
  rewardCardIds?: string[];
  rewardNote?: string;
  unlockedEffectStyle?: CampaignUnlockedEffectStyle;
  [key: string]: any;
}

export type CampaignStageOverrideStore = Record<number, CampaignStageOverrideConfig>;

export type CampaignDialogueTrigger =
  | 'battle-start'
  | 'stage-open'
  | 'first-turn'
  | 'victory'
  | 'always'
  | (string & {});

export interface CampaignDialogueLine {
  id: string;
  speakerCardId?: string;
  speakerTitleOverride?: string;
  side: 'player' | 'enemy' | 'ally' | 'narrator';
  text: string;
  ctaLabel?: string;
  summonOnShow?: boolean;
  summonSide?: 'player' | 'enemy' | 'ally';
  portraitUrl?: string;
  [key: string]: any;
}

export interface CampaignTurnEvent {
  id: string;
  triggerTurn: number;
  phase: 'player-start' | 'enemy-start' | 'player-end' | 'enemy-end' | (string & {});
  lines: CampaignDialogueLine[];
  once?: boolean;
  [key: string]: any;
}

export interface CampaignStageDialogueKit {
  stageNumber: number;
  trigger: CampaignDialogueTrigger;
  enabled: boolean;
  emptyFieldIntro?: boolean;
  lines: CampaignDialogueLine[];
  endDialogueEnabled?: boolean;
  endLines?: CampaignDialogueLine[];
  turnEvents?: CampaignTurnEvent[];
  [key: string]: any;
}

export type CampaignDialogueStore = Record<number, CampaignStageDialogueKit>;
