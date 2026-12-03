import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Crown,
  Gift,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { FFXIVItem, InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import {
  ACHIEVEMENT_EXPANSIONS,
  AchievementExpansion,
  AchievementUserTrackingState,
  FFXIVAchievement,
  fetchFfxivCollectCharacterAchievements,
  fetchMasterAchievementCatalog,
  loadAchievementUserTrackingState,
  loadCachedAchievementCatalog,
  saveAchievementUserTrackingState,
} from '../services/achievementService';
import {
  BROAD_CATEGORY_PILLARS,
  BroadCategoryPillar,
  FFXIVTitle,
  getTitleCharacterProfileKey,
  loadCachedTitleCatalog,
  loadTitleUserTrackingState,
  resolveBroadCategoryPillar,
} from '../services/titleService';
import { prefetchItemMetadataBatch } from '../services/ffxivApiService';
import { resolveQuestRewardItemAndSlot } from '../services/questDetailService';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { ThemedSelect, ThemedSelectGroupHeaderTone } from './ThemedSelect';

interface AchievementsViewProps {
  inventory: InventorySlot[];
  character?: LodestoneCharacter;
  syncedUnlocks?: SyncedCharacterUnlocks;
  titles?: FFXIVTitle[];
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onJumpToTitle?: (titleName: string) => void;
  onCatalogLoaded?: (count: number) => void;
  onInspectAchievement?: (achievement: FFXIVAchievement) => void;
  starSyncNonce?: number;
  onStarChanged?: () => void;
  isDarkMode?: boolean;
}

type AchievementStatusFilter = 'all' | 'unlocked' | 'locked' | 'starred';
type AchievementSortMode = 'order' | 'points_desc' | 'rarest' | 'alpha';
type AchievementGroupByMode = 'expansion' | 'category';

const EXPANSION_BADGE_CLASS: Record<AchievementExpansion, string> = {
  Dawntrail: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  Endwalker: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  Shadowbringers: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  Stormblood: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  Heavensward: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
  'A Realm Reborn': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  'General & Legacy': 'bg-slate-500/15 text-slate-300 border-slate-600/45',
};

const EXPANSION_ACCENT_DOT: Record<AchievementExpansion, string> = {
  Dawntrail: 'bg-amber-400',
  Endwalker: 'bg-sky-400',
  Shadowbringers: 'bg-purple-400',
  Stormblood: 'bg-rose-400',
  Heavensward: 'bg-indigo-400',
  'A Realm Reborn': 'bg-emerald-400',
  'General & Legacy': 'bg-slate-400',
};

const EXPANSION_PATCH_BADGE: Record<AchievementExpansion, string> = {
  Dawntrail: '7.x',
  Endwalker: '6.x',
  Shadowbringers: '5.x',
  Stormblood: '4.x',
  Heavensward: '3.x',
  'A Realm Reborn': '2.x',
  'General & Legacy': '1.x / Universal',
};

const EXPANSION_DISPLAY_LABEL: Record<AchievementExpansion, string> = {
  Dawntrail: 'Dawntrail',
  Endwalker: 'Endwalker',
  Shadowbringers: 'Shadowbringers',
  Stormblood: 'Stormblood',
  Heavensward: 'Heavensward',
  'A Realm Reborn': 'A Realm Reborn',
  'General & Legacy': 'General & Legacy (Unassigned / Universal)',
};

const BROAD_CATEGORY_BADGE_CLASS: Record<BroadCategoryPillar, string> = {
  'Battle & Raids': 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  PvP: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  'Crafting & Gathering': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  'Quests & Story': 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  Exploration: 'bg-teal-500/15 text-teal-300 border-teal-500/35',
  'Character & General': 'bg-violet-500/15 text-violet-300 border-violet-500/35',
  'Grand Company': 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
  Legacy: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
};

const BROAD_CATEGORY_ACCENT_DOT: Record<BroadCategoryPillar, string> = {
  'Battle & Raids': 'bg-rose-400',
  PvP: 'bg-amber-400',
  'Crafting & Gathering': 'bg-emerald-400',
  'Quests & Story': 'bg-sky-400',
  Exploration: 'bg-teal-400',
  'Character & General': 'bg-violet-400',
  'Grand Company': 'bg-indigo-400',
  Legacy: 'bg-orange-400',
};

const BROAD_CATEGORY_HEADER_TONE: Record<BroadCategoryPillar, ThemedSelectGroupHeaderTone> = {
  'Battle & Raids': 'rose',
  PvP: 'amber',
  'Crafting & Gathering': 'emerald',
  'Quests & Story': 'blue',
  Exploration: 'teal',
  'Character & General': 'violet',
  'Grand Company': 'indigo',
  Legacy: 'orange',
};

const BROAD_CATEGORY_SHORT_BADGE: Record<BroadCategoryPillar, string> = {
  'Battle & Raids': 'COMBAT',
  PvP: 'PVP',
  'Crafting & Gathering': 'DOH / DOL',
  'Quests & Story': 'STORY',
  Exploration: 'WORLD',
  'Character & General': 'GENERAL',
  'Grand Company': 'GC',
  Legacy: '1.x',
};

const PAGE_BATCH_SIZE = 60;

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  inventory,
  character,
  syncedUnlocks,
  titles,
  onSelectItem,
  onJumpToTitle,
  onCatalogLoaded,
  onInspectAchievement,
  starSyncNonce = 0,
  onStarChanged,
  isDarkMode = true,
}) => {
  const profileKey = useMemo(() => getTitleCharacterProfileKey(character), [character]);

  const [achievements, setAchievements] = useState<FFXIVAchievement[]>(
    () => loadCachedAchievementCatalog()?.achievements || []
  );
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(
    () => !(loadCachedAchievementCatalog()?.achievements?.length)
  );
  const [catalogError, setCatalogError] = useState<string>('');

  const [stateProfileKey, setStateProfileKey] = useState<string>(profileKey);
  const [userState, setUserState] = useState<AchievementUserTrackingState>(() =>
    loadAchievementUserTrackingState(profileKey)
  );

  // Sync starred IDs when toggled from the inspection modal
  useEffect(() => {
    if (!starSyncNonce) return;
    const latest = loadAchievementUserTrackingState(profileKey);
    setUserState((prev) => ({
      ...prev,
      starredIds: latest.starredIds,
    }));
  }, [starSyncNonce, profileKey]);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [statusFilter, setStatusFilter] = useState<AchievementStatusFilter>('all');
  const [onlyWithReward, setOnlyWithReward] = useState<boolean>(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [expansionFilter, setExpansionFilter] = useState<'All' | AchievementExpansion>('All');
  const [sortMode, setSortMode] = useState<AchievementSortMode>('order');
  const [groupBy, setGroupBy] = useState<AchievementGroupByMode>('expansion');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [searchGroupOverrides, setSearchGroupOverrides] = useState<Record<string, boolean>>({});
  const [sectionLimits, setSectionLimits] = useState<Record<string, number>>({});

  const [hoveredReward, setHoveredReward] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);
  const [iconMetaTick, setIconMetaTick] = useState<number>(0);

  // Clear tooltip on scroll/resize
  useEffect(() => {
    if (!hoveredReward) return;
    const clear = () => setHoveredReward(null);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [hoveredReward]);

  // Reset per-section pagination when filters change
  useEffect(() => {
    setSectionLimits({});
  }, [
    deferredSearch,
    statusFilter,
    onlyWithReward,
    categoryFilter,
    expansionFilter,
    sortMode,
    groupBy,
  ]);

  // Clear search-only accordion overrides when search clears
  useEffect(() => {
    if (!deferredSearch.trim()) {
      setSearchGroupOverrides({});
    }
  }, [deferredSearch]);

  // Sync per-profile state when switching characters
  useEffect(() => {
    if (stateProfileKey !== profileKey) {
      setStateProfileKey(profileKey);
      setUserState(loadAchievementUserTrackingState(profileKey));
    }
  }, [profileKey, stateProfileKey]);

  // Load master achievement catalog
  useEffect(() => {
    let cancelled = false;
    setCatalogError('');
    fetchMasterAchievementCatalog()
      .then((res) => {
        if (!cancelled) {
          setAchievements(res.achievements);
          onCatalogLoaded?.(res.achievements.length);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setCatalogError(err?.message || 'Unable to load FFXIV Collect achievement catalog.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingCatalog(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [onCatalogLoaded]);

  // Notify parent immediately if already cached
  useEffect(() => {
    if (achievements.length > 0) {
      onCatalogLoaded?.(achievements.length);
    }
  }, [achievements.length, onCatalogLoaded]);

  // Background FFXIV Collect character achievement sync when Lodestone ID is linked
  useEffect(() => {
    const lodestoneId = (character?.id || '').trim();
    if (!lodestoneId) return;

    if (
      userState.ffxivCollectLastSync &&
      Date.now() - userState.ffxivCollectLastSync < 15 * 60 * 1000
    ) {
      return;
    }

    let cancelled = false;
    fetchFfxivCollectCharacterAchievements(lodestoneId).then((result) => {
      if (cancelled) return;
      setUserState((prev) => {
        const next: AchievementUserTrackingState = {
          ...prev,
          ffxivCollectUnlockedIds:
            result.status === 'ok'
              ? result.unlockedAchievementIds
              : prev.ffxivCollectUnlockedIds,
          ffxivCollectLastSync: Date.now(),
          ffxivCollectStatus: result.status,
        };
        saveAchievementUserTrackingState(profileKey, next);
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [character?.id, profileKey, userState.ffxivCollectLastSync]);

  // Derive unlocked achievement IDs from Dalamud Relay, FFXIV Collect, and unlocked Title->Achievement links
  const unlockedAchievementSet = useMemo(() => {
    const set = new Set<number>();

    if (Array.isArray(syncedUnlocks?.unlockedAchievementIds)) {
      for (const id of syncedUnlocks.unlockedAchievementIds) {
        if (id > 0) set.add(id);
      }
    }
    for (const id of userState.ffxivCollectUnlockedIds || []) {
      if (id > 0) set.add(id);
    }

    // Cross-derive from unlocked titles (e.g. from Dalamud Relay) whose Title entry carries achievementId
    const titleUserState = loadTitleUserTrackingState(profileKey);
    const unlockedTitleSet = new Set<number>([
      ...(syncedUnlocks?.unlockedTitleIds || []),
      ...(titleUserState.ffxivCollectUnlockedIds || []),
    ]);
    if (syncedUnlocks?.activeTitleId && syncedUnlocks.activeTitleId > 0) {
      unlockedTitleSet.add(syncedUnlocks.activeTitleId);
    }
    if (character?.activeTitleId && character.activeTitleId > 0) {
      unlockedTitleSet.add(character.activeTitleId);
    }

    if (unlockedTitleSet.size > 0) {
      const titleCatalog = titles && titles.length > 0 ? titles : loadCachedTitleCatalog()?.titles || [];
      for (const t of titleCatalog) {
        if (unlockedTitleSet.has(t.id) && t.achievementId && t.achievementId > 0) {
          set.add(t.achievementId);
        }
      }
      // Also match achievement rewardTitleId directly even if title catalog isn't loaded yet
      for (const ach of achievements) {
        if (ach.rewardTitleId && unlockedTitleSet.has(ach.rewardTitleId)) {
          set.add(ach.id);
        }
      }
    }

    return set;
  }, [
    syncedUnlocks?.unlockedAchievementIds,
    syncedUnlocks?.unlockedTitleIds,
    syncedUnlocks?.activeTitleId,
    character?.activeTitleId,
    userState.ffxivCollectUnlockedIds,
    profileKey,
    titles,
    achievements,
  ]);

  const starredSet = useMemo(
    () => new Set<number>(userState.starredIds || []),
    [userState.starredIds]
  );

  const toggleStarAchievement = useCallback(
    (achId: number) => {
      setUserState((prev) => {
        const nextStars = new Set(prev.starredIds);
        if (nextStars.has(achId)) {
          nextStars.delete(achId);
        } else {
          nextStars.add(achId);
        }
        const next: AchievementUserTrackingState = {
          ...prev,
          starredIds: Array.from(nextStars),
        };
        saveAchievementUserTrackingState(profileKey, next);
        return next;
      });
      onStarChanged?.();
    },
    [profileKey, onStarChanged]
  );

  // Summary KPIs & structured pillar/sub-category breakdown
  const stats = useMemo(() => {
    let unlockedCount = 0;
    let earnedPoints = 0;
    let totalPoints = 0;
    let starredCount = 0;
    let rewardCount = 0;

    const pillarCounts: Record<
      BroadCategoryPillar,
      {
        total: number;
        unlocked: number;
        subMap: Record<string, { total: number; unlocked: number }>;
      }
    > = {
      'Battle & Raids': { total: 0, unlocked: 0, subMap: {} },
      PvP: { total: 0, unlocked: 0, subMap: {} },
      'Crafting & Gathering': { total: 0, unlocked: 0, subMap: {} },
      'Quests & Story': { total: 0, unlocked: 0, subMap: {} },
      Exploration: { total: 0, unlocked: 0, subMap: {} },
      'Character & General': { total: 0, unlocked: 0, subMap: {} },
      'Grand Company': { total: 0, unlocked: 0, subMap: {} },
      Legacy: { total: 0, unlocked: 0, subMap: {} },
    };

    for (const ach of achievements) {
      const unlocked = unlockedAchievementSet.has(ach.id);
      totalPoints += ach.points;
      if (unlocked) {
        unlockedCount += 1;
        earnedPoints += ach.points;
      }
      if (starredSet.has(ach.id)) starredCount += 1;
      if (ach.rewardType !== 'none') rewardCount += 1;

      const pillar = resolveBroadCategoryPillar(ach.typeName);
      const subName = (ach.categoryName || ach.typeName || 'General').trim() || 'General';
      const bucket = pillarCounts[pillar];
      bucket.total += 1;
      if (unlocked) bucket.unlocked += 1;

      if (!bucket.subMap[subName]) {
        bucket.subMap[subName] = { total: 0, unlocked: 0 };
      }
      bucket.subMap[subName].total += 1;
      if (unlocked) bucket.subMap[subName].unlocked += 1;
    }

    const pillarBreakdown: Record<
      BroadCategoryPillar,
      {
        total: number;
        unlocked: number;
        subCategories: Array<{ subName: string; total: number; unlocked: number }>;
      }
    > = {} as any;

    for (const pillar of BROAD_CATEGORY_PILLARS) {
      const entry = pillarCounts[pillar];
      const subCategories = Object.entries(entry.subMap)
        .map(([subName, counts]) => ({ subName, ...counts }))
        .sort((a, b) => {
          if (a.subName === 'General' && b.subName !== 'General') return 1;
          if (b.subName === 'General' && a.subName !== 'General') return -1;
          return a.subName.localeCompare(b.subName);
        });
      pillarBreakdown[pillar] = {
        total: entry.total,
        unlocked: entry.unlocked,
        subCategories,
      };
    }

    const totalCount = achievements.length;
    const lockedCount = Math.max(0, totalCount - unlockedCount);
    const completionPct =
      totalCount > 0 ? Math.round((unlockedCount / totalCount) * 1000) / 10 : 0;

    return {
      totalCount,
      unlockedCount,
      lockedCount,
      earnedPoints,
      totalPoints,
      starredCount,
      rewardCount,
      completionPct,
      pillarBreakdown,
    };
  }, [achievements, unlockedAchievementSet, starredSet]);

  const filteredAchievements = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();

    const list = achievements.filter((ach) => {
      const isUnlocked = unlockedAchievementSet.has(ach.id);
      const isStarred = starredSet.has(ach.id);

      if (statusFilter === 'unlocked' && !isUnlocked) return false;
      if (statusFilter === 'locked' && isUnlocked) return false;
      if (statusFilter === 'starred' && !isStarred) return false;
      if (onlyWithReward && ach.rewardType === 'none') return false;
      if (expansionFilter !== 'All' && ach.expansion !== expansionFilter) return false;

      if (categoryFilter !== 'All') {
        const achPillar = resolveBroadCategoryPillar(ach.typeName);
        const achSub = (ach.categoryName || ach.typeName || 'General').trim() || 'General';
        if (categoryFilter.startsWith('pillar:')) {
          const targetPillar = categoryFilter.slice(7);
          if (achPillar !== targetPillar) return false;
        } else if (categoryFilter.startsWith('sub:')) {
          const rest = categoryFilter.slice(4);
          const sepIdx = rest.indexOf('::');
          const targetPillar = rest.slice(0, sepIdx);
          const targetSub = rest.slice(sepIdx + 2);
          if (achPillar !== targetPillar || achSub !== targetSub) return false;
        }
      }

      if (q) {
        const hay =
          `${ach.name} ${ach.description} ${ach.typeName} ${ach.categoryName} ${ach.rewardItemName || ''} ${ach.rewardTitleName || ''} ${ach.rewardTitleFemaleName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (sortMode === 'points_desc') {
      return [...list].sort((a, b) => b.points - a.points || a.order - b.order);
    }
    if (sortMode === 'rarest') {
      return [...list].sort((a, b) => {
        const ra = a.rarityPercent ?? 999;
        const rb = b.rarityPercent ?? 999;
        return ra - rb || a.order - b.order;
      });
    }
    if (sortMode === 'alpha') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [
    achievements,
    deferredSearch,
    statusFilter,
    onlyWithReward,
    categoryFilter,
    expansionFilter,
    sortMode,
    unlockedAchievementSet,
    starredSet,
  ]);

  const expansionTotals = useMemo(() => {
    const totals = new Map<AchievementExpansion, { total: number; unlocked: number }>();
    for (const exp of ACHIEVEMENT_EXPANSIONS) {
      totals.set(exp, { total: 0, unlocked: 0 });
    }
    for (const ach of achievements) {
      const bucket = totals.get(ach.expansion);
      if (!bucket) continue;
      bucket.total += 1;
      if (unlockedAchievementSet.has(ach.id)) {
        bucket.unlocked += 1;
      }
    }
    return totals;
  }, [achievements, unlockedAchievementSet]);

  const accordionGroups = useMemo(() => {
    if (groupBy === 'category') {
      const grouped = new Map<BroadCategoryPillar, FFXIVAchievement[]>();
      for (const pillar of BROAD_CATEGORY_PILLARS) {
        grouped.set(pillar, []);
      }
      for (const ach of filteredAchievements) {
        const pillar = resolveBroadCategoryPillar(ach.typeName);
        const list = grouped.get(pillar);
        if (list) list.push(ach);
      }

      return BROAD_CATEGORY_PILLARS.map((pillar) => {
        const items = grouped.get(pillar) || [];
        const pStats = stats.pillarBreakdown[pillar] || { total: items.length, unlocked: 0 };
        const pct =
          pStats.total > 0 ? Math.round((pStats.unlocked / pStats.total) * 1000) / 10 : 0;
        return {
          accordionKey: `cat:${pillar}`,
          slug: pillar.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          label: pillar,
          badgeText: BROAD_CATEGORY_SHORT_BADGE[pillar],
          badgeClass: BROAD_CATEGORY_BADGE_CLASS[pillar],
          dotClass: BROAD_CATEGORY_ACCENT_DOT[pillar],
          items,
          totalCount: pStats.total,
          unlockedCount: pStats.unlocked,
          pct,
        };
      }).filter((group) => group.items.length > 0);
    }

    const grouped = new Map<AchievementExpansion, FFXIVAchievement[]>();
    for (const exp of ACHIEVEMENT_EXPANSIONS) {
      grouped.set(exp, []);
    }
    for (const ach of filteredAchievements) {
      const list = grouped.get(ach.expansion);
      if (list) list.push(ach);
    }

    return ACHIEVEMENT_EXPANSIONS.map((exp) => {
      const items = grouped.get(exp) || [];
      const counts = expansionTotals.get(exp) || { total: items.length, unlocked: 0 };
      const pct =
        counts.total > 0 ? Math.round((counts.unlocked / counts.total) * 1000) / 10 : 0;
      return {
        accordionKey: `exp:${exp}`,
        slug: exp.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        label: EXPANSION_DISPLAY_LABEL[exp],
        badgeText: EXPANSION_PATCH_BADGE[exp],
        badgeClass: EXPANSION_BADGE_CLASS[exp],
        dotClass: EXPANSION_ACCENT_DOT[exp],
        items,
        totalCount: counts.total,
        unlockedCount: counts.unlocked,
        pct,
      };
    }).filter((group) => group.items.length > 0);
  }, [groupBy, filteredAchievements, expansionTotals, stats.pillarBreakdown]);

  const isSearchActive = Boolean(deferredSearch.trim());

  const isGroupOpen = useCallback(
    (accordionKey: string): boolean => {
      if (isSearchActive) {
        return searchGroupOverrides[accordionKey] ?? true;
      }
      return expandedGroups[accordionKey] ?? false;
    },
    [isSearchActive, searchGroupOverrides, expandedGroups]
  );

  const toggleGroupOpen = useCallback(
    (accordionKey: string) => {
      const currentlyOpen = isGroupOpen(accordionKey);
      if (isSearchActive) {
        setSearchGroupOverrides((prev) => ({
          ...prev,
          [accordionKey]: !currentlyOpen,
        }));
      } else {
        setExpandedGroups((prev) => ({
          ...prev,
          [accordionKey]: !currentlyOpen,
        }));
      }
    },
    [isGroupOpen, isSearchActive]
  );

  const allExpanded =
    accordionGroups.length > 0 &&
    accordionGroups.every((group) => isGroupOpen(group.accordionKey));

  const handleToggleAllGroups = useCallback(() => {
    const nextOpen = !allExpanded;
    const nextState: Record<string, boolean> = {};
    for (const group of accordionGroups) {
      nextState[group.accordionKey] = nextOpen;
    }
    if (isSearchActive) {
      setSearchGroupOverrides((prev) => ({ ...prev, ...nextState }));
    } else {
      setExpandedGroups((prev) => ({ ...prev, ...nextState }));
    }
  }, [allExpanded, accordionGroups, isSearchActive]);

  const expandedVisibleItemEntries = useMemo(() => {
    const entries: Array<{ name: string }> = [];
    const seen = new Set<string>();
    for (const group of accordionGroups) {
      if (!isGroupOpen(group.accordionKey)) continue;
      const limit = sectionLimits[group.accordionKey] ?? PAGE_BATCH_SIZE;
      for (const ach of group.items.slice(0, limit)) {
        if (ach.rewardType === 'item' && ach.rewardItemName) {
          const key = ach.rewardItemName.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            entries.push({ name: ach.rewardItemName });
          }
        }
      }
    }
    return entries;
  }, [accordionGroups, isGroupOpen, sectionLimits]);

  // Pre-fetch item icons & metadata for visible achievement item rewards inside expanded sections
  useEffect(() => {
    if (expandedVisibleItemEntries.length === 0) return;

    let cancelled = false;
    prefetchItemMetadataBatch(expandedVisibleItemEntries).then(() => {
      if (!cancelled) {
        setIconMetaTick((t) => t + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [expandedVisibleItemEntries]);

  const hasAnyFilter =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'all' ||
    onlyWithReward ||
    categoryFilter !== 'All' ||
    expansionFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setOnlyWithReward(false);
    setCategoryFilter('All');
    setExpansionFilter('All');
  };

  return (
    <div id="achievements-view" className="space-y-5">
      {/* Summary & Filter Panel */}
      <section className="rounded-2xl border border-orange-500/30 bg-[#0d1018] bg-gradient-to-r from-orange-950/50 via-[#111520] to-[#0d1018] p-5 space-y-4">
        {/* Top Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-orange-500/25 bg-[#070A12] px-4 py-3 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[11px] font-medium text-slate-400">
                Achievements Unlocked
              </div>
              <div className="text-base font-mono tabular-nums font-bold text-orange-400">
                {stats.unlockedCount.toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-500">
                  / {stats.totalCount.toLocaleString()}
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-orange-500/20 border border-orange-500/50 font-mono tabular-nums text-[11px] font-bold text-orange-300 shrink-0">
              {stats.completionPct}%
            </span>
          </div>

          <div className="rounded-xl border border-orange-500/25 bg-[#070A12] px-4 py-3 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[11px] font-medium text-slate-400">
                Achievement Points Earned
              </div>
              <div className="text-base font-mono tabular-nums font-bold text-orange-300">
                {stats.earnedPoints.toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-500">
                  / {stats.totalPoints.toLocaleString()} pts
                </span>
              </div>
            </div>
            <Trophy className="w-4 h-4 text-orange-400 shrink-0" />
          </div>

          <div className="rounded-xl border border-orange-500/25 bg-[#070A12] px-4 py-3 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[11px] font-medium text-slate-400">
                Starred Chase
              </div>
              <div className="text-base font-mono tabular-nums font-bold text-orange-300">
                {stats.starredCount.toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-500">
                  · {stats.lockedCount.toLocaleString()} remaining
                </span>
              </div>
            </div>
            <Star className="w-4 h-4 text-orange-400 fill-orange-400/50 shrink-0" />
          </div>
        </div>

        {/* Completion Progress Bar */}
        <div className="h-2 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-600 via-orange-400 to-amber-300 transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, stats.completionPct))}%` }}
          />
        </div>

        {catalogError && achievements.length === 0 && (
          <div className="px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{catalogError}</span>
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="achievement-tracker-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search achievement, requirement, or reward..."
              className="w-full pl-8 pr-8 py-1.5 rounded-xl text-xs bg-[#070A12] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-orange-500/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                aria-label="Clear achievement search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter Pills */}
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#070A12] border border-slate-800/90 gap-0.5">
            {(
              [
                { id: 'all', label: 'All', count: stats.totalCount },
                { id: 'unlocked', label: 'Unlocked', count: stats.unlockedCount },
                { id: 'locked', label: 'Locked', count: stats.lockedCount },
                { id: 'starred', label: 'Starred Chase', count: stats.starredCount },
              ] as Array<{ id: AchievementStatusFilter; label: string; count: number }>
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-orange-500/20 border border-orange-500/50 text-orange-300'
                      : 'text-slate-400 hover:text-orange-200 border border-transparent'
                  }`}
                >
                  {tab.id === 'starred' && (
                    <Star
                      className={`w-3 h-3 ${
                        active ? 'fill-orange-400 text-orange-400' : 'text-orange-400/70'
                      }`}
                    />
                  )}
                  <span>{tab.label}</span>
                  <span className="font-mono tabular-nums text-[10px] opacity-80">
                    {tab.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Has Item/Collectible Reward Toggle */}
          <button
            id="achievement-reward-filter-toggle"
            type="button"
            aria-pressed={onlyWithReward}
            onClick={() => setOnlyWithReward((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              onlyWithReward
                ? 'bg-orange-500/20 border-orange-500/50 text-orange-300 shadow-[0_0_10px_rgba(249,115,22,0.16)]'
                : 'bg-[#070A12] border-slate-800 text-slate-300 hover:border-orange-500/45 hover:text-orange-200'
            }`}
          >
            <Gift className={`w-3.5 h-3.5 ${onlyWithReward ? 'text-orange-400' : 'text-orange-400/70'}`} />
            <span>Has Item/Collectible Reward</span>
            <span className="font-mono tabular-nums text-[10px] opacity-80">
              ({stats.rewardCount.toLocaleString()})
            </span>
          </button>

          {/* Structured Category Dropdown (Colored Pillar Groups) */}
          <ThemedSelect
            ariaLabel="Filter achievements by category"
            accentColor="orange"
            value={categoryFilter}
            onChange={setCategoryFilter}
            className="max-w-[240px]"
            options={[
              {
                value: 'All',
                label: 'All Categories',
                subLabel: stats.totalCount.toLocaleString(),
              },
            ]}
            groups={BROAD_CATEGORY_PILLARS.map((pillar) => {
              const pStats = stats.pillarBreakdown[pillar];
              if (!pStats || pStats.total === 0) return null;
              return {
                label: pillar,
                tone: BROAD_CATEGORY_HEADER_TONE[pillar],
                badgeText: `${pStats.unlocked.toLocaleString()}/${pStats.total.toLocaleString()}`,
                options: [
                  {
                    value: `pillar:${pillar}`,
                    label: `All ${pillar}`,
                    subLabel: `${pStats.unlocked.toLocaleString()}/${pStats.total.toLocaleString()}`,
                  },
                  ...pStats.subCategories.map((sub) => ({
                    value: `sub:${pillar}::${sub.subName}`,
                    label: sub.subName,
                    subLabel: `${sub.unlocked.toLocaleString()}/${sub.total.toLocaleString()}`,
                  })),
                ],
              };
            }).filter((g): g is NonNullable<typeof g> => Boolean(g))}
          />

          {/* Expansion Dropdown */}
          <ThemedSelect
            ariaLabel="Filter achievements by expansion"
            accentColor="orange"
            value={expansionFilter}
            onChange={(val) => setExpansionFilter(val as 'All' | AchievementExpansion)}
            options={[
              { value: 'All', label: 'All Expansions' },
              ...ACHIEVEMENT_EXPANSIONS.map((exp) => ({ value: exp, label: exp })),
            ]}
          />

          {/* Sort Dropdown */}
          <ThemedSelect
            ariaLabel="Sort achievements"
            accentColor="orange"
            value={sortMode}
            onChange={(val) => setSortMode(val as AchievementSortMode)}
            options={[
              { value: 'order', label: 'Sort: Patch Order' },
              { value: 'points_desc', label: 'Sort: Highest Points' },
              { value: 'rarest', label: 'Sort: Rarest First' },
              { value: 'alpha', label: 'Sort: Name (A–Z)' },
            ]}
          />
        </div>
      </section>

      {/* Achievement Results Accordion List */}
      {isLoadingCatalog && achievements.length === 0 ? (
        <div className="rounded-2xl border border-orange-500/25 bg-[#0B101B] py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-orange-400" />
          <p className="text-xs font-medium">Loading FFXIV master achievement catalog...</p>
        </div>
      ) : accordionGroups.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#0B101B] py-14 px-6 text-center space-y-3">
          <Sparkles className="w-7 h-7 text-slate-500 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-300">
              No achievements match your active filters
            </p>
            <p className="text-xs text-slate-500">
              Try clearing your search query or adjusting the category, expansion, or reward filters.
            </p>
          </div>
          {hasAnyFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/50 text-orange-300 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
            <span>
              Showing{' '}
              <strong className="text-slate-200 font-mono tabular-nums">
                {filteredAchievements.length.toLocaleString()}
              </strong>{' '}
              matching {filteredAchievements.length === 1 ? 'achievement' : 'achievements'} across{' '}
              <strong className="text-slate-200 font-mono tabular-nums">
                {accordionGroups.length}
              </strong>{' '}
              {groupBy === 'category'
                ? accordionGroups.length === 1
                  ? 'category'
                  : 'categories'
                : accordionGroups.length === 1
                ? 'expansion'
                : 'expansions'}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Group achievements by"
                className="inline-flex items-center p-0.5 rounded-xl bg-[#070A12] border border-slate-800/90"
              >
                <span className="px-2 text-[11px] font-medium text-slate-400 select-none">
                  Group:
                </span>
                <button
                  id="achievement-tracker-group-expansion"
                  type="button"
                  onClick={() => setGroupBy('expansion')}
                  aria-pressed={groupBy === 'expansion'}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    groupBy === 'expansion'
                      ? 'bg-orange-500/20 border border-orange-500/50 text-orange-300'
                      : 'text-slate-400 hover:text-orange-200 border border-transparent'
                  }`}
                >
                  Expansion
                </button>
                <button
                  id="achievement-tracker-group-category"
                  type="button"
                  onClick={() => setGroupBy('category')}
                  aria-pressed={groupBy === 'category'}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    groupBy === 'category'
                      ? 'bg-orange-500/20 border border-orange-500/50 text-orange-300'
                      : 'text-slate-400 hover:text-orange-200 border border-transparent'
                  }`}
                >
                  Category
                </button>
              </div>

              <button
                id="achievement-tracker-toggle-all-expansions"
                type="button"
                onClick={handleToggleAllGroups}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#0B101B] hover:bg-[#131927] border border-slate-800 hover:border-orange-500/45 text-slate-300 hover:text-orange-200 transition-colors cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-orange-400" />
                <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3" data-meta-tick={iconMetaTick}>
            {accordionGroups.map((group) => {
              const expanded = isGroupOpen(group.accordionKey);
              const limit = sectionLimits[group.accordionKey] ?? PAGE_BATCH_SIZE;
              const visibleItems = expanded ? group.items.slice(0, limit) : [];
              const hasFilteredSubset = group.items.length !== group.totalCount;

              return (
                <section
                  key={group.accordionKey}
                  id={`achievement-group-${group.slug}`}
                  className={`rounded-2xl border overflow-hidden transition-colors bg-[#0B101B] ${
                    expanded ? 'border-orange-500/35' : 'border-slate-800/90'
                  }`}
                >
                  {/* Single-Level Accordion Header Bar */}
                  <button
                    type="button"
                    onClick={() => toggleGroupOpen(group.accordionKey)}
                    aria-expanded={expanded}
                    className="w-full px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 text-left transition-colors cursor-pointer hover:bg-[#101626]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${group.dotClass}`} />
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold font-mono shrink-0 ${group.badgeClass}`}
                      >
                        {group.badgeText}
                      </span>
                      <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <h3 className="text-sm font-bold tracking-wide text-white">
                          {group.label}
                        </h3>
                        {hasFilteredSubset && (
                          <span className="text-[11px] font-medium text-orange-300/90 font-mono tabular-nums">
                            ({group.items.length.toLocaleString()} matching)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right Side: Unlocked Count, Percentage Pill, Inline Progress Bar & Chevron */}
                    <div className="flex items-center justify-between lg:justify-end gap-3.5 w-full lg:w-auto shrink-0">
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1.5 flex-1 sm:flex-initial">
                        <span className="text-xs font-mono tabular-nums font-bold text-slate-200 whitespace-nowrap">
                          {group.unlockedCount.toLocaleString()} / {group.totalCount.toLocaleString()}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-orange-500/20 border border-orange-500/50 font-mono tabular-nums text-[11px] font-bold text-orange-300 whitespace-nowrap">
                          {group.pct}%
                        </span>
                        <div className="w-48 sm:w-64 h-2 rounded-full bg-[#070A12] border border-slate-800 overflow-hidden shrink-0">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-orange-600 via-orange-400 to-amber-300 transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(0, group.pct))}%` }}
                          />
                        </div>
                      </div>

                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                          expanded ? 'rotate-180 text-orange-400' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {/* Expanded Section Grid */}
                  {expanded && (
                    <div className="p-4 border-t border-slate-800/80 bg-[#070A12] space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {visibleItems.map((ach) => {
                          const isUnlocked = unlockedAchievementSet.has(ach.id);
                          const isStarred = starredSet.has(ach.id);
                          const resolvedReward =
                            ach.rewardType === 'item' && ach.rewardItemName
                              ? resolveQuestRewardItemAndSlot(
                                  { name: ach.rewardItemName, questName: ach.name },
                                  inventory
                                )
                              : null;

                          return (
                            <div
                              key={ach.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => onInspectAchievement?.(ach)}
                              onKeyDown={(e) => {
                                if (
                                  e.target === e.currentTarget &&
                                  (e.key === 'Enter' || e.key === ' ')
                                ) {
                                  e.preventDefault();
                                  onInspectAchievement?.(ach);
                                }
                              }}
                              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/70 ${
                                isUnlocked
                                  ? 'bg-[#081915] border-emerald-500/35 hover:border-emerald-400/65'
                                  : isStarred
                                  ? 'bg-[#1a110b] border-orange-500/45 hover:border-orange-400/75'
                                  : 'bg-[#0B101B] border-slate-800/85 hover:border-orange-500/55 hover:bg-[#0f1523]'
                              }`}
                            >
                              {/* Card Top: Icon, Name, Metadata & Star */}
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                  <div className="w-10 h-10 rounded-lg bg-[#070A12] border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                                    {ach.icon ? (
                                      <img
                                        src={ach.icon}
                                        alt={ach.name}
                                        loading="lazy"
                                        referrerPolicy="no-referrer"
                                        className="w-9 h-9 object-contain"
                                      />
                                    ) : (
                                      <Trophy className="w-4 h-4 text-orange-400" />
                                    )}
                                  </div>

                                  <div className="min-w-0 flex-1 space-y-1">
                                    <h4
                                      className={`text-sm font-bold leading-snug break-words ${
                                        isUnlocked ? 'text-emerald-200' : 'text-slate-100'
                                      }`}
                                    >
                                      {ach.name}
                                    </h4>

                                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-slate-400">
                                      <span className="font-medium text-slate-300">
                                        {ach.categoryName !== ach.typeName
                                          ? `${ach.typeName} · ${ach.categoryName}`
                                          : ach.typeName}
                                      </span>
                                      <span aria-hidden="true" className="text-slate-600">
                                        ·
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.2 rounded border text-[10px] font-medium ${
                                          EXPANSION_BADGE_CLASS[ach.expansion]
                                        }`}
                                      >
                                        {ach.expansion} · {ach.patch}
                                      </span>
                                      <span aria-hidden="true" className="text-slate-600">
                                        ·
                                      </span>
                                      <span className="font-mono tabular-nums font-semibold text-orange-400">
                                        {ach.points} pts
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Starred Chase Button */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleStarAchievement(ach.id);
                                  }}
                                  title={
                                    isStarred
                                      ? 'Remove from Chase Achievements'
                                      : 'Star as Chase Achievement'
                                  }
                                  aria-label={
                                    isStarred
                                      ? `Unstar ${ach.name}`
                                      : `Star ${ach.name} as chase achievement`
                                  }
                                  className={`p-1.5 rounded-lg border transition cursor-pointer shrink-0 ${
                                    isStarred
                                      ? 'bg-orange-500/20 border-orange-500/50 text-orange-300'
                                      : 'bg-[#070A12] border-slate-800 text-slate-500 hover:text-orange-400 hover:border-orange-500/40'
                                  }`}
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${isStarred ? 'fill-orange-400' : ''}`}
                                  />
                                </button>
                              </div>

                              {/* Description */}
                              <p className="text-xs text-slate-300/90 leading-relaxed">
                                {ach.description}
                              </p>

                              {/* Reward & Unlock Status Footer */}
                              <div className="pt-2.5 border-t border-slate-800/75 flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  {ach.rewardType === 'title' && ach.rewardTitleName ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onJumpToTitle?.(ach.rewardTitleName!);
                                      }}
                                      title={`Title Reward: ${ach.rewardTitleName} — View in Titles tab`}
                                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-orange-500/40 bg-orange-950/40 hover:bg-orange-500/20 text-[11px] font-semibold text-orange-300 transition-colors cursor-pointer max-w-full"
                                    >
                                      <Crown className="w-3 h-3 text-orange-400 shrink-0" />
                                      <span className="truncate">
                                        Title: {ach.rewardTitleName}
                                      </span>
                                    </button>
                                  ) : ach.rewardType === 'item' &&
                                    ach.rewardItemName &&
                                    resolvedReward ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onSelectItem(
                                          resolvedReward.item,
                                          resolvedReward.matchedInventorySlot
                                        );
                                      }}
                                      onMouseEnter={(e) =>
                                        setHoveredReward({
                                          slot: resolvedReward.tooltipSlot,
                                          rect: e.currentTarget.getBoundingClientRect(),
                                        })
                                      }
                                      onMouseLeave={() => setHoveredReward(null)}
                                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-orange-500/40 bg-orange-500/12 hover:bg-orange-500/22 hover:border-orange-400/60 text-[11px] font-semibold text-orange-200 transition-colors cursor-pointer max-w-full text-left"
                                    >
                                      <FFXIVItemIcon
                                        icon={resolvedReward.item.icon}
                                        name={resolvedReward.item.name}
                                        itemId={resolvedReward.item.id}
                                        category={resolvedReward.item.category}
                                        sizeClassName="w-4 h-4"
                                      />
                                      <span className="truncate">{ach.rewardItemName}</span>
                                      {ach.rewardCollectibleLabel && (
                                        <span className="text-[10px] font-normal text-orange-300/75 shrink-0">
                                          · {ach.rewardCollectibleLabel}
                                        </span>
                                      )}
                                    </button>
                                  ) : (
                                    <span className="text-[11px] font-mono tabular-nums text-slate-500">
                                      {ach.rarityLabel !== '—'
                                        ? `${ach.rarityLabel} earned`
                                        : 'Points reward'}
                                    </span>
                                  )}
                                </div>

                                <div className="shrink-0">
                                  {isUnlocked ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/18 border border-emerald-500/45 text-[10px] font-semibold text-emerald-200 whitespace-nowrap">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                      <span>Unlocked</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#070A12] border border-slate-800 text-[10px] font-medium text-slate-500 whitespace-nowrap">
                                      <Lock className="w-2.5 h-2.5" />
                                      <span>Locked</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Per-Section Incremental Pagination Controls */}
                      {limit < group.items.length && (
                        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSectionLimits((prev) => ({
                                ...prev,
                                [group.accordionKey]:
                                  (prev[group.accordionKey] ?? PAGE_BATCH_SIZE) + PAGE_BATCH_SIZE,
                              }))
                            }
                            className="px-4 py-2 rounded-xl text-xs font-semibold bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/50 text-orange-300 transition cursor-pointer"
                          >
                            Show More (
                            {Math.min(PAGE_BATCH_SIZE, group.items.length - limit)} of{' '}
                            {(group.items.length - limit).toLocaleString()} remaining)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSectionLimits((prev) => ({
                                ...prev,
                                [group.accordionKey]: group.items.length,
                              }))
                            }
                            className="px-4 py-2 rounded-xl text-xs font-medium bg-[#0B101B] hover:bg-slate-800 border border-slate-800 text-slate-300 transition cursor-pointer"
                          >
                            Show All ({group.items.length.toLocaleString()})
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {hoveredReward && (
        <ItemHoverTooltip
          slot={hoveredReward.slot}
          anchorRect={hoveredReward.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};
