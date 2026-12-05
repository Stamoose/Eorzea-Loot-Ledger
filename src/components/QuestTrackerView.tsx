import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Circle,
  MapPin,
  PackageCheck,
  ScrollText,
  Search,
  User,
} from 'lucide-react';
import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import {
  filterReachableQuests,
  QUEST_CATALOG,
  QUEST_CATEGORY_LABELS,
  QUEST_EXPANSIONS,
  QUEST_REWARD_ICONS,
  QUEST_TYPE_OPTIONS,
  QuestCatalogEntry,
  QuestExpansion,
  QuestTypeFilter,
} from '../data/questCatalogData';
import {
  DetectedQuestTurnInMatch,
  SyncedQuestState,
  detectQuestTurnInItemsInInventory,
} from '../utils/completionistProgressManager';
import { getLocationBadgeStyle } from '../utils/locationHelper';
import { isNonItemQuestUnlock } from '../utils/itemClassificationHelper';
import { prefetchItemMetadataBatch } from '../services/ffxivApiService';
import {
  fetchQuestDetails,
  getCachedQuestDetails,
  resolveQuestRewardItemAndSlot,
} from '../services/questDetailService';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { ThemedSelect } from './ThemedSelect';

interface QuestTrackerViewProps {
  inventory: InventorySlot[];
  syncedQuestState: SyncedQuestState;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onSelectQuest: (quest: QuestCatalogEntry) => void;
  onToggleQuestCompleted?: (questId: number) => void;
  isDarkMode: boolean;
}

interface ZoneQuestGroup {
  zone: string;
  minLevel: number;
  maxLevel: number;
  quests: QuestCatalogEntry[];
  totalCount: number;
  completedCount: number;
  turnInReadyCount: number;
}

interface ExpansionQuestGroup {
  expansion: QuestExpansion;
  quests: QuestCatalogEntry[];
  totalCount: number;
  completedCount: number;
  msqCompleted: number;
  msqTotal: number;
  blueCompleted: number;
  blueTotal: number;
  sideCompleted: number;
  sideTotal: number;
  turnInReadyCount: number;
  zones: ZoneQuestGroup[];
}

const ZONE_BATCH_SIZE = 60;

const EXPANSION_ACCENT_BAR: Record<QuestExpansion, string> = {
  Dawntrail: 'bg-amber-400',
  Endwalker: 'bg-sky-400',
  Shadowbringers: 'bg-purple-400',
  Stormblood: 'bg-rose-400',
  Heavensward: 'bg-indigo-400',
  'A Realm Reborn': 'bg-emerald-400',
};

type QuestTierFilter = 'all' | 'msq' | 'blue' | 'side';

function matchesQuestType(quest: QuestCatalogEntry, questType: QuestTypeFilter): boolean {
  if (questType === 'all') return true;
  if (questType === 'feature') return quest.isFeatureUnlock;
  return quest.category === questType;
}

function matchesQuestTier(quest: QuestCatalogEntry, questTier: QuestTierFilter): boolean {
  if (questTier === 'all') return true;
  if (questTier === 'msq') return quest.category === 'msq';
  if (questTier === 'blue') return quest.category !== 'msq' && quest.isFeatureUnlock;
  return quest.category !== 'msq' && !quest.isFeatureUnlock;
}

export const QuestTrackerView: React.FC<QuestTrackerViewProps> = ({
  inventory,
  syncedQuestState,
  onSelectItem,
  onSelectQuest,
  onToggleQuestCompleted,
  isDarkMode,
}) => {
  const [selectedExpansion, setSelectedExpansion] = useState<'All' | QuestExpansion>('All');
  const [selectedQuestType, setSelectedQuestType] = useState<QuestTypeFilter>('all');
  const [selectedQuestTier, setSelectedQuestTier] = useState<QuestTierFilter>('all');
  const [selectedZone, setSelectedZone] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [hideCompleted, setHideCompleted] = useState<boolean>(false);
  const [onlyTurnInReady, setOnlyTurnInReady] = useState<boolean>(false);

  const [expandedExpansions, setExpandedExpansions] = useState<Record<string, boolean>>({});
  const [expandedZones, setExpandedZones] = useState<Record<string, boolean>>({});
  const [zoneRenderLimits, setZoneRenderLimits] = useState<Record<string, number>>({});
  const [hoveredRewardItem, setHoveredRewardItem] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);
  const questPrewarmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (questPrewarmTimerRef.current !== null) {
        window.clearTimeout(questPrewarmTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hoveredRewardItem) return;
    const clear = () => setHoveredRewardItem(null);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [hoveredRewardItem]);

  const completedQuestSet = useMemo(
    () => new Set<number>(syncedQuestState.completedQuestIds || []),
    [syncedQuestState.completedQuestIds]
  );

  const reachableCatalog = useMemo(
    () => filterReachableQuests(QUEST_CATALOG, completedQuestSet),
    [completedQuestSet]
  );

  // Fast O(N) scan of incomplete quests whose required turn-in/catalyst items exist in storage/retainers
  const turnInMatchesByQuestId = useMemo(
    () => detectQuestTurnInItemsInInventory(inventory, reachableCatalog, completedQuestSet),
    [inventory, reachableCatalog, completedQuestSet]
  );

  // Global summary KPIs across reachable catalog
  const summaryStats = useMemo(() => {
    let completed = 0;
    let msqTotal = 0;
    let msqCompleted = 0;
    let blueTotal = 0;
    let blueCompleted = 0;
    let sideTotal = 0;
    let sideCompleted = 0;

    for (const q of reachableCatalog) {
      const done = completedQuestSet.has(q.id);
      if (done) completed++;
      if (q.category === 'msq') {
        msqTotal++;
        if (done) msqCompleted++;
      } else if (q.isFeatureUnlock) {
        blueTotal++;
        if (done) blueCompleted++;
      } else {
        sideTotal++;
        if (done) sideCompleted++;
      }
    }

    return {
      total: reachableCatalog.length,
      completed,
      pct: reachableCatalog.length > 0 ? Math.round((completed / reachableCatalog.length) * 100) : 0,
      msqTotal,
      msqCompleted,
      blueTotal,
      blueCompleted,
      sideTotal,
      sideCompleted,
      turnInReadyCount: turnInMatchesByQuestId.size,
    };
  }, [reachableCatalog, completedQuestSet, turnInMatchesByQuestId]);

  // Available zones scoped by active Expansion + Quest Type + Quest Tier
  const availableZones = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of reachableCatalog) {
      if (selectedExpansion !== 'All' && q.expansion !== selectedExpansion) continue;
      if (!matchesQuestType(q, selectedQuestType)) continue;
      if (!matchesQuestTier(q, selectedQuestTier)) continue;
      counts.set(q.zone, (counts.get(q.zone) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([zone, count]) => ({ zone, count }));
  }, [reachableCatalog, selectedExpansion, selectedQuestType, selectedQuestTier]);

  useEffect(() => {
    if (selectedZone !== 'All' && !availableZones.some((z) => z.zone === selectedZone)) {
      setSelectedZone('All');
    }
  }, [availableZones, selectedZone]);

  // Scope quests by expansion, type, tier, zone, and search BEFORE visibility toggles so progress totals stay accurate
  const scopedQuests = useMemo(() => {
    const qLower = deferredSearch.trim().toLowerCase();
    return reachableCatalog.filter((quest) => {
      if (selectedExpansion !== 'All' && quest.expansion !== selectedExpansion) return false;
      if (!matchesQuestType(quest, selectedQuestType)) return false;
      if (!matchesQuestTier(quest, selectedQuestTier)) return false;
      if (selectedZone !== 'All' && quest.zone !== selectedZone) return false;

      if (qLower) {
        const nameMatch = quest.name.toLowerCase().includes(qLower);
        const npcMatch = quest.npc.toLowerCase().includes(qLower);
        const zoneMatch = quest.zone.toLowerCase().includes(qLower);
        const startZoneMatch = quest.startZone?.toLowerCase().includes(qLower) ?? false;
        const genreMatch = quest.genre.toLowerCase().includes(qLower);
        const rewardMatch = quest.rewards?.some((r) => r.toLowerCase().includes(qLower)) ?? false;
        const reqMatch = quest.reqItems?.some((ri) => ri.name.toLowerCase().includes(qLower)) ?? false;
        if (!nameMatch && !npcMatch && !zoneMatch && !startZoneMatch && !genreMatch && !rewardMatch && !reqMatch) {
          return false;
        }
      }

      return true;
    });
  }, [
    reachableCatalog,
    deferredSearch,
    selectedExpansion,
    selectedQuestType,
    selectedQuestTier,
    selectedZone,
  ]);

  // Visible quests after Hide Completed & Turn-In Ready filters
  const filteredQuests = useMemo(() => {
    if (!hideCompleted && !onlyTurnInReady) return scopedQuests;
    return scopedQuests.filter((quest) => {
      const isDone = completedQuestSet.has(quest.id);
      if (hideCompleted && isDone) return false;
      if (onlyTurnInReady && (isDone || !turnInMatchesByQuestId.has(quest.id))) return false;
      return true;
    });
  }, [scopedQuests, hideCompleted, onlyTurnInReady, completedQuestSet, turnInMatchesByQuestId]);

  // Group quests into Expansion -> Zone hierarchy using full scoped totals + filtered display quests
  const expansionGroups: ExpansionQuestGroup[] = useMemo(() => {
    const byExpansion = new Map<QuestExpansion, QuestCatalogEntry[]>();
    for (const q of scopedQuests) {
      const list = byExpansion.get(q.expansion);
      if (list) list.push(q);
      else byExpansion.set(q.expansion, [q]);
    }

    const groups: ExpansionQuestGroup[] = [];
    for (const expansion of QUEST_EXPANSIONS) {
      const allInExpansion = byExpansion.get(expansion);
      if (!allInExpansion || allInExpansion.length === 0) continue;

      let completedCount = 0;
      let msqCompleted = 0;
      let msqTotal = 0;
      let blueCompleted = 0;
      let blueTotal = 0;
      let sideCompleted = 0;
      let sideTotal = 0;
      let turnInReadyCount = 0;

      const zoneMap = new Map<string, QuestCatalogEntry[]>();
      for (const q of allInExpansion) {
        const done = completedQuestSet.has(q.id);
        if (done) completedCount++;
        if (q.category === 'msq') {
          msqTotal++;
          if (done) msqCompleted++;
        } else if (q.isFeatureUnlock) {
          blueTotal++;
          if (done) blueCompleted++;
        } else {
          sideTotal++;
          if (done) sideCompleted++;
        }
        if (!done && turnInMatchesByQuestId.has(q.id)) {
          turnInReadyCount++;
        }
        const zList = zoneMap.get(q.zone);
        if (zList) zList.push(q);
        else zoneMap.set(q.zone, [q]);
      }

      const zones: ZoneQuestGroup[] = [];
      for (const [zone, zAllQuests] of zoneMap.entries()) {
        let zCompleted = 0;
        let zTurnInReady = 0;
        let nonOneMin = 999;
        let allMin = 999;
        let maxLevel = 0;
        const zVisibleQuests: QuestCatalogEntry[] = [];

        for (const zq of zAllQuests) {
          const lvl = zq.level || 1;
          if (lvl < allMin) allMin = lvl;
          if (lvl > 1 && lvl < nonOneMin) nonOneMin = lvl;
          if (lvl > maxLevel) maxLevel = lvl;
          const done = completedQuestSet.has(zq.id);
          if (done) zCompleted++;
          else if (turnInMatchesByQuestId.has(zq.id)) zTurnInReady++;

          if (hideCompleted && done) continue;
          if (onlyTurnInReady && (done || !turnInMatchesByQuestId.has(zq.id))) continue;
          zVisibleQuests.push(zq);
        }

        if (zVisibleQuests.length === 0) continue;
        const minLevel = nonOneMin !== 999 ? nonOneMin : allMin === 999 ? 1 : allMin;
        const resolvedMaxLevel = maxLevel > 0 ? Math.max(minLevel, maxLevel) : minLevel;
        zones.push({
          zone,
          minLevel,
          maxLevel: resolvedMaxLevel,
          quests: zVisibleQuests,
          totalCount: zAllQuests.length,
          completedCount: zCompleted,
          turnInReadyCount: zTurnInReady,
        });
      }

      if (zones.length === 0) continue;
      zones.sort((a, b) => a.minLevel - b.minLevel || a.zone.localeCompare(b.zone));

      const visibleExpQuests = zones.flatMap((z) => z.quests);
      groups.push({
        expansion,
        quests: visibleExpQuests,
        totalCount: allInExpansion.length,
        completedCount,
        msqCompleted,
        msqTotal,
        blueCompleted,
        blueTotal,
        sideCompleted,
        sideTotal,
        turnInReadyCount,
        zones,
      });
    }

    return groups;
  }, [scopedQuests, hideCompleted, onlyTurnInReady, completedQuestSet, turnInMatchesByQuestId]);

  const hasNarrowingFilter = Boolean(
    deferredSearch.trim() ||
      selectedExpansion !== 'All' ||
      selectedZone !== 'All' ||
      onlyTurnInReady
  );

  const isExpansionOpen = (expansion: QuestExpansion): boolean => {
    if (expandedExpansions[expansion] !== undefined) {
      return expandedExpansions[expansion];
    }
    return hasNarrowingFilter;
  };

  const isZoneOpen = (expansion: QuestExpansion, zone: string): boolean => {
    const key = `${expansion}::${zone}`;
    if (expandedZones[key] !== undefined) {
      return expandedZones[key];
    }
    return Boolean(
      deferredSearch.trim() ||
        selectedZone !== 'All' ||
        onlyTurnInReady
    );
  };

  // Pre-fetch item IDs and tradability metadata for visible rewards in expanded zones
  useEffect(() => {
    const visibleRewards: Array<{ id?: number; name: string }> = [];
    const seen = new Set<string>();

    for (const group of expansionGroups) {
      if (!isExpansionOpen(group.expansion)) continue;
      for (const zoneGroup of group.zones) {
        if (!isZoneOpen(group.expansion, zoneGroup.zone)) continue;
        const zoneKey = `${group.expansion}::${zoneGroup.zone}`;
        const renderLimit = zoneRenderLimits[zoneKey] || ZONE_BATCH_SIZE;
        const visibleQuests = zoneGroup.quests.slice(0, renderLimit);
        for (const quest of visibleQuests) {
          if (!quest.rewards || quest.rewards.length === 0) continue;
          for (const rewardName of quest.rewards) {
            if (isNonItemQuestUnlock(rewardName)) continue;
            const key = rewardName.trim().toLowerCase();
            if (!key || seen.has(key)) continue;
            seen.add(key);
            const meta = QUEST_REWARD_ICONS[rewardName];
            visibleRewards.push({
              id: meta?.itemId,
              name: rewardName,
            });
          }
        }
      }
    }

    if (visibleRewards.length === 0) return;
    const timer = window.setTimeout(() => {
      prefetchItemMetadataBatch(visibleRewards).catch(() => {});
    }, 60);
    return () => window.clearTimeout(timer);
  }, [
    expansionGroups,
    expandedExpansions,
    expandedZones,
    zoneRenderLimits,
    deferredSearch,
    selectedExpansion,
    selectedZone,
    onlyTurnInReady,
  ]);

  const toggleExpansionOpen = (expansion: QuestExpansion) => {
    setExpandedExpansions((prev) => ({
      ...prev,
      [expansion]: !isExpansionOpen(expansion),
    }));
  };

  const toggleZoneOpen = (expansion: QuestExpansion, zone: string) => {
    const key = `${expansion}::${zone}`;
    setExpandedZones((prev) => ({
      ...prev,
      [key]: !isZoneOpen(expansion, zone),
    }));
  };

  const allExpanded =
    expansionGroups.length > 0 && expansionGroups.every((g) => isExpansionOpen(g.expansion));

  const handleToggleExpandAll = () => {
    const targetOpen = !allExpanded;
    const nextExp: Record<string, boolean> = {};
    const nextZones: Record<string, boolean> = {};
    for (const g of expansionGroups) {
      nextExp[g.expansion] = targetOpen;
      if (!targetOpen) {
        for (const z of g.zones) {
          nextZones[`${g.expansion}::${z.zone}`] = false;
        }
      }
    }
    setExpandedExpansions(nextExp);
    if (!targetOpen) setExpandedZones(nextZones);
  };

  const msqPct =
    summaryStats.msqTotal > 0
      ? Math.round((summaryStats.msqCompleted / summaryStats.msqTotal) * 100)
      : 0;
  const bluePct =
    summaryStats.blueTotal > 0
      ? Math.round((summaryStats.blueCompleted / summaryStats.blueTotal) * 100)
      : 0;
  const sidePct =
    summaryStats.sideTotal > 0
      ? Math.round((summaryStats.sideCompleted / summaryStats.sideTotal) * 100)
      : 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Unified Header & Control Container */}
      <section
        className={`p-5 sm:px-6 sm:py-5 rounded-2xl border shadow-[0_4px_24px_rgba(0,0,0,0.5)] transition-colors ${
          isDarkMode
            ? 'bg-[#0d1018] bg-gradient-to-r from-sky-950/45 via-[#111520] to-[#0d1018] border-sky-500/35'
            : 'bg-gradient-to-r from-slate-50 via-sky-50/40 to-white border-slate-200'
        }`}
      >
        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <div
              className={`text-xs font-semibold tracking-wide ${
                isDarkMode ? 'text-sky-400' : 'text-sky-700'
              }`}
            >
              Expansion Quest Chronicle · Story &amp; Unlock Progression
            </div>
            <h1
              className={`font-display text-xl font-bold tracking-[0.02em] ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              Quest Progression
            </h1>
            <p className={`text-xs max-w-2xl mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Main Scenario, Chronicles of a New Era, Blue Quests, Job &amp; Role Quests, Allied Societies, and Side Quests across every expansion.
            </p>
          </div>

          {/* Unboxed Columnar KPI Stat Strip aligned vertically with the Expansion Progress Columns below */}
          <div className="flex items-center justify-between xl:justify-end gap-4 w-full xl:w-auto shrink-0">
            <div
              className={`grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-0 sm:divide-x w-full xl:w-[620px] 2xl:w-[680px] shrink-0 font-mono tabular-nums ${
                isDarkMode ? 'sm:divide-white/10' : 'sm:divide-slate-200'
              }`}
            >
              <div className="sm:pr-3.5 xl:px-3.5 first:pl-0">
                <div className={`text-[11px] font-sans font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                  Total Quests
                </div>
                <div className={`text-sm font-bold mt-0.5 whitespace-nowrap ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  {summaryStats.completed.toLocaleString()} / {summaryStats.total.toLocaleString()}{' '}
                  <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                    ({summaryStats.pct}%)
                  </span>
                </div>
              </div>
              <div className="sm:px-3.5">
                <div className={`text-[11px] font-sans font-semibold ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`}>
                  MSQ Progress
                </div>
                <div className={`text-sm font-bold mt-0.5 whitespace-nowrap ${isDarkMode ? 'text-rose-300' : 'text-rose-700'}`}>
                  {summaryStats.msqCompleted.toLocaleString()} / {summaryStats.msqTotal.toLocaleString()}{' '}
                  <span className={`text-xs font-semibold ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`}>
                    ({msqPct}%)
                  </span>
                </div>
              </div>
              <div className="sm:px-3.5">
                <div className={`text-[11px] font-sans font-semibold ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`}>
                  Blue Quests
                </div>
                <div className={`text-sm font-bold mt-0.5 whitespace-nowrap ${isDarkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>
                  {summaryStats.blueCompleted.toLocaleString()} / {summaryStats.blueTotal.toLocaleString()}{' '}
                  <span className={`text-xs font-semibold ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`}>
                    ({bluePct}%)
                  </span>
                </div>
              </div>
              <div className="sm:px-3.5">
                <div className={`text-[11px] font-sans font-semibold ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                  Side Quests
                </div>
                <div className={`text-sm font-bold mt-0.5 whitespace-nowrap ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                  {summaryStats.sideCompleted.toLocaleString()} / {summaryStats.sideTotal.toLocaleString()}{' '}
                  <span className={`text-xs font-semibold ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                    ({sidePct}%)
                  </span>
                </div>
              </div>
            </div>
            {/* Matches ChevronDown w-4 on expansion rows so MSQ / Blue / Side columns align vertically */}
            <span className="hidden xl:inline-block w-4 shrink-0" aria-hidden="true" />
          </div>
        </div>

        {/* Main Filter Toolbar: Expansion, Quest Type, Zone, Search & Action Toggles */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 mt-4 pt-4 border-t ${
            isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <ThemedSelect
              ariaLabel="Filter by Expansion"
              accentColor="blue"
              value={selectedExpansion}
              onChange={(val) => setSelectedExpansion(val as 'All' | QuestExpansion)}
              options={[
                { value: 'All', label: 'All Expansions' },
                ...QUEST_EXPANSIONS.map((exp) => ({ value: exp, label: exp })),
              ]}
            />

            <ThemedSelect
              ariaLabel="Filter by Quest Type"
              accentColor="blue"
              value={selectedQuestType}
              onChange={(val) => setSelectedQuestType(val as QuestTypeFilter)}
              options={QUEST_TYPE_OPTIONS.map((opt) => ({
                value: opt.id,
                label: opt.label,
              }))}
            />

            <ThemedSelect
              ariaLabel="Filter by Quest Tier"
              accentColor="blue"
              value={selectedQuestTier}
              onChange={(val) => setSelectedQuestTier(val as QuestTierFilter)}
              options={[
                { value: 'all', label: 'All Quest Tiers' },
                { value: 'msq', label: 'MSQ Only' },
                { value: 'blue', label: 'Blue Quests Only' },
                { value: 'side', label: 'Side Quests Only' },
              ]}
            />

            <ThemedSelect
              ariaLabel="Filter by Zone"
              accentColor="blue"
              value={selectedZone}
              onChange={setSelectedZone}
              className="max-w-[230px]"
              options={[
                {
                  value: 'All',
                  label: 'All Zones',
                  subLabel: String(availableZones.length),
                },
                ...availableZones.map((z) => ({
                  value: z.zone,
                  label: z.zone,
                  subLabel: String(z.count),
                })),
              ]}
            />

            <button
              type="button"
              onClick={() => setHideCompleted((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hideCompleted
                  ? isDarkMode
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                    : 'bg-emerald-100 text-emerald-900 border-emerald-400'
                  : isDarkMode
                  ? 'bg-[#070A12] text-slate-300 hover:text-white border-slate-800 hover:border-slate-700'
                  : 'bg-white text-slate-700 hover:text-slate-900 border-slate-300'
              }`}
            >
              {hideCompleted ? 'Hiding Completed' : 'Hide Completed'}
            </button>

            {summaryStats.turnInReadyCount > 0 && (
              <button
                type="button"
                onClick={() => setOnlyTurnInReady((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  onlyTurnInReady
                    ? isDarkMode
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/55'
                      : 'bg-amber-100 text-amber-900 border-amber-400'
                    : isDarkMode
                    ? 'bg-[#070A12] text-amber-300/90 hover:text-amber-200 border-slate-800 hover:border-amber-500/45'
                    : 'bg-white text-amber-800 border-slate-300'
                }`}
              >
                <PackageCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  Turn-In Items Ready ({summaryStats.turnInReadyCount})
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full xl:w-auto flex-1 justify-end">
            <div className="relative w-full sm:w-72 flex-1 min-w-[200px] max-w-full xl:max-w-sm">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search quest name, NPC, zone, or reward..."
                className={`w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border outline-none transition-colors ${
                  isDarkMode
                    ? 'bg-[#070A12] border-slate-800 text-slate-100 placeholder-slate-500 focus:border-sky-400/70'
                    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-sky-500'
                }`}
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear quest search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {expansionGroups.length > 0 && (
              <button
                type="button"
                onClick={handleToggleExpandAll}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#070A12] text-slate-300 hover:text-sky-200 border-slate-800 hover:border-sky-500/50'
                    : 'bg-white text-slate-700 hover:text-sky-700 border-slate-300 hover:border-sky-400'
                }`}
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-sky-400" />
                <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Results Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <div className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
          Showing{' '}
          <strong className={`font-mono tabular-nums ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
            {filteredQuests.length.toLocaleString()}
          </strong>{' '}
          quests across{' '}
          <strong className={`font-mono tabular-nums ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
            {expansionGroups.length}
          </strong>{' '}
          {expansionGroups.length === 1 ? 'expansion' : 'expansions'}
        </div>
      </div>

      {/* Collapsible Expansion -> Zone Accordions */}
      {expansionGroups.length > 0 ? (
        <div className="space-y-4">
          {expansionGroups.map((group) => {
            const expanded = isExpansionOpen(group.expansion);
            const msqPct =
              group.msqTotal > 0 ? Math.round((group.msqCompleted / group.msqTotal) * 100) : 0;
            const bluePct =
              group.blueTotal > 0 ? Math.round((group.blueCompleted / group.blueTotal) * 100) : 0;
            const sidePct =
              group.sideTotal > 0 ? Math.round((group.sideCompleted / group.sideTotal) * 100) : 0;

            return (
              <section
                key={group.expansion}
                id={`quest-expansion-${group.expansion.toLowerCase().replace(/\s+/g, '-')}`}
                className={`rounded-2xl border overflow-hidden transition-colors ${
                  isDarkMode
                    ? 'bg-[#0B101B]/95 border-slate-800/90'
                    : 'bg-white border-slate-200'
                }`}
              >
                {/* Expansion Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleExpansionOpen(group.expansion)}
                  aria-expanded={expanded}
                  className={`w-full px-5 sm:px-6 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 text-left transition-colors cursor-pointer ${
                    isDarkMode
                      ? 'hover:bg-slate-900/60'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${EXPANSION_ACCENT_BAR[group.expansion]}`}
                    />
                    <div className="min-w-0 space-y-0.5">
                      <h2
                        className={`font-display text-lg font-bold tracking-wider uppercase leading-tight ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {group.expansion}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {group.zones.length} {group.zones.length === 1 ? 'zone' : 'zones'} ·{' '}
                          <span className="font-mono tabular-nums">
                            {group.completedCount.toLocaleString()}/{group.totalCount.toLocaleString()}
                          </span>
                        </span>
                        {group.turnInReadyCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                            <PackageCheck className="w-3.5 h-3.5 text-amber-400" />
                            <span className="font-mono tabular-nums">{group.turnInReadyCount}</span>{' '}
                            Turn-In Ready
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Three Color-Coordinated Progress Bars (MSQ, Blue Quests, Side Quests) aligned under header columns */}
                  <div className="flex items-center justify-between xl:justify-end gap-4 w-full xl:w-auto shrink-0">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-0 w-full sm:w-[480px] xl:w-[465px] 2xl:w-[510px] shrink-0 font-mono tabular-nums">
                      {/* MSQ Progress Bar */}
                      <div className="space-y-1 min-w-0 sm:px-3.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className={isDarkMode ? 'text-rose-400' : 'text-rose-600'}>
                            MSQ
                          </span>
                          <span className={isDarkMode ? 'text-rose-400' : 'text-rose-600'}>
                            {group.msqCompleted} / {group.msqTotal}
                          </span>
                        </div>
                        <div
                          className={`w-full h-2 rounded-full overflow-hidden ${
                            isDarkMode ? 'bg-slate-900' : 'bg-slate-200'
                          }`}
                        >
                          <div
                            className="h-full bg-rose-400 transition-all duration-200"
                            style={{ width: `${msqPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Blue Quests Progress Bar */}
                      <div className="space-y-1 min-w-0 sm:px-3.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className={isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}>
                            Blue Quests
                          </span>
                          <span className={isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}>
                            {group.blueCompleted} / {group.blueTotal}
                          </span>
                        </div>
                        <div
                          className={`w-full h-2 rounded-full overflow-hidden ${
                            isDarkMode ? 'bg-slate-900' : 'bg-slate-200'
                          }`}
                        >
                          <div
                            className="h-full bg-cyan-400 transition-all duration-200"
                            style={{ width: `${bluePct}%` }}
                          />
                        </div>
                      </div>

                      {/* Side Quests Progress Bar */}
                      <div className="space-y-1 min-w-0 sm:px-3.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className={isDarkMode ? 'text-amber-400' : 'text-amber-600'}>
                            Side Quests
                          </span>
                          <span className={isDarkMode ? 'text-amber-400' : 'text-amber-600'}>
                            {group.sideCompleted} / {group.sideTotal}
                          </span>
                        </div>
                        <div
                          className={`w-full h-2 rounded-full overflow-hidden ${
                            isDarkMode ? 'bg-slate-900' : 'bg-slate-200'
                          }`}
                        >
                          <div
                            className="h-full bg-amber-400 transition-all duration-200"
                            style={{ width: `${sidePct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        expanded ? 'rotate-180 text-sky-300' : ''
                      }`}
                    />
                  </div>
                </button>

                {/* Zone Sub-Accordions */}
                {expanded && (
                  <div
                    className={`border-t divide-y ${
                      isDarkMode
                        ? 'border-slate-800/80 divide-slate-800/70'
                        : 'border-slate-200 divide-slate-200'
                    }`}
                  >
                    {group.zones.map((zoneGroup) => {
                      const zoneKey = `${group.expansion}::${zoneGroup.zone}`;
                      const zoneExpanded = isZoneOpen(group.expansion, zoneGroup.zone);
                      const renderLimit = zoneRenderLimits[zoneKey] || ZONE_BATCH_SIZE;
                      const visibleZoneQuests = zoneGroup.quests.slice(0, renderLimit);
                      const remainingInZone = zoneGroup.quests.length - visibleZoneQuests.length;
                      const zPct =
                        zoneGroup.totalCount > 0
                          ? Math.round((zoneGroup.completedCount / zoneGroup.totalCount) * 100)
                          : 0;

                      return (
                        <div key={zoneKey}>
                          {/* Zone Header */}
                          <button
                            type="button"
                            onClick={() => toggleZoneOpen(group.expansion, zoneGroup.zone)}
                            aria-expanded={zoneExpanded}
                            className={`w-full px-5 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#080C15]/80 hover:bg-slate-900/50'
                                : 'bg-slate-50/70 hover:bg-slate-100/80'
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                              <span
                                className={`text-xs font-semibold ${
                                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                                }`}
                              >
                                {zoneGroup.zone}
                              </span>
                              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                                {zoneGroup.minLevel !== zoneGroup.maxLevel
                                  ? `Lv. ${zoneGroup.minLevel}–${zoneGroup.maxLevel}`
                                  : `Lv. ${zoneGroup.minLevel}`}
                              </span>
                              {zoneGroup.turnInReadyCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                                  <PackageCheck className="w-3 h-3 text-amber-400" />
                                  <span className="font-mono tabular-nums">
                                    {zoneGroup.turnInReadyCount}
                                  </span>{' '}
                                  turn-in ready
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span
                                className={`text-xs font-mono tabular-nums ${
                                  zPct === 100
                                    ? 'text-emerald-400 font-semibold'
                                    : isDarkMode
                                    ? 'text-slate-300'
                                    : 'text-slate-700'
                                }`}
                              >
                                {zoneGroup.completedCount}/{zoneGroup.totalCount}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                                  zoneExpanded ? 'rotate-180 text-sky-300' : ''
                                }`}
                              />
                            </div>
                          </button>

                          {/* Quest Rows inside Expanded Zone */}
                          {zoneExpanded && (
                            <div
                              className={`p-3 sm:px-5 sm:py-3.5 space-y-2 ${
                                isDarkMode ? 'bg-[#060910]' : 'bg-white'
                              }`}
                            >
                              {visibleZoneQuests.map((quest) => {
                                const isCompleted = completedQuestSet.has(quest.id);
                                const turnInMatches: DetectedQuestTurnInMatch[] =
                                  !isCompleted
                                    ? turnInMatchesByQuestId.get(quest.id) || []
                                    : [];
                                const hasTurnInReady = turnInMatches.length > 0;

                                return (
                                  <div
                                    key={quest.id}
                                    role="button"
                                    tabIndex={0}
                                    onMouseEnter={() => {
                                      if (getCachedQuestDetails(quest.id)) return;
                                      if (questPrewarmTimerRef.current !== null) {
                                        window.clearTimeout(questPrewarmTimerRef.current);
                                      }
                                      questPrewarmTimerRef.current = window.setTimeout(() => {
                                        fetchQuestDetails(quest).catch(() => {});
                                      }, 80);
                                    }}
                                    onMouseLeave={() => {
                                      if (questPrewarmTimerRef.current !== null) {
                                        window.clearTimeout(questPrewarmTimerRef.current);
                                        questPrewarmTimerRef.current = null;
                                      }
                                    }}
                                    onClick={() => {
                                      setHoveredRewardItem(null);
                                      onSelectQuest(quest);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        setHoveredRewardItem(null);
                                        onSelectQuest(quest);
                                      }
                                    }}
                                    className={`px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                                      hasTurnInReady
                                        ? isDarkMode
                                          ? 'bg-amber-500/[0.06] border-amber-500/45 hover:bg-amber-500/[0.11] hover:border-amber-400/70'
                                          : 'bg-amber-50/70 border-amber-300 hover:bg-amber-100/70 hover:border-amber-400'
                                        : isCompleted
                                        ? isDarkMode
                                          ? 'bg-emerald-950/10 border-emerald-500/20 hover:bg-emerald-950/25 hover:border-emerald-500/40'
                                          : 'bg-emerald-50/40 border-emerald-200 hover:bg-emerald-50/80 hover:border-emerald-300'
                                        : isDarkMode
                                        ? 'bg-[#0A0F1A] border-slate-800/80 hover:bg-slate-900/75 hover:border-sky-500/40'
                                        : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/90 hover:border-sky-400/70'
                                    }`}
                                  >
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                        {/* Independent completion toggle */}
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onToggleQuestCompleted?.(quest.id);
                                          }}
                                          aria-label={
                                            isCompleted
                                              ? `Mark ${quest.name} incomplete`
                                              : `Mark ${quest.name} completed`
                                          }
                                          title={isCompleted ? 'Completed' : 'Incomplete'}
                                          className="mt-0.5 shrink-0 rounded-full p-0.5 -m-0.5 transition-transform hover:scale-110 cursor-pointer"
                                        >
                                          {isCompleted ? (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                          ) : (
                                            <Circle className="w-4 h-4 text-slate-500 hover:text-slate-300" />
                                          )}
                                        </button>

                                        <div className="min-w-0 flex-1 space-y-1.5">
                                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                            <span
                                              className={`text-xs font-bold ${
                                                isDarkMode ? 'text-white' : 'text-slate-900'
                                              }`}
                                            >
                                              {quest.name}
                                            </span>
                                            <span className="text-[11px] font-mono tabular-nums text-slate-400">
                                              Lv. {quest.level}
                                            </span>
                                            {quest.isFeatureUnlock && (
                                              <span className="text-[11px] font-semibold text-sky-400">
                                                Blue Quest
                                              </span>
                                            )}
                                            {hasTurnInReady && (
                                              <span className="text-[11px] font-semibold text-amber-300">
                                                · Turn-In Item in Storage
                                              </span>
                                            )}
                                          </div>

                                          {/* Unboxed clean metadata line */}
                                          {(() => {
                                            const isMsq = quest.category === 'msq';
                                            const isBlue = !isMsq && quest.isFeatureUnlock;
                                            const tierLabel =
                                              isBlue && quest.category === 'zone_side'
                                                ? 'Blue Quests'
                                                : QUEST_CATEGORY_LABELS[quest.category];
                                            const tierColorClass = isMsq
                                              ? isDarkMode
                                                ? 'text-rose-400 font-medium'
                                                : 'text-rose-600 font-medium'
                                              : isBlue
                                              ? isDarkMode
                                                ? 'text-sky-400 font-medium'
                                                : 'text-sky-600 font-medium'
                                              : isDarkMode
                                              ? 'text-amber-400 font-medium'
                                              : 'text-amber-600 font-medium';
                                            const npcName = quest.npc?.trim() || '';
                                            const startZone = quest.startZone || quest.zone;
                                            const coordsLabel =
                                              typeof quest.x === 'number' && typeof quest.y === 'number'
                                                ? `(X: ${quest.x.toFixed(1)}, Y: ${quest.y.toFixed(1)})`
                                                : '';

                                            return (
                                              <div
                                                className={`text-[11px] flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                                                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                                                }`}
                                              >
                                                <span className={tierColorClass}>{tierLabel}</span>
                                                {quest.genre && (
                                                  <>
                                                    <span aria-hidden="true">·</span>
                                                    <span>{quest.genre}</span>
                                                  </>
                                                )}
                                                {npcName ? (
                                                  <>
                                                    <span aria-hidden="true">·</span>
                                                    <span className="inline-flex items-center gap-1">
                                                      <User className="w-3 h-3 opacity-70 shrink-0" />
                                                      <span>{npcName}</span>
                                                      {startZone && (
                                                        <>
                                                          <span aria-hidden="true">·</span>
                                                          <span>{startZone}</span>
                                                        </>
                                                      )}
                                                      {coordsLabel && (
                                                        <span className="font-mono tabular-nums opacity-90">
                                                          {coordsLabel}
                                                        </span>
                                                      )}
                                                    </span>
                                                  </>
                                                ) : (
                                                  (startZone || coordsLabel) && (
                                                    <>
                                                      <span aria-hidden="true">·</span>
                                                      <span className="inline-flex items-center gap-1">
                                                        <MapPin className="w-3 h-3 opacity-70 shrink-0" />
                                                        {startZone && <span>{startZone}</span>}
                                                        {coordsLabel && (
                                                          <span className="font-mono tabular-nums opacity-90">
                                                            {coordsLabel}
                                                          </span>
                                                        )}
                                                      </span>
                                                    </>
                                                  )
                                                )}
                                              </div>
                                            );
                                          })()}

                                          {/* Inline Interactive Reward Badges (All Rewards) */}
                                          {quest.rewards && quest.rewards.length > 0 && (
                                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                              {quest.rewards.map((rewardName, idx) => {
                                                const meta = QUEST_REWARD_ICONS[rewardName];
                                                const resolveReward = () =>
                                                  resolveQuestRewardItemAndSlot(
                                                    {
                                                      name: rewardName,
                                                      itemId: meta?.itemId,
                                                      icon: meta?.icon,
                                                      questName: quest.name,
                                                      zone: quest.zone,
                                                    },
                                                    inventory
                                                  );

                                                return (
                                                  <button
                                                    key={`${quest.id}-rw-${idx}-${rewardName}`}
                                                    type="button"
                                                    onMouseEnter={(e) => {
                                                      const resolved = resolveReward();
                                                      setHoveredRewardItem({
                                                        slot: resolved.tooltipSlot,
                                                        rect: e.currentTarget.getBoundingClientRect(),
                                                      });
                                                    }}
                                                    onMouseLeave={() => setHoveredRewardItem(null)}
                                                    onFocus={(e) => {
                                                      const resolved = resolveReward();
                                                      setHoveredRewardItem({
                                                        slot: resolved.tooltipSlot,
                                                        rect: e.currentTarget.getBoundingClientRect(),
                                                      });
                                                    }}
                                                    onBlur={() => setHoveredRewardItem(null)}
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      setHoveredRewardItem(null);
                                                      const resolved = resolveReward();
                                                      onSelectItem(
                                                        resolved.item,
                                                        resolved.matchedInventorySlot
                                                      );
                                                    }}
                                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                                                      isDarkMode
                                                        ? 'bg-[#070B14] border-slate-800 text-slate-200 hover:border-sky-400/60 hover:text-white'
                                                        : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400 hover:text-slate-950'
                                                    }`}
                                                  >
                                                    <FFXIVItemIcon
                                                      icon={meta?.icon}
                                                      itemId={meta?.itemId}
                                                      name={rewardName}
                                                      sizeClassName="w-4 h-4"
                                                      roundedClassName="rounded"
                                                      borderClassName={
                                                        isDarkMode
                                                          ? 'border-slate-700/80'
                                                          : 'border-slate-300'
                                                      }
                                                      showHQBadge={false}
                                                    />
                                                    <span className="truncate max-w-[200px]">
                                                      {rewardName}
                                                    </span>
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          )}

                                          {/* Missing turn-in summary when incomplete and not yet in bags */}
                                          {!isCompleted &&
                                            !hasTurnInReady &&
                                            quest.reqItems &&
                                            quest.reqItems.length > 0 && (
                                              <div className="text-[11px] text-slate-400">
                                                Requires:{' '}
                                                {quest.reqItems
                                                  .map((ri) =>
                                                    ri.quantity > 1
                                                      ? `${ri.quantity}x ${ri.name}`
                                                      : ri.name
                                                  )
                                                  .join(', ')}
                                              </div>
                                            )}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                                        <span
                                          className={`text-[11px] font-medium whitespace-nowrap ${
                                            isCompleted
                                              ? 'text-emerald-400'
                                              : isDarkMode
                                              ? 'text-slate-500'
                                              : 'text-slate-500'
                                          }`}
                                        >
                                          {isCompleted ? 'Completed' : 'Incomplete'}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Highlighted Storage Turn-In Matches for Incomplete Quests */}
                                    {hasTurnInReady && (
                                      <div
                                        className={`mt-2 pt-2 border-t flex flex-wrap items-center gap-2 ${
                                          isDarkMode
                                            ? 'border-amber-500/25'
                                            : 'border-amber-200'
                                        }`}
                                      >
                                        <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                                          <PackageCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                          Ready in Storage:
                                        </span>
                                        {turnInMatches.map((m) => (
                                          <button
                                            key={`${quest.id}-${m.reqItem.itemId}`}
                                            type="button"
                                            onMouseEnter={(e) =>
                                              setHoveredRewardItem({
                                                slot: m.sampleSlot,
                                                rect: e.currentTarget.getBoundingClientRect(),
                                              })
                                            }
                                            onMouseLeave={() => setHoveredRewardItem(null)}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setHoveredRewardItem(null);
                                              onSelectItem(m.sampleSlot.item, m.sampleSlot);
                                            }}
                                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                                              isDarkMode
                                                ? 'bg-[#070A12] border-amber-500/35 hover:border-amber-400 text-amber-100'
                                                : 'bg-white border-amber-300 hover:border-amber-500 text-amber-950'
                                            }`}
                                          >
                                            <FFXIVItemIcon
                                              icon={m.sampleSlot.item.icon}
                                              name={m.reqItem.name}
                                              itemId={m.reqItem.itemId}
                                              category={m.sampleSlot.item.category}
                                              sizeClassName="w-4 h-4"
                                            />
                                            <span className="font-semibold">{m.reqItem.name}</span>
                                            <span className="font-mono tabular-nums text-amber-300 font-bold">
                                              {m.ownedQty}
                                              {m.reqItem.quantity > 1
                                                ? `/${m.reqItem.quantity}`
                                                : 'x'}
                                            </span>
                                            {m.locations.slice(0, 2).map((loc, idx) => (
                                              <span
                                                key={idx}
                                                className={`px-1.5 py-0.2 rounded border text-[10px] ${getLocationBadgeStyle(
                                                  loc.location,
                                                  loc.isRetainer,
                                                  isDarkMode
                                                )}`}
                                              >
                                                {loc.label}
                                              </span>
                                            ))}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}

                              {remainingInZone > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setZoneRenderLimits((prev) => ({
                                      ...prev,
                                      [zoneKey]: renderLimit + ZONE_BATCH_SIZE,
                                    }))
                                  }
                                  className={`w-full py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                                    isDarkMode
                                      ? 'bg-[#0A0F1A] border-slate-800 text-sky-300 hover:border-sky-500/50'
                                      : 'bg-slate-50 border-slate-200 text-sky-700 hover:border-sky-400'
                                  }`}
                                >
                                  Show {Math.min(ZONE_BATCH_SIZE, remainingInZone)} more quests in{' '}
                                  {zoneGroup.zone} ({remainingInZone} remaining)
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div
          className={`p-10 rounded-2xl border text-center space-y-2 ${
            isDarkMode ? 'bg-[#0B101B] border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <ScrollText className="w-8 h-8 text-sky-400 mx-auto opacity-75" />
          <div className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            No quests match your current filters
          </div>
          <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            Try clearing your search query or adjusting the expansion, quest type, or zone filters.
          </p>
        </div>
      )}

      {/* Item Hover Tooltip for Quest Rewards & Turn-In Badges */}
      {hoveredRewardItem && (
        <ItemHoverTooltip
          slot={hoveredRewardItem.slot}
          anchorRect={hoveredRewardItem.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};
