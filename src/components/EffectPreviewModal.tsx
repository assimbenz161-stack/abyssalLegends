import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, RotateCcw, Sparkles, X } from 'lucide-react';
import type {
  ActiveBoardTargetImpact,
  AttackArtId,
  CardData,
  CardWheelSlot,
  EffectModeId,
  TargetImpactConfig,
  VisualArtId,
  WheelEffectId,
} from '../types/game';
import { BattleCardTile } from './BattleCardTile';
import { SpellScrollCard } from './SpellScrollCard';
import { CardAttackSequenceOverlay } from './CardAttackSequenceOverlay';
import { BattleVfxCanvas, type BattleVfxHandle } from './BattleVfxCanvas';
import { CardScrollWheel } from './CardScrollWheel';
import { SuperPowerHoldOverlay } from './SuperPowerHoldOverlay';
import {
  WHEEL_EFFECT_META,
  clampSlotDurationMs,
  getCardWheelSlots,
  getSlotRequiredTurns,
  isWheelSlotUnlocked,
  modeIdToWheelEffect,
  resolveSlotValue,
  stepNonEmptyWheelSlot,
  visualArtOptionById,
} from '../game/effectVisuals';
import {
  MAX_SUPER_POWER_CAP_MS,
  MIN_SUPER_POWER_CAP_MS,
  computeSuperPowerStrikeMetrics,
  getSuperPowerTierFromHoldMs,
} from '../game/battleGridLogic';
import { getDefaultNextEvolutionCard } from '../game/cardLogic';
import { preloadExtractZ3SuperFrames } from '../game/extractZ3SuperSheet';
import { attackArtSpec } from '../game/attackVisuals';
import {
  DEFAULT_TARGET_IMPACTS,
  createActiveBoardTargetImpact,
  wheelEffectToTargetImpactId,
} from '../game/targetImpactVisuals';
import {
  SOUL_REAPING_HANDS_ID,
  resolveCardAbilityPlayback,
  resolveExtractAutoLvl3Z3HeroForCard,
} from '../game/attackSequences';
import { SEED_CARDS } from '../data/seedCards';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';

interface EffectPreviewModalProps {
  card: CardData;
  /** Primary WheelEffectId (Draw, Heal, Shield, Burn, Curse, Overcharge, Strike). */
  effectId?: WheelEffectId;
  /** Legacy EffectModeId fallback. */
  modeId?: EffectModeId;
  /** Live 5-slot configuration so the wheel on the right of the card matches Forge Col 2/4. */
  slots?: CardWheelSlot[];
  /** Which of the 5 slots is being previewed (0..4). */
  activeSlotIndex?: number;
  /** Selected visual artwork overlay (works for any wheel ability). */
  visualArtId?: VisualArtId;
  /** Optional Attack / Cast VFX art associated with this ability. */
  attackArtId?: AttackArtId;
  /** When true, previews ability trigger without painting card aura art. */
  hideAura?: boolean;
  /** Trigger duration in ms (0.5s – 3.0s, or null for infinite). */
  durationMs?: number | null;
  /** Optional card catalog for resolving enemy targets & evolution morph cards. */
  enemyCards?: CardData[];
  /** Simulated turns survived for Transform lock/unlock detection. */
  initialSimTurns?: number;
  /** Simulated Super Power hold cap in ms (2000 / 4000 / 6000). */
  initialSuperCapMs?: number;
  /** Active target impact DoT configuration when offensive status effects are previewed. */
  activeImpactConfig?: TargetImpactConfig;
  cachedArtMap: Record<string, string>;
  onClose: () => void;
}

const OFFENSIVE_EFFECTS = new Set<WheelEffectId>([
  'acidic-corrosion',
  'burn',
  'curse',
  'poison',
  'drain',
  'blood',
  'crit',
  'fury',
  'strike',
  'summon-burst',
  'super-power',
]);

export const EffectPreviewModal: React.FC<EffectPreviewModalProps> = ({
  card,
  effectId,
  modeId,
  slots,
  activeSlotIndex,
  visualArtId,
  attackArtId,
  hideAura = false,
  durationMs,
  enemyCards = SEED_CARDS,
  initialSimTurns = 2,
  initialSuperCapMs = MIN_SUPER_POWER_CAP_MS,
  activeImpactConfig,
  cachedArtMap,
  onClose,
}) => {
  const [animTriggerToken, setAnimTriggerToken] = useState(0);
  const [arenaShake, setArenaShake] = useState(false);
  const [simTurns, setSimTurns] = useState<number>(initialSimTurns);
  const [simSuperCapMs, setSimSuperCapMs] = useState<number>(initialSuperCapMs);
  const [transformedCard, setTransformedCard] = useState<CardData | null>(null);
  const [stageNotice, setStageNotice] = useState<string | null>(null);
  const [modalSuperHold, setModalSuperHold] = useState<{
    holdMs: number;
    unitCapMs: number;
    effectiveMaxHoldMs: number;
    baseDamage: number;
    launching: boolean;
    launchProgress: number;
  } | null>(null);

  const resolvedSlots = useMemo(
    () => (slots && slots.length === 5 ? slots : getCardWheelSlots(card)),
    [slots, card]
  );

  const fallbackEffectId = effectId ?? modeIdToWheelEffect(modeId);
  const [previewSlotIdx, setPreviewSlotIdx] = useState<number>(() => {
    if (activeSlotIndex !== undefined && activeSlotIndex >= 0 && activeSlotIndex < 5) {
      return activeSlotIndex;
    }
    const initial = resolvedSlots.findIndex(
      (s) => s.enabled && s.effectId === fallbackEffectId
    );
    return initial >= 0 ? initial : 0;
  });

  useEffect(() => {
    if (activeSlotIndex !== undefined && activeSlotIndex >= 0 && activeSlotIndex < 5) {
      setPreviewSlotIdx(activeSlotIndex);
    }
  }, [activeSlotIndex]);

  const activeSlotObj = resolvedSlots[previewSlotIdx];
  const resolvedEffectId: WheelEffectId =
    activeSlotObj?.enabled && activeSlotObj.effectId
      ? activeSlotObj.effectId
      : fallbackEffectId;

  const isSpell = card.cardType === 'spell';
  const abilityPlayback = useMemo(() => resolveCardAbilityPlayback(card), [card]);
  const isSoulReapingHands =
    isSpell && abilityPlayback.sequenceId === SOUL_REAPING_HANDS_ID;

  const defaultEnemy = useMemo(() => {
    if (isSpell && card.spellEffect?.kind === 'slay-below-power') {
      const thr = Math.max(0, Math.round(card.spellEffect.thresholdPower ?? 10));
      return (
        enemyCards.find((c) => c.cardType !== 'spell' && c.id === 'card-frostveil-lvl1' && c.power <= thr) ??
        enemyCards.find((c) => c.cardType !== 'spell' && c.power <= thr) ??
        enemyCards.find((c) => c.cardType !== 'spell' && c.id !== card.id) ??
        card
      );
    }
    if (resolvedEffectId === 'acidic-corrosion') {
      return (
        enemyCards.find((c) => c.id === 'card-terrabane-lvl1' && c.id !== card.id) ??
        enemyCards.find((c) => c.id === 'card-terrabane-lvl2' && c.id !== card.id) ??
        enemyCards.find((c) => c.id === 'card-malakor-lvl1' && c.id !== card.id) ??
        enemyCards.find((c) => c.cardType !== 'spell' && c.id !== card.id) ??
        card
      );
    }
    return (
      enemyCards.find((c) => c.id === 'card-malakor-lvl1' && c.id !== card.id) ??
      enemyCards.find((c) => c.id === 'card-crimsonhorn-lvl1' && c.id !== card.id) ??
      enemyCards.find((c) => c.cardType !== 'spell' && c.id !== card.id) ??
      card
    );
  }, [enemyCards, card, resolvedEffectId, isSpell]);

  const [enemyHp, setEnemyHp] = useState(defaultEnemy.health);
  const [enemyHit, setEnemyHit] = useState(false);
  const [enemyImpacts, setEnemyImpacts] = useState<ActiveBoardTargetImpact[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const cardAnchorRef = useRef<HTMLDivElement | null>(null);
  const enemyAnchorRef = useRef<HTMLDivElement | null>(null);
  const vfxRef = useRef<BattleVfxHandle | null>(null);
  const timersRef = useRef<number[]>([]);
  const superRafRef = useRef<number | null>(null);
  const superLaunchRafRef = useRef<number | null>(null);
  const superCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setEnemyHp(defaultEnemy.health);
    setEnemyImpacts([]);
    setTransformedCard(null);
  }, [defaultEnemy.id, defaultEnemy.health, card.id]);

  const effectMeta = WHEEL_EFFECT_META[resolvedEffectId];
  const resolvedWheelIndex = previewSlotIdx;

  const slotValue = resolveSlotValue(resolvedSlots[resolvedWheelIndex], resolvedEffectId);
  const detailLabel = effectMeta.formatShortDetail(slotValue);

  const effectiveDurationMs =
    durationMs === null
      ? null
      : clampSlotDurationMs(
          durationMs ?? resolvedSlots[resolvedWheelIndex]?.durationMs ?? 1500,
          resolvedEffectId
        );
  const durationLabel =
    effectiveDurationMs === null
      ? '∞ INFINITE'
      : `${(effectiveDurationMs / 1000).toFixed(1)}s`;

  const chosenArtOption =
    visualArtId !== undefined ? visualArtOptionById(visualArtId) : null;

  const attackSpec =
    attackArtId && attackArtId !== 'element'
      ? attackArtSpec(attackArtId, card.element)
      : null;

  const spellSummaryLabel = useMemo(() => {
    if (!isSpell) return detailLabel;
    const eff = card.spellEffect;
    if (!eff) return `${card.power} Power`;
    if (eff.kind === 'slay-below-power') {
      const thr = Math.max(0, Math.round(eff.thresholdPower ?? 10));
      const bonus = Math.max(0, Math.round(eff.bonusPower ?? 0));
      return `Destroy Power <= ${thr}${bonus > 0 ? ` · +${bonus} Power` : ''}`;
    }
    if (eff.kind === 'slay-below-hp') {
      const thr = Math.max(0, Math.round(eff.thresholdHp ?? 200));
      const bonus = Math.max(0, Math.round(eff.bonusPower ?? 0));
      return `Slay < ${thr} HP${bonus > 0 ? ` · +${bonus} Power` : ''}`;
    }
    if (eff.kind === 'damage-all-enemies') return `-${eff.value ?? 75} DMG (All Enemies)`;
    if (eff.kind === 'damage-target') return `-${eff.value ?? 100} DMG`;
    if (eff.kind === 'shield-ally') return `+${eff.value ?? 140} Armor`;
    if (eff.kind === 'heal-ally') return `+${eff.value ?? 120} Heal`;
    if (eff.kind === 'draw') return `Draw ${eff.value ?? 2}`;
    if (eff.kind === 'gain-power') return `+${eff.value ?? 3} Power`;
    if (eff.kind === 'debuff-attack') return `-${eff.value ?? 15} ATK (${eff.durationTurns ?? 2}T)`;
    return `${card.power} Power`;
  }, [isSpell, card.spellEffect, card.power, detailLabel]);

  const stageGlowColor = isSpell
    ? isSoulReapingHands
      ? '#34d399'
      : '#38bdf8'
    : attackSpec
      ? attackSpec.beamColor
      : effectMeta.color;

  const footerVisualLabel = isSpell
    ? isSoulReapingHands
      ? '3 Green Reaping Hands (60fps)'
      : abilityPlayback.sequenceId !== 'none'
        ? 'Spell Cast Sequence (60fps)'
        : 'Spell Cast VFX'
    : resolvedEffectId === 'super-power'
      ? 'Extract Z3 Super Power'
      : resolvedEffectId === 'transform'
        ? 'WebGL2 Evolution Morph'
        : abilityPlayback.sequenceId !== 'none'
          ? 'Extract Y 60fps Ability'
          : hideAura
            ? 'Ability Impact Trigger'
            : visualArtId !== undefined
              ? chosenArtOption?.label ?? 'EXTRACT Y'
              : 'EXTRACT Y';

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const stopSuperHold = useCallback(() => {
    if (superRafRef.current !== null) {
      cancelAnimationFrame(superRafRef.current);
      superRafRef.current = null;
    }
    if (superLaunchRafRef.current !== null) {
      cancelAnimationFrame(superLaunchRafRef.current);
      superLaunchRafRef.current = null;
    }
    superCleanupRef.current?.();
    superCleanupRef.current = null;
    setModalSuperHold(null);
  }, []);

  const startModalSuperPowerHold = useCallback(
    (slotOverride?: CardWheelSlot) => {
      const spSlot =
        slotOverride ??
        resolvedSlots[resolvedWheelIndex] ??
        resolvedSlots.find((s) => s.enabled && s.effectId === 'super-power');
      if (!spSlot || spSlot.effectId !== 'super-power') return;
      if (superRafRef.current !== null || superLaunchRafRef.current !== null) return;

      preloadExtractZ3SuperFrames();
      soundEngine.playCardOverlay();
      setEnemyHp(defaultEnemy.health);

      const stopLimitMs = clampSlotDurationMs(
        spSlot.durationMs ?? MAX_SUPER_POWER_CAP_MS,
        'super-power'
      );
      const effectiveMaxHoldMs = Math.max(500, Math.min(simSuperCapMs, stopLimitMs));
      const baseDamage = resolveSlotValue(spSlot, 'super-power');
      const startedAt = performance.now();
      let lastTier = 1;
      let released = false;

      setModalSuperHold({
        holdMs: 0,
        unitCapMs: simSuperCapMs,
        effectiveMaxHoldMs,
        baseDamage,
        launching: false,
        launchProgress: 0,
      });

      const finalizeHold = (finalHoldMs: number) => {
        if (released) return;
        released = true;
        if (superRafRef.current !== null) {
          cancelAnimationFrame(superRafRef.current);
          superRafRef.current = null;
        }
        superCleanupRef.current?.();
        superCleanupRef.current = null;

        const clampedFinal = Math.max(350, Math.min(effectiveMaxHoldMs, Math.round(finalHoldMs)));
        const metrics = computeSuperPowerStrikeMetrics(card.attack, baseDamage, clampedFinal, 1);
        soundEngine.playAbility('flame', metrics.tier >= 2);
        setEnemyHp(Math.max(0, defaultEnemy.health - metrics.primaryDamage));
        setEnemyHit(true);
        setArenaShake(true);
        window.setTimeout(() => setEnemyHit(false), 320);
        window.setTimeout(() => setArenaShake(false), 280);
        setStageNotice(
          `Extract Z3 Tier ${metrics.tier} (${(clampedFinal / 1000).toFixed(1)}s): -${metrics.primaryDamage} DMG${
            metrics.splashScope !== 'none' ? ` + ${metrics.splashDamage} ${metrics.splashScope.toUpperCase()} ROCKS` : ''
          }`
        );

        const launchStart = performance.now();
        setModalSuperHold((cur) =>
          cur ? { ...cur, holdMs: clampedFinal, launching: true, launchProgress: 0 } : null
        );
        const stepLaunch = () => {
          const p = Math.min(1, (performance.now() - launchStart) / 540);
          if (p < 1) {
            setModalSuperHold((cur) => (cur ? { ...cur, launchProgress: p } : null));
            superLaunchRafRef.current = requestAnimationFrame(stepLaunch);
          } else {
            superLaunchRafRef.current = null;
            setModalSuperHold(null);
          }
        };
        superLaunchRafRef.current = requestAnimationFrame(stepLaunch);
      };

      const onRelease = () => finalizeHold(performance.now() - startedAt);
      superCleanupRef.current = () => {
        window.removeEventListener('mouseup', onRelease);
        window.removeEventListener('blur', onRelease);
      };
      window.addEventListener('mouseup', onRelease);
      window.addEventListener('blur', onRelease);

      const step = () => {
        if (released) return;
        const elapsed = performance.now() - startedAt;
        const clamped = Math.min(effectiveMaxHoldMs, elapsed);
        const curTier = getSuperPowerTierFromHoldMs(clamped);
        if (curTier > lastTier) {
          lastTier = curTier;
          soundEngine.playAbility('flame', curTier === 3);
        }
        setModalSuperHold((cur) => (cur ? { ...cur, holdMs: clamped } : null));
        if (elapsed >= effectiveMaxHoldMs) {
          finalizeHold(effectiveMaxHoldMs);
          return;
        }
        superRafRef.current = requestAnimationFrame(step);
      };
      superRafRef.current = requestAnimationFrame(step);
    },
    [resolvedSlots, resolvedWheelIndex, defaultEnemy.health, simSuperCapMs, card.attack]
  );

  const playEffectAnimation = useCallback(
    (overrideSlotIdx?: number) => {
      clearTimers();
      const targetIdx = overrideSlotIdx ?? resolvedWheelIndex;
      const targetSlot = resolvedSlots[targetIdx];
      const effId: WheelEffectId =
        targetSlot?.enabled && targetSlot.effectId ? targetSlot.effectId : resolvedEffectId;

      const schedule = (fn: () => void, ms: number) => {
        const id = window.setTimeout(fn, ms);
        timersRef.current.push(id);
      };

      if (isSpell) {
        setTransformedCard(null);
        setAnimTriggerToken((t) => t + 1);
        setArenaShake(false);
        setEnemyHit(false);
        setEnemyHp(defaultEnemy.health);
        setEnemyImpacts([]);
        setStageNotice(null);
        soundEngine.playCardOverlay();

        schedule(() => {
          const stageEl = stageRef.current;
          const slotEl = cardAnchorRef.current ?? slotRef.current;
          if (!stageEl || !slotEl || !vfxRef.current) return;

          const stageRect = stageEl.getBoundingClientRect();
          const slotRect = slotEl.getBoundingClientRect();
          const cx = slotRect.left - stageRect.left + slotRect.width * 0.5;
          const cy = slotRect.top - stageRect.top + slotRect.height * 0.45;
          const enemyEl = enemyAnchorRef.current;
          const enemyRect = enemyEl?.getBoundingClientRect();
          const ex = enemyRect ? enemyRect.left - stageRect.left + enemyRect.width * 0.5 : cx;
          const ey = enemyRect ? enemyRect.top - stageRect.top + enemyRect.height * 0.5 : cy - 120;

          if (isSoulReapingHands || card.spellEffect?.kind === 'slay-below-power') {
            vfxRef.current.spawnShockwave(cx, cy, '#34d399');
            schedule(() => {
              soundEngine.playAbility('void', true);
              vfxRef.current?.spawnShockwave(ex, ey, '#10b981');
              setEnemyHit(true);
              setArenaShake(true);
              setEnemyHp(0);
              const thr = Math.max(0, Math.round(card.spellEffect?.thresholdPower ?? 10));
              const bonus = Math.max(0, Math.round(card.spellEffect?.bonusPower ?? 2));
              setStageNotice(
                `REAPED ${defaultEnemy.name} (Power ${defaultEnemy.power} <= ${thr}) · +${bonus} Power to pool!`
              );
              schedule(() => setEnemyHit(false), 320);
              schedule(() => setArenaShake(false), 260);
            }, 460);
          } else if (enemyEl) {
            const effKind = card.spellEffect?.kind;
            const beamColor =
              card.element === 'FIRE' || effKind === 'damage-all-enemies'
                ? '#f97316'
                : card.element === 'POISON / DARK'
                  ? '#84cc16'
                  : '#38bdf8';
            soundEngine.playAbility(effKind === 'damage-all-enemies' ? 'flame' : 'lightning', true);
            vfxRef.current.spawnShockwave(cx, cy, beamColor);
            vfxRef.current.triggerBeam({
              fromX: cx,
              fromY: cy,
              toX: ex,
              toY: ey,
              beamColor,
              beamSecondary: '#fde68a',
              vfxType: effKind === 'damage-all-enemies' ? 'flame' : 'lightning',
              isCrit: true,
            });
            const dmg = Math.max(20, card.spellEffect?.value ?? 75);
            schedule(() => {
              setEnemyHit(true);
              setArenaShake(true);
              setEnemyHp(effKind === 'slay-below-hp' ? 0 : Math.max(0, defaultEnemy.health - dmg));
              schedule(() => setEnemyHit(false), 300);
              schedule(() => setArenaShake(false), 260);
            }, 220);
          } else {
            soundEngine.playAbility('shield', false);
            vfxRef.current.spawnShockwave(cx, cy, '#38bdf8');
          }
        }, 120);
        return;
      }

      if (effId === 'transform') {
        if (!isWheelSlotUnlocked(targetSlot, simTurns)) {
          const req = getSlotRequiredTurns(targetSlot);
          setStageNotice(`Locked until Turn ${req + 1} (${simTurns}/${req}T) — select T${req + 1} above.`);
          return;
        }
        const evoTarget =
          (targetSlot?.targetCardId
            ? enemyCards.find((c) => c.id === targetSlot.targetCardId)
            : undefined) ?? getDefaultNextEvolutionCard(card, enemyCards);
        if (evoTarget) {
          soundEngine.playVictory();
          setTransformedCard(evoTarget);
          setStageNotice(`Evolution Morph: ${card.name} → ${evoTarget.name}`);
          schedule(() => setTransformedCard(null), 1750);
          return;
        }
      }

      if (effId === 'upgrade-super-power') {
        const stepSec = Math.max(1, Math.min(4, resolveSlotValue(targetSlot, 'upgrade-super-power')));
        setSimSuperCapMs((cur) => {
          const next = Math.min(MAX_SUPER_POWER_CAP_MS, cur + stepSec * 1000);
          setStageNotice(`Super Power cap upgraded to ${(next / 1000).toFixed(0)}.0s!`);
          return next;
        });
      }

      if (effId === 'super-power') {
        setStageNotice('Hold Left-Click on card, wheel node, or Hold button below to charge Super Power!');
        return;
      }

      setTransformedCard(null);
      setAnimTriggerToken((t) => t + 1);
      setArenaShake(false);
      setEnemyHp(defaultEnemy.health);
      if (effId === 'acidic-corrosion') {
        setStageNotice(
          `Casting Acidic Corrosion on ${defaultEnemy.name} — applies General green border art & deals -${resolveSlotValue(targetSlot, 'acidic-corrosion')} HP at End of Turn.`
        );
      } else {
        setEnemyImpacts([]);
        setStageNotice(null);
      }

      const triggerVfx = () => {
        const stageEl = stageRef.current;
        const slotEl = cardAnchorRef.current ?? slotRef.current;
        if (!stageEl || !slotEl || !vfxRef.current) return;

        const stageRect = stageEl.getBoundingClientRect();
        const slotRect = slotEl.getBoundingClientRect();
        const cx = slotRect.left - stageRect.left + slotRect.width * 0.5;
        const cy = slotRect.top - stageRect.top + slotRect.height * 0.5;

        const enemyEl = enemyAnchorRef.current;
        const enemyRect = enemyEl?.getBoundingClientRect();
        const ex = enemyRect ? enemyRect.left - stageRect.left + enemyRect.width * 0.5 : cx;
        const ey = enemyRect ? enemyRect.top - stageRect.top + enemyRect.height * 0.5 : cy - 110;

        const effMeta = WHEEL_EFFECT_META[effId];
        const color = attackSpec ? attackSpec.beamColor : effMeta.color;
        const secondary = attackSpec ? attackSpec.beamSecondary : effMeta.secondary;

        const vfxType =
          effId === 'heal' || effId === 'shield' || effId === 'thorns' || effId === 'summon-bless'
            ? 'shield'
            : effId === 'overcharge' || effId === 'draw'
              ? 'lightning'
              : effId === 'curse' || effId === 'summon-burst'
                ? 'skull'
                : effId === 'poison' || effId === 'acidic-corrosion'
                  ? 'poison'
                  : effId === 'drain'
                    ? 'void'
                    : effId === 'blood'
                      ? 'blood'
                      : effId === 'crit' || effId === 'strike'
                        ? 'slash'
                        : 'flame';

        soundEngine.playAbility(
          attackSpec ? attackSpec.vfxType : vfxType,
          effId === 'overcharge' || effId === 'crit'
        );
        vfxRef.current.spawnShockwave(cx, cy, secondary);

        const hitsEnemy = OFFENSIVE_EFFECTS.has(effId);
        if (hitsEnemy && enemyEl) {
          vfxRef.current.triggerBeam({
            fromX: cx,
            fromY: cy,
            toX: ex,
            toY: ey,
            beamColor: color,
            beamSecondary: secondary,
            vfxType: attackSpec ? attackSpec.vfxType : vfxType,
            isCrit: effId === 'crit' || effId === 'overcharge',
            spawnSkulls: effId === 'curse' || effId === 'drain' || effId === 'summon-burst',
          });
          const amt = resolveSlotValue(targetSlot, effId);
          const impactId = wheelEffectToTargetImpactId(effId);
          const customImpactMap =
            impactId && activeImpactConfig && activeImpactConfig.effectId === impactId
              ? { ...DEFAULT_TARGET_IMPACTS, [impactId]: activeImpactConfig }
              : DEFAULT_TARGET_IMPACTS;
          const createdImpact =
            impactId &&
            (impactId === 'acidic-corrosion' ||
              impactId === 'burn' ||
              impactId === 'poison' ||
              impactId === 'curse' ||
              impactId === 'drain')
              ? createActiveBoardTargetImpact(
                  impactId,
                  card.name,
                  customImpactMap,
                  impactId === 'acidic-corrosion' ? amt : undefined
                )
              : null;

          if (effId === 'acidic-corrosion') {
            schedule(() => {
              setEnemyHit(true);
              if (createdImpact) setEnemyImpacts([createdImpact]);
              setStageNotice(
                `TOUCHED: Acidic Corrosion General Art applied! (${defaultEnemy.name} loses ${amt} HP at End of Turn)`
              );
              schedule(() => setEnemyHit(false), 260);
            }, 220);

            schedule(() => {
              soundEngine.playAbility('poison', false);
              setEnemyHit(true);
              setArenaShake(true);
              setEnemyHp((prev) => Math.max(0, prev - amt));
              setStageNotice(
                `END OF TURN TICK: ${defaultEnemy.name} lost -${amt} HP from Acidic Corrosion!`
              );
              schedule(() => setEnemyHit(false), 320);
              schedule(() => setArenaShake(false), 260);
            }, 1350);
          } else {
            const dmg = Math.max(15, Math.round(card.attack * 0.65) + (effId === 'strike' ? 0 : amt));
            schedule(() => {
              setEnemyHit(true);
              setEnemyHp(Math.max(0, defaultEnemy.health - dmg));
              if (createdImpact) setEnemyImpacts([createdImpact]);
              schedule(() => setEnemyHit(false), 320);
            }, 220);
          }
        }

        if (effId !== 'acidic-corrosion') {
          setArenaShake(true);
          schedule(() => setArenaShake(false), 260);
        }
      };

      schedule(triggerVfx, 140);
    },
    [
      clearTimers,
      resolvedWheelIndex,
      resolvedSlots,
      resolvedEffectId,
      simTurns,
      enemyCards,
      card,
      defaultEnemy.health,
      defaultEnemy.name,
      defaultEnemy.power,
      attackSpec,
      activeImpactConfig,
      isSpell,
      isSoulReapingHands,
    ]
  );

  const triggerManualEndOfTurnTick = useCallback(() => {
    const activeAcid = enemyImpacts.find((imp) => imp.effectId === 'acidic-corrosion');
    const tickAmt = activeAcid?.tickDamage ?? slotValue;
    if (tickAmt <= 0) return;
    soundEngine.playAbility('poison', false);
    setEnemyHit(true);
    setArenaShake(true);
    setEnemyHp((prev) => Math.max(0, prev - tickAmt));
    setStageNotice(`END OF TURN TICK: ${defaultEnemy.name} lost -${tickAmt} HP!`);
    window.setTimeout(() => setEnemyHit(false), 320);
    window.setTimeout(() => setArenaShake(false), 260);
  }, [enemyImpacts, slotValue, defaultEnemy.name]);

  useEffect(() => {
    if (!isSpell && (resolvedEffectId === 'super-power' || resolvedEffectId === 'transform')) {
      setAnimTriggerToken((t) => t + 1);
      return () => {
        clearTimers();
        stopSuperHold();
      };
    }
    playEffectAnimation();
    const repeatEvery = isSpell
      ? Math.max(
          2400,
          (abilityPlayback.sequenceId !== 'none' ? abilityPlayback.durationMs : 1200) + 1200
        )
      : resolvedEffectId === 'acidic-corrosion'
        ? Math.max(3600, (effectiveDurationMs ?? 1500) + 2100)
        : Math.max(2400, (effectiveDurationMs ?? 1500) + 1200);
    const interval = window.setInterval(() => {
      playEffectAnimation();
    }, repeatEvery);
    return () => {
      window.clearInterval(interval);
      clearTimers();
      stopSuperHold();
    };
  }, [
    playEffectAnimation,
    clearTimers,
    stopSuperHold,
    effectiveDurationMs,
    resolvedEffectId,
    isSpell,
    abilityPlayback.sequenceId,
    abilityPlayback.durationMs,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const arenaBg = cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg;
  const showEnemyTarget = isSpell
    ? isSoulReapingHands ||
      card.spellTarget === 'enemy-unit' ||
      card.spellTarget === 'all-enemies' ||
      card.spellTarget === 'any-unit' ||
      card.spellEffect?.kind === 'slay-below-power' ||
      card.spellEffect?.kind === 'slay-below-hp' ||
      card.spellEffect?.kind === 'damage-target' ||
      card.spellEffect?.kind === 'damage-all-enemies' ||
      card.spellEffect?.kind === 'debuff-attack'
    : OFFENSIVE_EFFECTS.has(resolvedEffectId);
  const superSlot = resolvedSlots.find((s) => s.enabled && s.effectId === 'super-power');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/82 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Full Stage Preview: ${effectMeta.label}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[600px] fantasy-panel rounded-xl p-4 sm:p-5 text-[#f3ead8] shadow-[0_24px_70px_rgba(0,0,0,0.95)] border border-[#8e6f43]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#f5cf87]">
                FULL STAGE PREVIEW · {isSpell ? `SPELL CAST (${card.spellSchool ?? 'ARCANE'})` : effectMeta.modeTitle}
              </h3>
            </div>
            <p className="text-[11px] text-[#cbb89a] mt-0.5">
              <strong className="text-amber-200">{card.name}</strong> ·{' '}
              <strong className="text-amber-300">
                {isSpell ? spellSummaryLabel : `${effectMeta.label} (${detailLabel})`}
              </strong>{' '}
              {!isSpell && `· ${durationLabel}`}
              {!isSpell &&
              activeImpactConfig &&
              (resolvedEffectId === 'acidic-corrosion' ||
                resolvedEffectId === 'burn' ||
                resolvedEffectId === 'poison' ||
                resolvedEffectId === 'curse')
                ? ` · DoT ${activeImpactConfig.speed.toFixed(1)}x`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close effect preview"
            className="w-7 h-7 rounded bg-[#99382f] hover:bg-[#b54238] text-white flex items-center justify-center font-bold cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Context Controls: Transform Turn Simulator & Extract Z3 Super Power Cap */}
        {!isSpell && resolvedSlots.some((s) => s.enabled && s.effectId === 'transform') && (
          <div className="mb-2.5 rounded-lg border border-sky-500/40 bg-[#0d1420] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-[10px] font-bold tracking-wider text-sky-200">
              TRANSFORM TURN
            </span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSimTurns(t);
                  }}
                  className={`px-2 py-0.5 rounded font-display text-[9.5px] font-bold border cursor-pointer ${
                    simTurns === t
                      ? 'bg-sky-600/80 border-sky-300 text-white'
                      : 'bg-[#141a26] border-[#334155] text-slate-300'
                  }`}
                >
                  T{t + 1}
                </button>
              ))}
              {resolvedEffectId === 'transform' && (
                <button
                  type="button"
                  onClick={() => playEffectAnimation()}
                  className="ml-1 px-2.5 py-0.5 rounded font-display text-[9.5px] font-bold border border-amber-400/80 bg-amber-950/70 text-amber-200 cursor-pointer"
                >
                  MORPH NOW
                </button>
              )}
            </div>
          </div>
        )}

        {!isSpell && resolvedEffectId === 'super-power' && superSlot && (
          <div className="mb-2.5 rounded-lg border border-orange-500/45 bg-[#1b0f08] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[10px] font-bold tracking-wider text-orange-200">
                Z3 CAP
              </span>
              {[2000, 4000, 6000].map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSimSuperCapMs(cap);
                  }}
                  className={`px-2 py-0.5 rounded font-display text-[9.5px] font-bold border cursor-pointer ${
                    simSuperCapMs === cap
                      ? 'bg-orange-600/80 border-orange-300 text-white'
                      : 'bg-[#120b07] border-[#4d3521] text-amber-200/75'
                  }`}
                >
                  {(cap / 1000).toFixed(0)}s
                </button>
              ))}
            </div>
            <button
              type="button"
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                startModalSuperPowerHold(superSlot);
              }}
              className="px-3 py-1 rounded border border-orange-400 bg-gradient-to-r from-[#5a2208] via-[#7c2d12] to-[#5a2208] font-display text-[10px] font-bold tracking-wider text-amber-100 inline-flex items-center gap-1.5 cursor-pointer select-none"
            >
              <Flame className="w-3.5 h-3.5 text-orange-300" />
              HOLD LEFT-CLICK TO CHARGE
            </button>
          </div>
        )}

        {!isSpell && resolvedEffectId === 'acidic-corrosion' && (
          <div className="mb-2.5 rounded-lg border border-lime-500/45 bg-[#0f1a10] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative w-7 h-9 rounded-[4px] border border-[#5b6659]/80 bg-[#14201b] shrink-0">
                <img
                  src="/assets/vfx/extract_y/acidic_corrosion_frame.png"
                  alt="Extracted Acidic Corrosion green border layer"
                  className="pointer-events-none absolute -inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)] object-fill"
                  style={{ filter: 'drop-shadow(0 0 5px rgba(163, 230, 53, 0.95))' }}
                />
              </div>
              <div className="min-w-0">
                <div className="font-display text-[10px] font-bold tracking-wider text-lime-200 truncate">
                  GENERAL GREEN ART ON TARGET ({defaultEnemy.name})
                </div>
                <div className="text-[10px] text-lime-300/80">
                  End of Each Turn: target loses -{slotValue} HP
                </div>
              </div>
            </div>
            <button
              type="button"
              data-testid="effect-preview-end-turn-tick-btn"
              onClick={triggerManualEndOfTurnTick}
              className="px-2.5 py-0.5 rounded border border-lime-400/80 bg-lime-950/80 hover:bg-lime-900 font-display text-[9.5px] font-bold tracking-wider text-lime-100 cursor-pointer shrink-0"
            >
              END TURN TICK (-{slotValue} HP)
            </button>
          </div>
        )}

        {stageNotice && (
          <div className="mb-2 rounded-md border border-amber-400/35 bg-[#17120c] px-3 py-1 text-[11px] text-amber-200">
            {stageNotice}
          </div>
        )}

          {/* Cavern Preview Stage */}
        <div
          ref={stageRef}
          data-testid="effect-preview-stage"
          onWheel={(e) => {
            if (isSpell) return;
            if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
            e.preventDefault();
            const next = stepNonEmptyWheelSlot(
              resolvedSlots,
              resolvedWheelIndex,
              e.deltaY >= 0 ? 1 : -1,
              simTurns
            );
            if (next !== resolvedWheelIndex) {
              soundEngine.playClick();
              setPreviewSlotIdx(next);
              playEffectAnimation(next);
            }
          }}
          className={`relative w-full ${
            isSpell ? 'h-[430px] sm:h-[460px]' : 'h-[400px] sm:h-[430px]'
          } rounded-xl overflow-hidden border border-[#6a5233] bg-[#0b090d] shadow-inner select-none flex flex-col justify-between py-4 px-5 ${
            arenaShake ? 'animate-arena-shake' : ''
          }`}
        >
          <img
            src={arenaBg}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-80 scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/55 via-[#0d0a12]/25 to-black/75"
          />

          {/* Enemy Target Row when testing offensive effects, Super Power, or enemy-targeting spells */}
          <div className="relative z-10 flex items-center justify-center min-h-[118px]">
            {showEnemyTarget ? (
              <div ref={enemyAnchorRef} className="relative flex flex-col items-center">
                <div
                  key={`modal-reap-wrap-${animTriggerToken}`}
                  className={
                    isSoulReapingHands && animTriggerToken > 0
                      ? 'animate-soul-reap-pull'
                      : undefined
                  }
                >
                  <BattleCardTile
                    card={defaultEnemy}
                    cachedArtMap={cachedArtMap}
                    variant="board"
                    ownerSide="enemy"
                    cardScale={!isSpell && resolvedEffectId === 'acidic-corrosion' ? 0.88 : 0.78}
                    currentHealth={enemyHp}
                    maxHealth={defaultEnemy.health}
                    activeImpacts={enemyImpacts}
                    impactVariant="preview"
                    animState={enemyHit ? 'hit' : 'idle'}
                    isValidTarget
                    targetColor="red"
                    ariaLabel={`Target enemy ${defaultEnemy.name}`}
                  />
                </div>
                {isSoulReapingHands && animTriggerToken > 0 && (
                  <CardAttackSequenceOverlay
                    sequenceId={SOUL_REAPING_HANDS_ID}
                    mode="ability"
                    replayKey={animTriggerToken}
                    speed={abilityPlayback.speed}
                    smoothness={abilityPlayback.smoothness}
                    customStripUrl={abilityPlayback.stripUrl}
                    customFrameCount={abilityPlayback.frameCount}
                    customGifUrl={abilityPlayback.gifUrl}
                    boxWidthPct={160}
                    boxHeightPct={160}
                    centerLeftPct="50%"
                    centerTopPct="52%"
                  />
                )}
              </div>
            ) : (
              <div className="text-[10px] font-display tracking-widest text-[#bba98e]/70 uppercase">
                {isSpell ? 'Click Replay below to cast spell' : 'Scroll wheel or click any slot to test'}
              </div>
            )}
          </div>

          {/* Centered Card + Attached Scroll Wheel + Extract Y / Z3 Overlays */}
          <div ref={slotRef} className="relative z-10 flex items-center justify-center">
            <div className="relative inline-flex items-center">
              {isSpell ? (
                <div
                  ref={cardAnchorRef}
                  className="relative scale-[0.82] sm:scale-[0.86] origin-bottom"
                  style={{
                    filter: `drop-shadow(0 0 18px ${stageGlowColor}77)`,
                  }}
                >
                  <SpellScrollCard
                    card={card}
                    cachedArtMap={cachedArtMap}
                    sizeMode="compact"
                    effectOpen={false}
                    disableClickToggle
                  />
                  {abilityPlayback.sequenceId !== 'none' && !isSoulReapingHands && animTriggerToken > 0 && (
                    <CardAttackSequenceOverlay
                      sequenceId={abilityPlayback.sequenceId}
                      mode="ability"
                      replayKey={animTriggerToken}
                      speed={abilityPlayback.speed}
                      smoothness={abilityPlayback.smoothness}
                      customStripUrl={abilityPlayback.stripUrl}
                      customFrameCount={abilityPlayback.frameCount}
                      customGifUrl={abilityPlayback.gifUrl}
                      boxWidthPct={abilityPlayback.boxWidthPct}
                      boxHeightPct={abilityPlayback.boxHeightPct}
                      centerLeftPct={abilityPlayback.centerLeftPct}
                      centerTopPct={abilityPlayback.centerTopPct}
                    />
                  )}
                </div>
              ) : (
                <>
                  <div
                    ref={cardAnchorRef}
                    className="relative rounded-t-[26px] rounded-b-[12px] p-[2px]"
                    style={{
                      boxShadow: `0 0 18px ${stageGlowColor}66`,
                    }}
                    onMouseDown={(e) => {
                      if (e.button !== 0 || resolvedEffectId !== 'super-power' || !activeSlotObj) return;
                      e.preventDefault();
                      startModalSuperPowerHold(activeSlotObj);
                    }}
                  >
                    <BattleCardTile
                      card={transformedCard ?? card}
                      cachedArtMap={cachedArtMap}
                      variant="board"
                      cardScale={1.08}
                      currentHealth={(transformedCard ?? card).health}
                      maxHealth={(transformedCard ?? card).health}
                      turnsSurvived={simTurns}
                      animState={transformedCard ? 'transform' : 'idle'}
                      attackSequenceActive={resolvedEffectId === 'strike' && animTriggerToken > 0}
                      attackSequenceReplayKey={animTriggerToken}
                      superPowerBreakoutActive={Boolean(modalSuperHold)}
                      abilitySequenceActive={
                        resolvedEffectId !== 'strike' &&
                        resolvedEffectId !== 'super-power' &&
                        animTriggerToken > 0
                      }
                      abilitySequenceReplayKey={animTriggerToken}
                      ariaLabel={`Preview card ${(transformedCard ?? card).name}`}
                    />
                  </div>

                  {/* 5-Slot Scroll Wheel attached directly to the right edge of the card */}
                  <CardScrollWheel
                    selectedIndex={resolvedWheelIndex}
                    slots={resolvedSlots}
                    shape={card.wheelShape ?? 'octagon'}
                    showRuneHalo={false}
                    haloColor={effectMeta.glow}
                    inline
                    compact
                    interactive
                    turnsSurvived={simTurns}
                    onSelectSlot={(idx) => {
                      soundEngine.playClick();
                      setPreviewSlotIdx(idx);
                      playEffectAnimation(idx);
                    }}
                    onHoldStartSlot={(idx) => {
                      setPreviewSlotIdx(idx);
                      startModalSuperPowerHold(resolvedSlots[idx]);
                    }}
                  />
                </>
              )}
            </div>
          </div>

          <BattleVfxCanvas ref={vfxRef} contained />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 mt-3.5">
          <span className="text-[11px] text-[#b5a58d]">
            Mode: <strong className="text-amber-200">{footerVisualLabel}</strong>
            {!isSpell && (
              <>
                {' '}
                · <span className="text-amber-300/90 tabular-nums">{durationLabel}</span>
              </>
            )}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                playEffectAnimation();
              }}
              className="btn-bronze-stone px-3.5 py-1.5 rounded font-display text-xs font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              REPLAY
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-bronze-gold px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>

      {modalSuperHold && (() => {
        const srcRect = cardAnchorRef.current?.getBoundingClientRect();
        const dstRect = enemyAnchorRef.current?.getBoundingClientRect();
        const z3Hero = resolveExtractAutoLvl3Z3HeroForCard(card);
        return (
          <SuperPowerHoldOverlay
            active={!modalSuperHold.launching}
            holdMs={modalSuperHold.holdMs}
            unitCapMs={modalSuperHold.unitCapMs}
            effectiveMaxHoldMs={modalSuperHold.effectiveMaxHoldMs}
            launching={modalSuperHold.launching}
            launchProgress={modalSuperHold.launchProgress}
            fromPos={
              srcRect ? { x: srcRect.left + srcRect.width / 2, y: srcRect.top + srcRect.height / 2 } : null
            }
            toPos={
              dstRect ? { x: dstRect.left + dstRect.width / 2, y: dstRect.top + dstRect.height / 2 } : null
            }
            casterName={card.name}
            baseDamage={modalSuperHold.baseDamage}
            casterAttack={card.attack}
            heroUrl={z3Hero?.url ?? null}
            heroCenterXPct={z3Hero?.centerXPct ?? null}
            heroHandXPct={z3Hero?.handXPct ?? null}
            heroHandYPct={z3Hero?.handYPct ?? null}
            introStripUrl={z3Hero?.introStripUrl ?? null}
            introFrameCount={z3Hero?.introFrameCount}
            introHoldFrameIndex={z3Hero?.introHoldFrameIndex}
            rocksStripUrl={z3Hero?.rocksStripUrl ?? null}
            rocksFrameCount={z3Hero?.rocksFrameCount}
            themeVariant={z3Hero?.themeVariant}
            chargeStyle={z3Hero?.chargeStyle}
          />
        );
      })()}
    </div>
  );
};
