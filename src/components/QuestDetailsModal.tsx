import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Coins,
  Compass,
  GitBranch,
  Loader2,
  MapPin,
  MessageSquareQuote,
  PackageCheck,
  ScrollText,
  Gift,
  User,
  X,
} from 'lucide-react';
import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import { QUEST_CATEGORY_LABELS, QuestCatalogEntry } from '../data/questCatalogData';
import {
  QuestDetailRecord,
  buildFallbackQuestDetail,
  fetchQuestDetails,
  getCachedQuestDetails,
  resolveQuestRewardItemAndSlot,
} from '../services/questDetailService';
import { getItemLocations, getLocationBadgeStyle } from '../utils/locationHelper';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import type { AppTabId } from './SideNav';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

interface QuestDetailsModalProps {
  quest: QuestCatalogEntry | null;
  isCompleted: boolean;
  completedQuestSet: Set<number>;
  questByIdMap: Map<number, QuestCatalogEntry>;
  inventory: InventorySlot[];
  activeSectionTab?: AppTabId;
  isDarkMode: boolean;
  onClose: () => void;
  onSelectQuest?: (quest: QuestCatalogEntry) => void;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
}

export const QuestDetailsModal: React.FC<QuestDetailsModalProps> = ({
  quest,
  isCompleted,
  completedQuestSet,
  questByIdMap,
  inventory,
  activeSectionTab,
  isDarkMode,
  onClose,
  onSelectQuest,
  onSelectItem,
}) => {
  const [fetchedState, setFetchedState] = useState<{
    questId: number;
    record: QuestDetailRecord;
    done: boolean;
  } | null>(null);
  const [hoveredItem, setHoveredItem] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const questPrewarmTimerRef = useRef<number | null>(null);

  const cachedDetail = useMemo(
    () => (quest ? getCachedQuestDetails(quest.id) : null),
    [quest]
  );

  useEffect(() => {
    setHoveredItem(null);
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
    if (questPrewarmTimerRef.current !== null) {
      window.clearTimeout(questPrewarmTimerRef.current);
      questPrewarmTimerRef.current = null;
    }
    if (!quest || cachedDetail) {
      return;
    }

    let cancelled = false;
    fetchQuestDetails(quest)
      .then((fetched) => {
        if (!cancelled) {
          setFetchedState({ questId: quest.id, record: fetched, done: true });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedState({
            questId: quest.id,
            record: buildFallbackQuestDetail(quest),
            done: true,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [quest, cachedDetail]);

  useEffect(() => {
    return () => {
      if (questPrewarmTimerRef.current !== null) {
        window.clearTimeout(questPrewarmTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!quest) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Keep QuestDetailsModal open if ItemUtilityModal is stacked above it
        if (document.getElementById('item-utility-modal')) return;
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quest, onClose]);

  useEffect(() => {
    if (!quest || typeof document === 'undefined') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [quest]);

  useEffect(() => {
    if (!hoveredItem) return;
    const clear = () => setHoveredItem(null);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [hoveredItem]);

  const activeDetail = useMemo(() => {
    if (!quest) return null;
    if (cachedDetail) return cachedDetail;
    if (fetchedState && fetchedState.questId === quest.id) {
      return fetchedState.record;
    }
    return buildFallbackQuestDetail(quest);
  }, [quest, cachedDetail, fetchedState]);

  const isLoading = Boolean(
    quest && !cachedDetail && !(fetchedState?.questId === quest.id && fetchedState.done)
  );

  const resolvedPrerequisiteQuests = useMemo(
    () =>
      (activeDetail?.prerequisiteQuests || []).map((pq) => ({
        ...pq,
        linkedEntry: questByIdMap.get(pq.id),
        done: completedQuestSet.has(pq.id),
      })),
    [activeDetail, questByIdMap, completedQuestSet]
  );

  const resolvedNextQuests = useMemo(
    () =>
      (activeDetail?.nextQuests || []).map((nq) => ({
        ...nq,
        linkedEntry: questByIdMap.get(nq.id),
        done: completedQuestSet.has(nq.id),
      })),
    [activeDetail, questByIdMap, completedQuestSet]
  );

  const resolvedRequiredItems = useMemo(
    () =>
      (activeDetail?.requiredItems || []).map((ri) => ({
        ri,
        resolved: resolveQuestRewardItemAndSlot(ri, inventory),
        locations: getItemLocations(inventory, ri.itemId, ri.name),
      })),
    [activeDetail, inventory]
  );

  const resolvedGuaranteedRewards = useMemo(() => {
    if (!quest || !activeDetail) return [];
    return activeDetail.guaranteedRewards.map((rw) => ({
      rw,
      resolved: resolveQuestRewardItemAndSlot(
        { ...rw, questName: quest.name, zone: quest.zone },
        inventory
      ),
    }));
  }, [quest, activeDetail, inventory]);

  const resolvedOptionalRewards = useMemo(() => {
    if (!quest || !activeDetail) return [];
    return activeDetail.optionalRewards.map((rw) => ({
      rw,
      resolved: resolveQuestRewardItemAndSlot(
        { ...rw, questName: quest.name, zone: quest.zone },
        inventory
      ),
    }));
  }, [quest, activeDetail, inventory]);

  const scheduleQuestPrewarm = (linkedEntry?: QuestCatalogEntry) => {
    if (!linkedEntry || getCachedQuestDetails(linkedEntry.id)) return;
    if (questPrewarmTimerRef.current !== null) {
      window.clearTimeout(questPrewarmTimerRef.current);
    }
    questPrewarmTimerRef.current = window.setTimeout(() => {
      fetchQuestDetails(linkedEntry).catch(() => {});
    }, 65);
  };

  const cancelQuestPrewarm = () => {
    if (questPrewarmTimerRef.current !== null) {
      window.clearTimeout(questPrewarmTimerRef.current);
      questPrewarmTimerRef.current = null;
    }
  };

  if (!quest || !activeDetail || typeof document === 'undefined') return null;

  const isMsq = quest.category === 'msq';
  const isBlue = !isMsq && quest.isFeatureUnlock;
  const typeLabel = isMsq
    ? 'Main Scenario Quest'
    : isBlue
    ? 'Feature Unlock (Blue)'
    : QUEST_CATEGORY_LABELS[quest.category];

  const typeBadgeClass = isMsq
    ? isDarkMode
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
      : 'bg-rose-50 text-rose-700 border-rose-200'
    : isBlue
    ? isDarkMode
      ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
      : 'bg-sky-50 text-sky-700 border-sky-200'
    : isDarkMode
    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
    : 'bg-amber-50 text-amber-700 border-amber-200';

  const issuerNpc = activeDetail.issuerNpc || quest.npc?.trim() || '';
  const targetNpc =
    activeDetail.targetNpc &&
    activeDetail.targetNpc.trim().toLowerCase() !== issuerNpc.trim().toLowerCase()
      ? activeDetail.targetNpc.trim()
      : '';
  const locationLabel = activeDetail.location || quest.startZone || quest.zone;
  const coordsLabel =
    typeof quest.x === 'number' && typeof quest.y === 'number'
      ? `X: ${quest.x.toFixed(1)}, Y: ${quest.y.toFixed(1)}`
      : '';

  const hasPrereqsOrTurnIns =
    activeDetail.prerequisiteQuests.length > 0 ||
    activeDetail.nextQuests.length > 0 ||
    activeDetail.requiredItems.length > 0;

  const hasLoreOrDialogue =
    activeDetail.objectives.length > 0 ||
    activeDetail.journalEntries.length > 0 ||
    activeDetail.dialogue.length > 0;

  const hasAnyReward =
    activeDetail.gilReward > 0 ||
    activeDetail.xpReward > 0 ||
    activeDetail.guaranteedRewards.length > 0 ||
    activeDetail.optionalRewards.length > 0;

  const modalGlow = getTabModalGlowPreset(activeSectionTab ?? 'quests');

  return createPortal(
    <div
      id="quest-details-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quest-details-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overscroll-contain"
    >
      <div className="relative w-full max-w-3xl pointer-events-none">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${modalGlow.radialBgClass}`}
        />
        <div
          className={`pointer-events-auto relative z-10 w-full max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border ${
            isDarkMode
              ? `bg-[#0B101B] text-slate-100 ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`
              : `bg-white text-slate-900 ${modalGlow.lightBorderClass} ${modalGlow.lightShadowClass}`
          }`}
        >
          {/* Modal Header / Quest Overview */}
          <div
            className={`sticky top-0 z-10 shrink-0 px-5 py-4 sm:px-6 sm:py-5 border-b ${
              isDarkMode ? `${modalGlow.headerBgClass} ${modalGlow.headerBorderClass}` : 'bg-slate-50 border-slate-200'
            }`}
          >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${typeBadgeClass}`}
                >
                  {typeLabel}
                </span>
                <span
                  className={`text-xs font-mono font-semibold tabular-nums ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  Lv. {activeDetail.level || quest.level}
                </span>
                <span className="text-slate-500 text-xs" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`text-xs font-medium ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {quest.expansion}
                </span>
                {quest.genre && (
                  <>
                    <span className="text-slate-500 text-xs" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-400">{quest.genre}</span>
                  </>
                )}
                {activeDetail.patch && (
                  <>
                    <span className="text-slate-500 text-xs" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      Patch {activeDetail.patch}
                    </span>
                  </>
                )}
              </div>

              <h2
                id="quest-details-title"
                className={`text-lg sm:text-xl font-bold leading-snug tracking-tight ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                {activeDetail.name}
              </h2>

              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {issuerNpc && (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>{issuerNpc}</span>
                    {targetNpc && (
                      <>
                        <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                        <span>{targetNpc}</span>
                      </>
                    )}
                  </span>
                )}
                {locationLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{locationLabel}</span>
                    {coordsLabel && (
                      <span className="font-mono tabular-nums text-slate-400">
                        ({coordsLabel})
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                title="Quest completion state is synced automatically from Dalamud Relay"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold select-none ${
                  isCompleted
                    ? isDarkMode
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : isDarkMode
                    ? 'bg-slate-900 border-slate-800 text-slate-400'
                    : 'bg-slate-100 border-slate-200 text-slate-600'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{isCompleted ? 'Completed' : 'Incomplete'}</span>
              </span>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close quest details"
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div
          ref={bodyRef}
          onScroll={() => setHoveredItem(null)}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5 space-y-5"
        >
          {/* Section 1: Prerequisites, Follow-Ups & Turn-Ins */}
          {hasPrereqsOrTurnIns && (
            <section
              className={`rounded-xl border p-4 space-y-4 ${
                isDarkMode
                  ? 'bg-[#080C15] border-slate-800/90'
                  : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-sky-400 shrink-0" />
                <h3
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Prerequisites & Turn-Ins
                </h3>
              </div>

              {(resolvedPrerequisiteQuests.length > 0 || resolvedNextQuests.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {resolvedPrerequisiteQuests.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Required Prior Quests
                      </div>
                      <div className="space-y-1.5">
                        {resolvedPrerequisiteQuests.map((pq) => {
                          const canNavigate = Boolean(pq.linkedEntry && onSelectQuest);
                          return canNavigate ? (
                            <button
                              key={`prereq-${pq.id}`}
                              type="button"
                              onMouseEnter={() => scheduleQuestPrewarm(pq.linkedEntry)}
                              onMouseLeave={cancelQuestPrewarm}
                              onClick={() => pq.linkedEntry && onSelectQuest?.(pq.linkedEntry)}
                              className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                                isDarkMode
                                  ? 'bg-[#0C1220] border-slate-800 hover:border-sky-500/50 text-slate-200'
                                  : 'bg-white border-slate-200 hover:border-sky-400 text-slate-800'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                {pq.done ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                )}
                                <span className="truncate font-medium">{pq.name}</span>
                              </span>
                              <span className="text-[10px] text-sky-400 shrink-0 font-semibold">
                                View
                              </span>
                            </button>
                          ) : (
                            <div
                              key={`prereq-${pq.id}`}
                              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs ${
                                isDarkMode
                                  ? 'bg-[#0C1220] border-slate-800 text-slate-300'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              {pq.done ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              )}
                              <span className="truncate">{pq.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {resolvedNextQuests.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Follow-Up Unlocks
                      </div>
                      <div className="space-y-1.5">
                        {resolvedNextQuests.map((nq) => {
                          const canNavigate = Boolean(nq.linkedEntry && onSelectQuest);
                          return canNavigate ? (
                            <button
                              key={`next-${nq.id}`}
                              type="button"
                              onMouseEnter={() => scheduleQuestPrewarm(nq.linkedEntry)}
                              onMouseLeave={cancelQuestPrewarm}
                              onClick={() => nq.linkedEntry && onSelectQuest?.(nq.linkedEntry)}
                              className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                                isDarkMode
                                  ? 'bg-[#0C1220] border-slate-800 hover:border-sky-500/50 text-slate-200'
                                  : 'bg-white border-slate-200 hover:border-sky-400 text-slate-800'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                {nq.done ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <ArrowRight className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                )}
                                <span className="truncate font-medium">{nq.name}</span>
                              </span>
                              <span className="text-[10px] text-sky-400 shrink-0 font-semibold">
                                View
                              </span>
                            </button>
                          ) : (
                            <div
                              key={`next-${nq.id}`}
                              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs ${
                                isDarkMode
                                  ? 'bg-[#0C1220] border-slate-800 text-slate-300'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              {nq.done ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <ArrowRight className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                              )}
                              <span className="truncate">{nq.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {resolvedRequiredItems.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Required Turn-In Items
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {resolvedRequiredItems.map(({ ri, resolved, locations }, idx) => {
                      const hasEnough = resolved.ownedQty >= ri.quantity;
                      const hasPartial = resolved.ownedQty > 0 && !hasEnough;

                      return (
                        <button
                          key={`turnin-${ri.itemId || idx}-${ri.name}`}
                          type="button"
                          onMouseEnter={(e) =>
                            setHoveredItem({
                              slot: resolved.tooltipSlot,
                              rect: e.currentTarget.getBoundingClientRect(),
                            })
                          }
                          onMouseLeave={() => setHoveredItem(null)}
                          onFocus={(e) =>
                            setHoveredItem({
                              slot: resolved.tooltipSlot,
                              rect: e.currentTarget.getBoundingClientRect(),
                            })
                          }
                          onBlur={() => setHoveredItem(null)}
                          onClick={() => onSelectItem(resolved.item, resolved.matchedInventorySlot)}
                          className={`text-left flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                            hasEnough
                              ? isDarkMode
                                ? 'bg-amber-500/[0.08] border-amber-500/40 hover:border-amber-400'
                                : 'bg-amber-50 border-amber-300 hover:border-amber-400'
                              : isDarkMode
                              ? 'bg-[#0C1220] border-slate-800 hover:border-sky-500/50'
                              : 'bg-white border-slate-200 hover:border-sky-400'
                          }`}
                        >
                          <FFXIVItemIcon
                            icon={resolved.item.icon}
                            itemId={resolved.item.id || ri.itemId}
                            name={ri.name}
                            category={resolved.item.category}
                            sizeClassName="w-8 h-8"
                            roundedClassName="rounded-lg"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-xs font-semibold truncate ${
                                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                                }`}
                              >
                                {ri.name}
                              </span>
                              <span
                                className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                                  hasEnough
                                    ? 'text-emerald-400'
                                    : hasPartial
                                    ? 'text-amber-400'
                                    : 'text-slate-400'
                                }`}
                              >
                                {resolved.ownedQty}/{ri.quantity}
                              </span>
                            </div>

                            {locations.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1">
                                <PackageCheck className="w-3 h-3 text-amber-400 shrink-0" />
                                {locations.slice(0, 2).map((loc, locIdx) => (
                                  <span
                                    key={locIdx}
                                    className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${getLocationBadgeStyle(
                                      loc.location,
                                      Boolean(loc.isRetainer),
                                      isDarkMode
                                    )}`}
                                  >
                                    {loc.label} ({loc.quantity})
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400">
                                Not currently in bags or retainers
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Section 2: Quest Lore, Objectives & Dialogue */}
          <section
            className={`rounded-xl border p-4 space-y-4 ${
              isDarkMode
                ? 'bg-[#080C15] border-slate-800/90'
                : 'bg-slate-50/70 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                <h3
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Quest Lore & Full Dialogue
                </h3>
              </div>
              {isLoading && (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-sky-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Fetching quest script…</span>
                </span>
              )}
            </div>

            {isLoading && !hasLoreOrDialogue ? (
              <div className="space-y-2.5 animate-pulse">
                <div
                  className={`h-3.5 rounded w-3/4 ${
                    isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
                  }`}
                />
                <div
                  className={`h-3.5 rounded w-full ${
                    isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
                  }`}
                />
                <div
                  className={`h-3.5 rounded w-5/6 ${
                    isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
                  }`}
                />
              </div>
            ) : hasLoreOrDialogue ? (
              <div className="space-y-4">
                {activeDetail.objectives.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Objectives</span>
                    </div>
                    <ol className="space-y-1.5 pl-4 list-decimal text-xs leading-relaxed">
                      {activeDetail.objectives.map((obj, idx) => (
                        <li
                          key={`obj-${idx}`}
                          className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}
                        >
                          {obj}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {activeDetail.journalEntries.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      <ScrollText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>Journal Synopsis</span>
                    </div>
                    <div className="space-y-2">
                      {activeDetail.journalEntries.map((entry, idx) => (
                        <p
                          key={`journal-${idx}`}
                          className={`text-xs leading-relaxed px-3 py-2 rounded-lg border ${
                            isDarkMode
                              ? 'bg-[#0C1220] border-slate-800/80 text-slate-200'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {entry}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {activeDetail.dialogue.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        <MessageSquareQuote className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>NPC Script & Dialogue ({activeDetail.dialogue.length})</span>
                      </div>
                    </div>
                    <div
                      className={`max-h-72 overflow-y-auto overscroll-contain rounded-lg border divide-y ${
                        isDarkMode
                          ? 'bg-[#060910] border-slate-800 divide-slate-800/70'
                          : 'bg-white border-slate-200 divide-slate-100'
                      }`}
                    >
                      {activeDetail.dialogue.map((line, idx) => (
                        <div key={`dlg-${idx}`} className="px-3.5 py-2.5 text-xs space-y-0.5">
                          <div className="font-semibold text-sky-400">{line.speaker}</div>
                          <p
                            className={`leading-relaxed ${
                              isDarkMode ? 'text-slate-200' : 'text-slate-800'
                            }`}
                          >
                            {line.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div
                className={`rounded-lg border p-3.5 text-xs leading-relaxed ${
                  isDarkMode
                    ? 'bg-[#0C1220] border-slate-800 text-slate-300'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <p>
                  {issuerNpc
                    ? `Speak with ${issuerNpc}${locationLabel ? ` in ${locationLabel}` : ''}${
                        coordsLabel ? ` (${coordsLabel})` : ''
                      } to undertake this Lv. ${activeDetail.level || quest.level} ${quest.expansion} quest.`
                    : `This Lv. ${activeDetail.level || quest.level} ${quest.expansion} quest takes place in ${
                        locationLabel || 'Eorzea'
                      }.`}
                </p>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Full journal entries and NPC dialogue script are unavailable offline or were not returned by XIVAPI for this quest.
                </p>
              </div>
            )}
          </section>

          {/* Section 3: Complete Rewards */}
          <section
            className={`rounded-xl border p-4 space-y-4 ${
              isDarkMode
                ? 'bg-[#080C15] border-slate-800/90'
                : 'bg-slate-50/70 border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-400 shrink-0" />
                <h3
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Complete Rewards
                </h3>
              </div>

              {(activeDetail.gilReward > 0 || activeDetail.xpReward > 0) && (
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                  {activeDetail.xpReward > 0 && (
                    <span className={isDarkMode ? 'text-sky-300' : 'text-sky-700'}>
                      {activeDetail.xpReward.toLocaleString()} EXP
                    </span>
                  )}
                  {activeDetail.gilReward > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                      <Coins className="w-3.5 h-3.5 shrink-0" />
                      {activeDetail.gilReward.toLocaleString()} Gil
                    </span>
                  )}
                </div>
              )}
            </div>

            {hasAnyReward ? (
              <div className="space-y-4">
                {resolvedGuaranteedRewards.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Guaranteed Rewards ({resolvedGuaranteedRewards.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {resolvedGuaranteedRewards.map(({ rw, resolved }, idx) => {
                        return (
                          <button
                            key={`guar-${rw.itemId || idx}-${rw.name}`}
                            type="button"
                            onMouseEnter={(e) =>
                              setHoveredItem({
                                slot: resolved.tooltipSlot,
                                rect: e.currentTarget.getBoundingClientRect(),
                              })
                            }
                            onMouseLeave={() => setHoveredItem(null)}
                            onFocus={(e) =>
                              setHoveredItem({
                                slot: resolved.tooltipSlot,
                                rect: e.currentTarget.getBoundingClientRect(),
                              })
                            }
                            onBlur={() => setHoveredItem(null)}
                            onClick={() => onSelectItem(resolved.item, resolved.matchedInventorySlot)}
                            className={`text-left flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0C1220] border-slate-800 hover:border-sky-500/60'
                                : 'bg-white border-slate-200 hover:border-sky-400'
                            }`}
                          >
                            <FFXIVItemIcon
                              icon={rw.icon || resolved.item.icon}
                              itemId={resolved.item.id || rw.itemId}
                              name={rw.name}
                              category={resolved.item.category}
                              sizeClassName="w-8 h-8"
                              roundedClassName="rounded-lg"
                              showHQBadge={false}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-xs font-semibold truncate ${
                                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                                  }`}
                                >
                                  {rw.name}
                                </span>
                                {rw.quantity > 1 && (
                                  <span className="text-xs font-mono font-bold tabular-nums text-sky-400 shrink-0">
                                    ×{rw.quantity}
                                  </span>
                                )}
                              </div>
                              {resolved.ownedQty > 0 && (
                                <div className="text-[10px] font-mono tabular-nums text-emerald-400">
                                  Owned: {resolved.ownedQty}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {resolvedOptionalRewards.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Optional Rewards — Choose One ({resolvedOptionalRewards.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {resolvedOptionalRewards.map(({ rw, resolved }, idx) => {
                        return (
                          <button
                            key={`opt-${rw.itemId || idx}-${rw.name}`}
                            type="button"
                            onMouseEnter={(e) =>
                              setHoveredItem({
                                slot: resolved.tooltipSlot,
                                rect: e.currentTarget.getBoundingClientRect(),
                              })
                            }
                            onMouseLeave={() => setHoveredItem(null)}
                            onFocus={(e) =>
                              setHoveredItem({
                                slot: resolved.tooltipSlot,
                                rect: e.currentTarget.getBoundingClientRect(),
                              })
                            }
                            onBlur={() => setHoveredItem(null)}
                            onClick={() => onSelectItem(resolved.item, resolved.matchedInventorySlot)}
                            className={`text-left flex items-center gap-2.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0C1220] border-slate-800 hover:border-amber-400/60'
                                : 'bg-white border-slate-200 hover:border-amber-400'
                            }`}
                          >
                            <FFXIVItemIcon
                              icon={rw.icon || resolved.item.icon}
                              itemId={resolved.item.id || rw.itemId}
                              name={rw.name}
                              category={resolved.item.category}
                              sizeClassName="w-8 h-8"
                              roundedClassName="rounded-lg"
                              showHQBadge={false}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-xs font-semibold truncate ${
                                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                                  }`}
                                >
                                  {rw.name}
                                </span>
                                {rw.quantity > 1 && (
                                  <span className="text-xs font-mono font-bold tabular-nums text-amber-400 shrink-0">
                                    ×{rw.quantity}
                                  </span>
                                )}
                              </div>
                              {resolved.ownedQty > 0 && (
                                <div className="text-[10px] font-mono tabular-nums text-emerald-400">
                                  Owned: {resolved.ownedQty}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No item, Gil, or EXP rewards recorded for this quest.
              </p>
            )}
          </section>
        </div>
        </div>
      </div>

      {hoveredItem && (
        <ItemHoverTooltip
          slot={hoveredItem.slot}
          anchorRect={hoveredItem.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>,
    document.body
  );
};
