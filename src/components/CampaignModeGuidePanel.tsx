import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  Crown,
  Layers,
  Map as MapIcon,
  MessageSquareQuote,
  Package,
  Plus,
  RotateCcw,
  Save,
  Scissors,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CampaignDialogueLine,
  CampaignDialogueStore,
  CampaignDialogueTrigger,
  CampaignStageDialogueKit,
  CardData,
} from '../types/game';
import {
  CAMPAIGN_ACTS,
  CAMPAIGN_MAX_DECK_SIZE,
  CAMPAIGN_PACK_CARD_COUNT,
  CAMPAIGN_STARTER_DECK_SIZE,
  CAMPAIGN_TOTAL_STAGES,
  getStageDefinition,
} from '../game/campaignLogic';
import { MAX_BATTLE_DECK_COPIES } from '../game/cardLogic';
import {
  createInitialCampaignDialogueStore,
  getStageDialogueKit,
  resetStageDialogueKit,
  savePersistedCampaignDialogues,
  upsertStageDialogueKit,
} from '../game/campaignDialogue';
import { extractAutoSolidBackdropFromImageUrl } from '../game/heroFrameExtractor';
import { BUNDLED_CARD_ART } from '../data/artRegistry';
import { CampaignDialogueBanner } from './CampaignDialogueBanner';

interface CampaignModeGuidePanelProps {
  cards?: CardData[];
  cachedArtMap?: Record<string, string>;
  dialogueStore?: CampaignDialogueStore;
  onUpdateDialogueStore?: (next: CampaignDialogueStore) => void;
  onOpenCampaign?: () => void;
  onOpenCampaignArt?: () => void;
}

export const CampaignModeGuidePanel: React.FC<CampaignModeGuidePanelProps> = ({
  cards = [],
  cachedArtMap = {},
  dialogueStore,
  onUpdateDialogueStore,
  onOpenCampaign,
  onOpenCampaignArt,
}) => {
  const [localStore, setLocalStore] = useState<CampaignDialogueStore>(() =>
    dialogueStore ?? createInitialCampaignDialogueStore()
  );
  const effectiveStore = dialogueStore ?? localStore;

  const commitStore = (next: CampaignDialogueStore) => {
    setLocalStore(next);
    if (onUpdateDialogueStore) {
      onUpdateDialogueStore(next);
    } else {
      savePersistedCampaignDialogues(next);
    }
  };

  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [draftKit, setDraftKit] = useState<CampaignStageDialogueKit>(() =>
    getStageDialogueKit(effectiveStore, 1)
  );
  const [selectedLineIdx, setSelectedLineIdx] = useState<number>(0);
  const [previewLineIdx, setPreviewLineIdx] = useState<number>(0);
  const [extractTolerance, setExtractTolerance] = useState<number>(16);
  const [extractBusy, setExtractBusy] = useState<boolean>(false);
  const [studioStatus, setStudioStatus] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const stageDef = useMemo(() => getStageDefinition(selectedStage), [selectedStage]);

  const selectStageForEdit = (stageNum: number) => {
    const safeStage = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(stageNum)));
    setSelectedStage(safeStage);
    const nextKit = getStageDialogueKit(effectiveStore, safeStage);
    setDraftKit(nextKit);
    setSelectedLineIdx(0);
    setPreviewLineIdx(0);
    setStudioStatus(null);
  };

  const activeLine: CampaignDialogueLine = draftKit.lines[selectedLineIdx] ??
    draftKit.lines[0] ?? {
      id: `s${selectedStage}-line-1`,
      speakerCardId: 'card-terrabane-lvl1',
      speakerTitleOverride: 'TERRABANE (LV. 1)',
      side: 'player',
      text: 'Hold formation!',
      ctaLabel: 'PREPARE FOR BATTLE!',
    };

  const previewLine: CampaignDialogueLine =
    draftKit.lines[previewLineIdx] ?? draftKit.lines[0] ?? activeLine;

  const updateSelectedLine = (patch: Partial<CampaignDialogueLine>) => {
    setDraftKit((prev) => ({
      ...prev,
      lines: prev.lines.map((item, idx) =>
        idx === selectedLineIdx ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleAddLine = () => {
    const newLine: CampaignDialogueLine = {
      id: `s${draftKit.stageNumber}-line-${Date.now().toString(36)}`,
      speakerCardId: cards[0]?.id ?? 'card-terrabane-lvl1',
      speakerTitleOverride: cards[0] ? undefined : 'TERRABANE (LV. 1)',
      side: 'player',
      text: 'State your purpose before entering the crossing.',
      ctaLabel: 'CONTINUE',
    };
    const nextIdx = draftKit.lines.length;
    setDraftKit((prev) => ({
      ...prev,
      lines: [...prev.lines, newLine],
    }));
    setSelectedLineIdx(nextIdx);
    setPreviewLineIdx(nextIdx);
    setStudioStatus('Added new dialogue line. Remember to save when finished.');
  };

  const handleDeleteLine = (idx: number) => {
    if (draftKit.lines.length <= 1) return;
    const nextLines = draftKit.lines.filter((_, i) => i !== idx);
    const clampedIdx = Math.max(0, Math.min(nextLines.length - 1, idx));
    setDraftKit((prev) => ({ ...prev, lines: nextLines }));
    setSelectedLineIdx(clampedIdx);
    setPreviewLineIdx(clampedIdx);
  };

  const handleMoveLine = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= draftKit.lines.length) return;
    const nextLines = [...draftKit.lines];
    const [moved] = nextLines.splice(idx, 1);
    nextLines.splice(target, 0, moved);
    setDraftKit((prev) => ({ ...prev, lines: nextLines }));
    setSelectedLineIdx(target);
    setPreviewLineIdx(target);
  };

  const handleSaveKit = () => {
    const nextStore = upsertStageDialogueKit(effectiveStore, draftKit);
    commitStore(nextStore);
    setStudioStatus(`Saved Stage ${draftKit.stageNumber} Dialogue Kit.`);
  };

  const handleResetStageKit = () => {
    const nextStore = resetStageDialogueKit(effectiveStore, draftKit.stageNumber);
    commitStore(nextStore);
    const restored = getStageDialogueKit(nextStore, draftKit.stageNumber);
    setDraftKit(restored);
    setSelectedLineIdx(0);
    setPreviewLineIdx(0);
    setStudioStatus(`Reset Stage ${draftKit.stageNumber} Dialogue Kit to defaults.`);
  };

  const resolveCardImageSrc = (cardId: string): string | null => {
    const card = cards.find((c) => c.id === cardId);
    if (!card) return null;
    return (
      card.customArtUrl ||
      cachedArtMap[card.artKey] ||
      BUNDLED_CARD_ART[card.artKey] ||
      null
    );
  };

  const runExtractAutoForSource = async (src: string, label: string) => {
    setExtractBusy(true);
    setStudioStatus(null);
    try {
      const result = await extractAutoSolidBackdropFromImageUrl(src, {
        exteriorTolerance: extractTolerance,
        decontaminateEdges: true,
        maxDimension: 512,
      });
      updateSelectedLine({ extractedAvatarUrl: result.dataUrl });
      const nextStore = upsertStageDialogueKit(effectiveStore, {
        ...draftKit,
        lines: draftKit.lines.map((item, idx) =>
          idx === selectedLineIdx ? { ...item, extractedAvatarUrl: result.dataUrl } : item
        ),
      });
      commitStore(nextStore);
      setStudioStatus(
        `Extract Auto complete for ${label} (${result.exteriorClearedPixels.toLocaleString()} background px cleared).`
      );
    } catch (err) {
      setStudioStatus(
        err instanceof Error ? err.message : 'Extract Auto could not process this portrait.'
      );
    } finally {
      setExtractBusy(false);
    }
  };

  const handleExtractSpeakerCard = async () => {
    const src = resolveCardImageSrc(activeLine.speakerCardId);
    if (!src) {
      setStudioStatus('No artwork URL found for the selected speaker card.');
      return;
    }
    const cardName =
      cards.find((c) => c.id === activeLine.speakerCardId)?.name ?? activeLine.speakerCardId;
    await runExtractAutoForSource(src, cardName);
  };

  const handleUploadExtractFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        await runExtractAutoForSource(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="fantasy-panel rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2.5">
            <Compass className="w-6 h-6 text-amber-300 shrink-0" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wider text-[#f3cf88]">
              CAMPAIGN MODE · DIALOGUE KITS, RULES &amp; REWARDS
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#c8b99f] leading-relaxed">
            Central specification and Dialogue Kit Studio for Abyssal Legends Campaign Mode. Configure stage conversations, extract circular portrait cutouts with Extract Auto, and review Stage 1 rules and progression rewards.
          </p>
        </div>

        {(onOpenCampaign || onOpenCampaignArt) && (
          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenCampaignArt && (
              <button
                type="button"
                onClick={onOpenCampaignArt}
                className="btn-bronze-stone px-4 py-2.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                Customize Map &amp; Banner Art
              </button>
            )}
            {onOpenCampaign && (
              <button
                type="button"
                onClick={onOpenCampaign}
                className="btn-bronze-gold px-5 py-2.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-4 h-4 text-amber-200" />
                Open Campaign Map
              </button>
            )}
          </div>
        )}
      </div>

      {/* DIALOGUE KIT STUDIO + EXTRACT AUTO MEDALLION */}
      <section
        data-testid="campaign-dialogue-kit-studio"
        className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-5 border-2 border-[#7b5d38]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#5b472f]/70 pb-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <MessageSquareQuote className="w-5 h-5 text-amber-300 shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
                CAMPAIGN DIALOGUE KIT &amp; EXTRACT AUTO PORTRAIT STUDIO
              </h3>
            </div>
            <p className="text-xs text-[#c8b99f]">
              Reusable parchment scroll &amp; medallion dialogue kits for all stages. Edit Stage 1&apos;s opening encounter between Blightfang (Lv. 1) and Terrabane (Lv. 1) or extract new character cutouts for upcoming stages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetStageKit}
              className="btn-bronze-stone px-3 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Stage {draftKit.stageNumber}
            </button>
            <button
              type="button"
              data-testid="dialogue-kit-save-btn"
              onClick={handleSaveKit}
              className="btn-bronze-gold px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Dialogue Kit
            </button>
          </div>
        </div>

        {/* Stage, Trigger & Activation Controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label
              htmlFor="dialogue-stage-select"
              className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
            >
              CAMPAIGN STAGE
            </label>
            <div className="flex items-center gap-1.5">
              <select
                id="dialogue-stage-select"
                value={[1, 2, 5, 10, 50, 51].includes(selectedStage) ? selectedStage : 'custom'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val !== 'custom') selectStageForEdit(Number(val));
                }}
                className="flex-1 bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-2 text-xs text-[#f3ead8]"
              >
                <option value={1}>Stage 1 — Forest Crossing</option>
                <option value={2}>Stage 2 — The Outcast Hunter</option>
                <option value={5}>Stage 5 — Druid of the Wild</option>
                <option value={10}>Stage 10 — Sylvanus Boss</option>
                <option value={50}>Stage 50 — Verdant Citadel</option>
                <option value={51}>Stage 51 — Sulfur Crossing</option>
                <option value="custom">Custom Stage #{selectedStage}</option>
              </select>
              <input
                type="number"
                min={1}
                max={CAMPAIGN_TOTAL_STAGES}
                aria-label="Custom stage number"
                value={selectedStage}
                onChange={(e) => selectStageForEdit(Number(e.target.value) || 1)}
                className="w-16 bg-[#120e0b] border border-[#5b472f] rounded-md px-2 py-2 text-xs text-center font-mono-nums text-[#f3ead8]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="dialogue-trigger-select"
              className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
            >
              PLAY TIMING ({stageDef.title})
            </label>
            <select
              id="dialogue-trigger-select"
              value={draftKit.trigger}
              onChange={(e) =>
                setDraftKit((prev) => ({
                  ...prev,
                  trigger: e.target.value as CampaignDialogueTrigger,
                }))
              }
              className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-2 text-xs text-[#f3ead8]"
            >
              <option value="battle-start">Battle Start (Before Turn 1)</option>
              <option value="battle-end">Battle End (On Victory)</option>
            </select>
          </div>

          <div>
            <span className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1">
              DIALOGUE STATUS
            </span>
            <button
              type="button"
              onClick={() =>
                setDraftKit((prev) => ({ ...prev, enabled: !prev.enabled }))
              }
              className={`w-full px-3 py-2 rounded-md border font-display text-xs font-bold tracking-wider cursor-pointer transition-colors ${
                draftKit.enabled
                  ? 'bg-emerald-950/60 border-emerald-400/70 text-emerald-200'
                  : 'bg-[#15110d] border-[#4e3d29] text-[#a5957d]'
              }`}
            >
              {draftKit.enabled ? 'ENABLED FOR STAGE' : 'DISABLED (CLICK TO ENABLE)'}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleAddLine}
              className="w-full btn-bronze-stone px-3 py-2 rounded-md font-display text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              Add Dialogue Line
            </button>
          </div>
        </div>

        {/* Live Interactive Parchment Preview */}
        <div className="rounded-xl border border-[#4c3923] bg-[#0b0908]/90 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-display font-bold tracking-wider text-[#d9c39b]">
            <span>LIVE IN-GAME PARCHMENT PREVIEW · STAGE {draftKit.stageNumber}</span>
            <button
              type="button"
              onClick={() => setPreviewLineIdx(0)}
              className="text-[10px] px-2 py-0.5 rounded border border-[#5b472f] bg-[#18130e] hover:border-amber-300 text-amber-200 cursor-pointer"
            >
              Replay From Line 1
            </button>
          </div>

          <CampaignDialogueBanner
            line={previewLine}
            lineIndex={previewLineIdx}
            totalLines={draftKit.lines.length}
            allCards={cards}
            cachedArtMap={cachedArtMap}
            compactPreview
            onPrevious={() => setPreviewLineIdx((idx) => Math.max(0, idx - 1))}
            onAdvance={() =>
              setPreviewLineIdx((idx) =>
                idx + 1 < draftKit.lines.length ? idx + 1 : 0
              )
            }
          />
        </div>

        {/* Line List & Active Line Editor */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Line Sequence Selector */}
          <div className="lg:col-span-4 space-y-2">
            <div className="text-[10px] font-display font-bold tracking-wider text-[#c9b796]">
              SCRIPT SEQUENCE ({draftKit.lines.length} LINES)
            </div>
            <div className="space-y-1.5">
              {draftKit.lines.map((line, idx) => {
                const isSelected = idx === selectedLineIdx;
                const cardName =
                  line.speakerTitleOverride ||
                  cards.find((c) => c.id === line.speakerCardId)?.name ||
                  line.speakerCardId;
                return (
                  <div
                    key={line.id}
                    className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#261d14] border-amber-400/80'
                        : 'bg-[#120e0b] border-[#4b3a26] hover:border-[#785e3c]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLineIdx(idx);
                        setPreviewLineIdx(idx);
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-[10px] font-display font-bold text-amber-300">
                        <span>#{idx + 1}</span>
                        <span className="truncate">{cardName}</span>
                        {line.extractedAvatarUrl && (
                          <span className="text-[9px] text-emerald-300">· EXTRACTED</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#cbbba0] truncate mt-0.5">
                        {line.text}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move line ${idx + 1} up`}
                        disabled={idx === 0}
                        onClick={() => handleMoveLine(idx, -1)}
                        className="p-1 rounded border border-[#4c3a25] text-[#cdbca1] hover:border-amber-300 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move line ${idx + 1} down`}
                        disabled={idx === draftKit.lines.length - 1}
                        onClick={() => handleMoveLine(idx, 1)}
                        className="p-1 rounded border border-[#4c3a25] text-[#cdbca1] hover:border-amber-300 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete line ${idx + 1}`}
                        disabled={draftKit.lines.length <= 1}
                        onClick={() => handleDeleteLine(idx)}
                        className="p-1 rounded border border-rose-500/40 text-rose-300 hover:bg-rose-950/50 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Line Form + Extract Auto Cutout Tool */}
          <div className="lg:col-span-8 fantasy-inset rounded-xl p-4 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="dialogue-speaker-card"
                  className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
                >
                  SPEAKER CHARACTER CARD
                </label>
                <select
                  id="dialogue-speaker-card"
                  value={activeLine.speakerCardId}
                  onChange={(e) =>
                    updateSelectedLine({
                      speakerCardId: e.target.value,
                      speakerTitleOverride: undefined,
                    })
                  }
                  className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-2 text-xs text-[#f3ead8]"
                >
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="dialogue-speaker-heading"
                  className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
                >
                  BANNER HEADING OVERRIDE
                </label>
                <input
                  id="dialogue-speaker-heading"
                  type="text"
                  value={activeLine.speakerTitleOverride ?? ''}
                  onChange={(e) =>
                    updateSelectedLine({
                      speakerTitleOverride: e.target.value || undefined,
                    })
                  }
                  placeholder="e.g. BLIGHTFANG (LV. 1)"
                  className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-2 text-xs text-[#f3ead8]"
                />
              </div>

              <div>
                <label
                  htmlFor="dialogue-speaker-side"
                  className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
                >
                  SPEAKER ROLE &amp; PROMPT
                </label>
                <div className="flex gap-1.5">
                  <select
                    id="dialogue-speaker-side"
                    value={activeLine.side}
                    onChange={(e) =>
                      updateSelectedLine({
                        side: e.target.value as CampaignDialogueLine['side'],
                      })
                    }
                    className="bg-[#120e0b] border border-[#5b472f] rounded-md px-2 py-2 text-xs text-[#f3ead8]"
                  >
                    <option value="enemy">Enemy</option>
                    <option value="player">Player Hero</option>
                    <option value="ally">Ally</option>
                  </select>
                  <input
                    type="text"
                    aria-label="Button prompt label"
                    value={activeLine.ctaLabel ?? ''}
                    onChange={(e) =>
                      updateSelectedLine({ ctaLabel: e.target.value || undefined })
                    }
                    placeholder={
                      selectedLineIdx === draftKit.lines.length - 1
                        ? 'PREPARE FOR BATTLE!'
                        : 'CONTINUE'
                    }
                    className="flex-1 min-w-0 bg-[#120e0b] border border-[#5b472f] rounded-md px-2 py-2 text-xs text-[#f3ead8]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="dialogue-line-text"
                className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
              >
                DIALOGUE MESSAGE
              </label>
              <textarea
                id="dialogue-line-text"
                rows={2}
                value={activeLine.text}
                onChange={(e) => updateSelectedLine({ text: e.target.value })}
                className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-3 py-2 text-xs sm:text-sm text-[#f3ead8] leading-snug"
              />
            </div>

            {/* Extract Auto Portrait Medallion Controls */}
            <div className="rounded-lg border border-[#59442b] bg-[#14100d] p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full border-2 border-[#a88652] bg-[#0b0d12] overflow-hidden shrink-0 flex items-center justify-center">
                  {activeLine.extractedAvatarUrl ? (
                    <img
                      src={activeLine.extractedAvatarUrl}
                      alt="Extracted medallion portrait"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <Scissors className="w-4 h-4 text-[#a99679]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xs font-bold tracking-wider text-amber-200">
                    EXTRACT AUTO MEDALLION PORTRAIT
                  </div>
                  <p className="text-[11px] text-[#b8aa93]">
                    Isolate character from backdrop for the circular dialogue frame (Tolerance: {extractTolerance}).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="range"
                  min={6}
                  max={42}
                  aria-label="Extract Auto backdrop tolerance"
                  value={extractTolerance}
                  onChange={(e) => setExtractTolerance(Number(e.target.value))}
                  className="w-20 accent-amber-400 cursor-pointer"
                />
                <button
                  type="button"
                  data-testid="dialogue-extract-auto-btn"
                  disabled={extractBusy}
                  onClick={() => void handleExtractSpeakerCard()}
                  className="btn-bronze-gold px-3 py-1.5 rounded font-display text-[11px] font-bold tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  {extractBusy ? 'Extracting...' : 'Extract Auto (Card)'}
                </button>
                <button
                  type="button"
                  disabled={extractBusy}
                  onClick={() => uploadInputRef.current?.click()}
                  className="btn-bronze-stone px-3 py-1.5 rounded font-display text-[11px] font-bold tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload &amp; Extract
                </button>
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleUploadExtractFile(e)}
                />
                {activeLine.extractedAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => updateSelectedLine({ extractedAvatarUrl: undefined })}
                    className="px-2.5 py-1.5 rounded border border-[#5b472f] text-[11px] font-bold text-[#d2c1a4] hover:border-rose-400 cursor-pointer"
                  >
                    Use Card Art
                  </button>
                )}
              </div>
            </div>

            {studioStatus && (
              <div className="text-xs font-semibold text-emerald-300">{studioStatus}</div>
            )}
          </div>
        </div>
      </section>

      {/* Rules & Rewards 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Core Campaign Rules */}
        <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
            <Shield className="w-5 h-5 text-amber-300" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              1. CAMPAIGN RULES &amp; DECK CONSTRAINTS
            </h3>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm text-[#d6c9b2]">
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">Terrabane 10-Card Starter Squad:</strong>{' '}
              Terrabane (Lv. 1) leads Campaign Stage 1 with {CAMPAIGN_STARTER_DECK_SIZE} ally cards (1× Dawnblade Lv. 1, 7× Ironclad Lv. 1, 2× Alarion Lv. 1).
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">50-Card Max &amp; 20× Repeat Cap:</strong>{' '}
              Campaign decks expand up to <strong>{CAMPAIGN_MAX_DECK_SIZE} cards maximum</strong> with up to <strong>{MAX_BATTLE_DECK_COPIES} repeat copies</strong> of any card. Unearned locked cards stay hidden in the pool until unlocked.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">Stage 1 Encounter (Forest Crossing):</strong>{' '}
              Mission: <strong>Defeat the enemy hero</strong> Blightfang (Lv. 1) and his 10-card squad (5× Aeliana Lv. 1, 5× Medusara Lv. 1) to earn <strong>+10 Gold</strong> and unlock Stage 2.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">Sequential 1-by-1 Progression:</strong>{' '}
              Defeating Stage N unlocks Stage N+1 across Acts I–X up to Stage {CAMPAIGN_TOTAL_STAGES}. Unconfigured future bosses remain unassigned until populated.
            </li>
          </ul>
        </div>

        {/* Rewards & Pack Opening */}
        <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
            <Package className="w-5 h-5 text-sky-300" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              2. REWARDS &amp; PACK OPENING SYSTEM
            </h3>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm text-[#d6c9b2]">
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-sky-300 font-display">Stage 1 &amp; Mission Victories:</strong>{' '}
              Stage 1 grants <strong>+10 Gold</strong>, <strong>1x Starter Ally Pack ({CAMPAIGN_PACK_CARD_COUNT} cards)</strong>, and unlocks Stage 2. Later missions scale Gold and packs by Act.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">Tier &amp; Act Boss Victories (Every 10th / 50th Stage):</strong>{' '}
              Awards <strong>3x Card Packs</strong> (5x on Final Boss Stage {CAMPAIGN_TOTAL_STAGES}), bonus Gold, and Hero / Ally unlocks.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-purple-300 font-display">3-Slot Rune Altar Pack Opening:</strong>{' '}
              Opening a pack reveals 3 cards and adds them to your unlocked Campaign Pool so they appear inside Deck Edit.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-emerald-300 font-display">No Generated Audio Rule:</strong>{' '}
              Campaign navigation, map selection, dialogue banners, and pack reveals run silently without generating new sound effects.
            </li>
          </ul>
        </div>
      </div>

      {/* Actions & World Structure */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
            <Swords className="w-5 h-5 text-emerald-300" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              3. CAMPAIGN ACTIONS &amp; NAVIGATION FLOW
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#d6c9b2]">
            <div className="fantasy-inset rounded-lg p-3.5 space-y-1">
              <div className="font-display font-bold text-amber-300">MAP MISSIONS</div>
              <p>Browse Acts I–X and sub-tiers, inspect mission objectives &amp; rewards, and enter any unlocked stage.</p>
            </div>
            <div className="fantasy-inset rounded-lg p-3.5 space-y-1">
              <div className="font-display font-bold text-amber-300">DECK EDIT ({CAMPAIGN_MAX_DECK_SIZE} MAX)</div>
              <p>Equip up to {CAMPAIGN_MAX_DECK_SIZE} unlocked cards (up to {MAX_BATTLE_DECK_COPIES}× each). Locked pool cards remain hidden.</p>
            </div>
            <div className="fantasy-inset rounded-lg p-3.5 space-y-1">
              <div className="font-display font-bold text-sky-300">REWARD &amp; PACKS</div>
              <p>Open earned 3-card packs on the Rune Altar to expand your usable Campaign card pool.</p>
            </div>
            <div className="fantasy-inset rounded-lg p-3.5 space-y-1">
              <div className="font-display font-bold text-rose-300">ENEMY DECK PREVIEW</div>
              <p>Inspect Stage 1 enemy hero Blightfang (Lv. 1) and assigned enemy deck slots.</p>
            </div>
          </div>
        </div>

        {/* 10 Acts Progression Overview */}
        <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
            <Crown className="w-5 h-5 text-amber-300" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              4. WORLD MAP STRUCTURE (10 ACTS · 500 STAGES)
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
            {CAMPAIGN_ACTS.map((act) => (
              <div
                key={`guide-act-${act.actNumber}`}
                className="fantasy-inset rounded-lg p-2.5 text-center space-y-0.5"
              >
                <div className="font-display font-bold text-amber-300">{act.title}</div>
                <div className="text-[#f3ead8] font-medium truncate">{act.subtitle}</div>
                <div className="font-mono-nums text-[#9c8c74]">
                  {act.startStage}–{act.endStage}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upgrade Steps Roadmap */}
      <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
          <Sparkles className="w-5 h-5 text-amber-300" />
          <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
            5. CAMPAIGN UPGRADE STEPS &amp; ROADMAP
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#d6c9b2]">
          <div className="fantasy-inset rounded-lg p-4 space-y-2 border border-emerald-500/35">
            <div className="flex items-center gap-2 font-display font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              STEP 1 · STAGE 1 &amp; DIALOGUE KITS
            </div>
            <p>
              Terrabane 10-card starter squad, 50-card max &amp; 20× copy cap, hidden locked pool, Blightfang Lv. 1 Stage 1 encounter, +10 Gold reward, and Dialogue Kit Studio.
            </p>
          </div>

          <div className="fantasy-inset rounded-lg p-4 space-y-2 border border-amber-500/35">
            <div className="flex items-center gap-2 font-display font-bold text-amber-300">
              <Layers className="w-4 h-4" />
              STEP 2 · ACT BOSS &amp; ALLY EXPANSION
            </div>
            <p>
              Populate Stage 2+ allies, dialogue kits with Extract Auto medallions, Tier Bosses (Sylvanus, Malakor), and enemy rosters across Acts I–X.
            </p>
          </div>

          <div className="fantasy-inset rounded-lg p-4 space-y-2 border border-sky-500/35">
            <div className="flex items-center gap-2 font-display font-bold text-sky-300">
              <Crown className="w-4 h-4" />
              STEP 3 · FIELD HERO UPGRADE SYSTEM
            </div>
            <p>
              In-battle / campaign Hero progression with persistent level scaling, ability unlocks, and boss-citadel rewards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
