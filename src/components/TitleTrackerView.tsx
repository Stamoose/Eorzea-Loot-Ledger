import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Crown,
  Loader2,
  Lock,
  Search,
  Star,
  X,
} from 'lucide-react';
import { LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import {
  BROAD_CATEGORY_PILLARS,
  BroadCategoryPillar,
  FFXIVTitle,
  TITLE_EXPANSIONS,
  TitleCategoryFilter,
  TitleExpansion,
  TitleUserTrackingState,
  acknowledgeNewlyUnlockedTitles,
  fetchFfxivCollectCharacterTitles,
  fetchMasterTitleCatalog,
  getTitleCharacterProfileKey,
  loadCachedTitleCatalog,
  loadTitleUserTrackingState,
  reconcileNewlyUnlockedTitles,
  resolveBroadCategoryPillar,
  resolveVerifiedEquippedTitle,
  saveTitleUserTrackingState,
} from '../services/titleService';
import { ThemedSelect, ThemedSelectGroupHeaderTone } from './ThemedSelect';

interface TitleTrackerViewProps {
  character?: LodestoneCharacter;
  syncedUnlocks?: SyncedCharacterUnlocks;
  externalSearchRequest?: { query: string; nonce: number } | null;
  onCatalogLoaded?: (count: number) => void;
  onUnlockedCountChange?: (unlockedCount: number) => void;
  onInspectTitle?: (title: FFXIVTitle) => void;
  starSyncNonce?: number;
  onStarChanged?: () => void;
  isDarkMode?: boolean;
}

type TitleStatusFilter = 'all' | 'unlocked' | 'locked' | 'starred';
type TitleGenderMode = 'both' | 'masculine' | 'feminine';
type TitleSortMode = 'order' | 'rarest' | 'common' | 'alpha';
type TitleGroupByMode = 'expansion' | 'category';

const EXPANSION_BADGE_CLASS: Record<TitleExpansion, string> = {
  Dawntrail: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  Endwalker: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  Shadowbringers: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  Stormblood: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  Heavensward: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
  'A Realm Reborn': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  'General & Legacy': 'bg-slate-500/15 text-slate-300 border-slate-600/45',
};

const EXPANSION_ACCENT_DOT: Record<TitleExpansion, string> = {
  Dawntrail: 'bg-amber-400',
  Endwalker: 'bg-sky-400',
  Shadowbringers: 'bg-purple-400',
  Stormblood: 'bg-rose-400',
  Heavensward: 'bg-indigo-400',
  'A Realm Reborn': 'bg-emerald-400',
  'General & Legacy': 'bg-slate-400',
};

const EXPANSION_PATCH_BADGE: Record<TitleExpansion, string> = {
  Dawntrail: '7.x',
  Endwalker: '6.x',
  Shadowbringers: '5.x',
  Stormblood: '4.x',
  Heavensward: '3.x',
  'A Realm Reborn': '2.x',
  'General & Legacy': '1.x / Universal',
};

const EXPANSION_DISPLAY_LABEL: Record<TitleExpansion, string> = {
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

const CATEGORY_BADGE_CLASS: Record<Exclude<TitleCategoryFilter, 'All'>, string> = {
  Raids: 'bg-rose-500/12 text-rose-300 border-rose-500/35',
  Trials: 'bg-amber-500/12 text-amber-300 border-amber-500/35',
  'Deep Dungeon': 'bg-purple-500/12 text-purple-300 border-purple-500/35',
  'Eureka & Bozja': 'bg-teal-500/12 text-teal-300 border-teal-500/35',
  'Crafting & Gathering': 'bg-emerald-500/12 text-emerald-300 border-emerald-500/35',
  PvP: 'bg-orange-500/12 text-orange-300 border-orange-500/35',
  Quests: 'bg-sky-500/12 text-sky-300 border-sky-500/35',
  General: 'bg-slate-500/15 text-slate-300 border-slate-600/45',
};

const PAGE_BATCH_SIZE = 60;

export const TitleTrackerView: React.FC<TitleTrackerViewProps> = ({
  character,
  syncedUnlocks,
  externalSearchRequest,
  onCatalogLoaded,
  onUnlockedCountChange,
  onInspectTitle,
  starSyncNonce = 0,
  onStarChanged,
}) => {
  const profileKey = useMemo(() => getTitleCharacterProfileKey(character), [character]);

  const [titles, setTitles] = useState<FFXIVTitle[]>(
    () => loadCachedTitleCatalog()?.titles || []
  );
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(
    () => !(loadCachedTitleCatalog()?.titles?.length)
  );
  const [catalogError, setCatalogError] = useState<string>('');

  const [stateProfileKey, setStateProfileKey] = useState<string>(profileKey);
  const [userState, setUserState] = useState<TitleUserTrackingState>(() =>
    loadTitleUserTrackingState(profileKey)
  );

  // Sync starred IDs when toggled from the inspection modal
  useEffect(() => {
    if (!starSyncNonce) return;
    const latest = loadTitleUserTrackingState(profileKey);
    setUserState((prev) => ({
      ...prev,
      starredIds: latest.starredIds,
    }));
  }, [starSyncNonce, profileKey]);

  const handleDismissNewUnlocks = useCallback(() => {
    setUserState((prev) => {
      const next = acknowledgeNewlyUnlockedTitles(prev);
      saveTitleUserTrackingState(profileKey, next);
      return next;
    });
  }, [profileKey]);

  // Filters & view state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<TitleStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [expansionFilter, setExpansionFilter] = useState<'All' | TitleExpansion>('All');
  const [genderMode, setGenderMode] = useState<TitleGenderMode>('both');
  const [sortMode, setSortMode] = useState<TitleSortMode>('order');
  const [groupBy, setGroupBy] = useState<TitleGroupByMode>('expansion');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [searchGroupOverrides, setSearchGroupOverrides] = useState<Record<string, boolean>>({});
  const [sectionLimits, setSectionLimits] = useState<Record<string, number>>({});

  // Apply external search jump (e.g. clicking a Title reward badge in Achievements)
  useEffect(() => {
    if (!externalSearchRequest?.query) return;
    setSearchQuery(externalSearchRequest.query);
    setStatusFilter('all');
    setCategoryFilter('All');
    setExpansionFilter('All');
  }, [externalSearchRequest?.nonce, externalSearchRequest?.query]);

  // Reset per-section pagination when filters change
  useEffect(() => {
    setSectionLimits({});
  }, [searchQuery, statusFilter, categoryFilter, expansionFilter, sortMode, groupBy]);

  // Clear search-only accordion overrides when search is cleared
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchGroupOverrides({});
    }
  }, [searchQuery]);

  // Automatic background master catalog sync & cache
  useEffect(() => {
    let cancelled = false;
    setCatalogError('');
    fetchMasterTitleCatalog()
      .then((res) => {
        if (!cancelled) {
          setTitles(res.titles);
          onCatalogLoaded?.(res.titles.length);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setCatalogError(err?.message || 'Unable to load FFXIV Collect title catalog.');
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

  useEffect(() => {
    if (titles.length > 0) {
      onCatalogLoaded?.(titles.length);
    }
  }, [titles.length, onCatalogLoaded]);

  // Automatic background FFXIV Collect lookup when a Lodestone ID is linked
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
    fetchFfxivCollectCharacterTitles(lodestoneId).then((result) => {
      if (cancelled) return;
      setUserState((prev) => {
        const next: TitleUserTrackingState = {
          ...prev,
          ffxivCollectUnlockedIds:
            result.status === 'ok'
              ? result.unlockedTitleIds
              : prev.ffxivCollectUnlockedIds,
          ffxivCollectActiveTitleId:
            typeof result.activeTitleId === 'number'
              ? result.activeTitleId
              : prev.ffxivCollectActiveTitleId,
          ffxivCollectActiveTitleName:
            result.activeTitleName !== undefined
              ? result.activeTitleName
              : prev.ffxivCollectActiveTitleName,
          ffxivCollectLastSync: Date.now(),
          ffxivCollectStatus: result.status,
        };
        saveTitleUserTrackingState(profileKey, next);
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [character?.id, profileKey, userState.ffxivCollectLastSync]);

  const dalamudTitleSet = useMemo(
    () => new Set<number>(syncedUnlocks?.unlockedTitleIds || []),
    [syncedUnlocks?.unlockedTitleIds]
  );

  const collectTitleSet = useMemo(
    () => new Set<number>(userState.ffxivCollectUnlockedIds || []),
    [userState.ffxivCollectUnlockedIds]
  );

  const starredSet = useMemo(
    () => new Set<number>(userState.starredIds || []),
    [userState.starredIds]
  );

  const { activeTitleId: activeEquippedTitleId, matchedTitle: activeEquippedTitle } = useMemo(
    () =>
      resolveVerifiedEquippedTitle({
        syncedActiveTitleId: syncedUnlocks?.activeTitleId,
        characterActiveTitleId: character?.activeTitleId,
        characterTitle: character?.title,
        ffxivCollectActiveTitleId: userState.ffxivCollectActiveTitleId,
        ffxivCollectActiveTitleName: userState.ffxivCollectActiveTitleName,
        freeCompany: character?.freeCompany,
        companyTag: character?.companyTag,
        titles,
      }),
    [
      syncedUnlocks?.activeTitleId,
      character?.activeTitleId,
      character?.title,
      character?.freeCompany,
      character?.companyTag,
      userState.ffxivCollectActiveTitleId,
      userState.ffxivCollectActiveTitleName,
      titles,
    ]
  );

  const allCurrentUnlockedIds = useMemo(() => {
    const merged = new Set<number>([
      ...(syncedUnlocks?.unlockedTitleIds || []),
      ...(userState.ffxivCollectUnlockedIds || []),
    ]);
    if (activeEquippedTitleId > 0) {
      merged.add(activeEquippedTitleId);
    }
    return Array.from(merged).sort((a, b) => a - b);
  }, [
    syncedUnlocks?.unlockedTitleIds,
    userState.ffxivCollectUnlockedIds,
    activeEquippedTitleId,
  ]);

  const hasFullSyncedTitleList =
    (syncedUnlocks?.unlockedTitleIds?.length || 0) > 0 ||
    (userState.ffxivCollectUnlockedIds?.length || 0) > 0;

  // Keep per-profile state synchronized & track newly unlocked titles since baseline snapshot
  useEffect(() => {
    if (stateProfileKey !== profileKey) {
      const freshBase = loadTitleUserTrackingState(profileKey);
      const { nextState, changed } = reconcileNewlyUnlockedTitles(
        freshBase,
        allCurrentUnlockedIds,
        Date.now(),
        hasFullSyncedTitleList
      );
      if (changed) {
        saveTitleUserTrackingState(profileKey, nextState);
      }
      setStateProfileKey(profileKey);
      setUserState(nextState);
      return;
    }

    setUserState((prev) => {
      const { nextState, changed } = reconcileNewlyUnlockedTitles(
        prev,
        allCurrentUnlockedIds,
        Date.now(),
        hasFullSyncedTitleList
      );
      if (changed) {
        saveTitleUserTrackingState(profileKey, nextState);
        return nextState;
      }
      return prev;
    });
  }, [profileKey, stateProfileKey, allCurrentUnlockedIds, hasFullSyncedTitleList]);

  const activeNewTitles = useMemo(() => {
    const entries = userState.newlyUnlockedEntries || [];
    if (entries.length === 0 || titles.length === 0) return [];
    const byId = new Map(titles.map((t) => [t.id, t]));
    const resolved: FFXIVTitle[] = [];
    for (const entry of entries) {
      const match = byId.get(entry.id);
      if (match) resolved.push(match);
    }
    return resolved;
  }, [userState.newlyUnlockedEntries, titles]);

  const getTitleUnlockInfo = useCallback(
    (title: FFXIVTitle) => {
      const isEquipped = activeEquippedTitleId > 0 && title.id === activeEquippedTitleId;
      const fromDalamud = dalamudTitleSet.has(title.id) || isEquipped;
      const fromCollect = collectTitleSet.has(title.id);

      const isUnlocked = fromDalamud || fromCollect;
      return { isUnlocked, isEquipped };
    },
    [activeEquippedTitleId, dalamudTitleSet, collectTitleSet]
  );

  const toggleStarTitle = useCallback(
    (titleId: number) => {
      setUserState((prev) => {
        const nextStars = new Set(prev.starredIds);
        if (nextStars.has(titleId)) {
          nextStars.delete(titleId);
        } else {
          nextStars.add(titleId);
        }
        const next: TitleUserTrackingState = {
          ...prev,
          starredIds: Array.from(nextStars),
        };
        saveTitleUserTrackingState(profileKey, next);
        return next;
      });
      onStarChanged?.();
    },
    [profileKey, onStarChanged]
  );

  // Compute global counts + structured pillar/sub-category breakdown
  const stats = useMemo(() => {
    let unlockedCount = 0;
    let starredCount = 0;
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

    for (const title of titles) {
      const { isUnlocked } = getTitleUnlockInfo(title);
      if (isUnlocked) unlockedCount += 1;
      if (starredSet.has(title.id)) starredCount += 1;

      const pillar = resolveBroadCategoryPillar(title.achievementType, title.category);
      const subName = (title.achievementCategory || title.category || 'General').trim() || 'General';
      const bucket = pillarCounts[pillar];
      bucket.total += 1;
      if (isUnlocked) bucket.unlocked += 1;

      if (!bucket.subMap[subName]) {
        bucket.subMap[subName] = { total: 0, unlocked: 0 };
      }
      bucket.subMap[subName].total += 1;
      if (isUnlocked) bucket.subMap[subName].unlocked += 1;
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

    const totalCount = titles.length;
    const lockedCount = Math.max(0, totalCount - unlockedCount);
    const completionPct =
      totalCount > 0 ? Math.round((unlockedCount / totalCount) * 1000) / 10 : 0;

    return {
      totalCount,
      unlockedCount,
      lockedCount,
      starredCount,
      completionPct,
      pillarBreakdown,
    };
  }, [titles, getTitleUnlockInfo, starredSet]);

  useEffect(() => {
    onUnlockedCountChange?.(stats.unlockedCount);
  }, [stats.unlockedCount, onUnlockedCountChange]);

  const filteredTitles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = titles.filter((title) => {
      const { isUnlocked } = getTitleUnlockInfo(title);
      const isStarred = starredSet.has(title.id);

      if (statusFilter === 'unlocked' && !isUnlocked) return false;
      if (statusFilter === 'locked' && isUnlocked) return false;
      if (statusFilter === 'starred' && !isStarred) return false;
      if (expansionFilter !== 'All' && title.expansion !== expansionFilter) return false;

      if (categoryFilter !== 'All') {
        const titlePillar = resolveBroadCategoryPillar(title.achievementType, title.category);
        const titleSub =
          (title.achievementCategory || title.category || 'General').trim() || 'General';
        if (categoryFilter.startsWith('pillar:')) {
          const targetPillar = categoryFilter.slice(7);
          if (titlePillar !== targetPillar) return false;
        } else if (categoryFilter.startsWith('sub:')) {
          const rest = categoryFilter.slice(4);
          const sepIdx = rest.indexOf('::');
          const targetPillar = rest.slice(0, sepIdx);
          const targetSub = rest.slice(sepIdx + 2);
          if (titlePillar !== targetPillar || titleSub !== targetSub) return false;
        }
      }

      if (q) {
        const matchesText =
          title.name.toLowerCase().includes(q) ||
          title.femaleName.toLowerCase().includes(q) ||
          title.achievementName.toLowerCase().includes(q) ||
          title.unlockRequirement.toLowerCase().includes(q) ||
          title.achievementCategory.toLowerCase().includes(q);
        if (!matchesText) return false;
      }
      return true;
    });

    if (sortMode === 'rarest') {
      return [...list].sort((a, b) => {
        const ra = a.rarityPercent ?? 999;
        const rb = b.rarityPercent ?? 999;
        return ra - rb || a.order - b.order;
      });
    }
    if (sortMode === 'common') {
      return [...list].sort((a, b) => {
        const ra = a.rarityPercent ?? -1;
        const rb = b.rarityPercent ?? -1;
        return rb - ra || a.order - b.order;
      });
    }
    if (sortMode === 'alpha') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [
    titles,
    searchQuery,
    statusFilter,
    categoryFilter,
    expansionFilter,
    sortMode,
    getTitleUnlockInfo,
    starredSet,
  ]);

  const expansionTotals = useMemo(() => {
    const totals = new Map<TitleExpansion, { total: number; unlocked: number }>();
    for (const exp of TITLE_EXPANSIONS) {
      totals.set(exp, { total: 0, unlocked: 0 });
    }
    for (const title of titles) {
      const bucket = totals.get(title.expansion);
      if (!bucket) continue;
      bucket.total += 1;
      if (getTitleUnlockInfo(title).isUnlocked) {
        bucket.unlocked += 1;
      }
    }
    return totals;
  }, [titles, getTitleUnlockInfo]);

  const accordionGroups = useMemo(() => {
    if (groupBy === 'category') {
      const grouped = new Map<BroadCategoryPillar, FFXIVTitle[]>();
      for (const pillar of BROAD_CATEGORY_PILLARS) {
        grouped.set(pillar, []);
      }
      for (const title of filteredTitles) {
        const pillar = resolveBroadCategoryPillar(title.achievementType, title.category);
        const list = grouped.get(pillar);
        if (list) list.push(title);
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

    const grouped = new Map<TitleExpansion, FFXIVTitle[]>();
    for (const exp of TITLE_EXPANSIONS) {
      grouped.set(exp, []);
    }
    for (const title of filteredTitles) {
      const list = grouped.get(title.expansion);
      if (list) list.push(title);
    }

    return TITLE_EXPANSIONS.map((exp) => {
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
  }, [groupBy, filteredTitles, expansionTotals, stats.pillarBreakdown]);

  const isSearchActive = Boolean(searchQuery.trim());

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

  const equippedTitleDisplay = activeEquippedTitle
    ? genderMode === 'feminine'
      ? activeEquippedTitle.femaleName
      : activeEquippedTitle.name
    : '';

  return (
    <div id="title-tracker-view" className="space-y-5">
      {/* Completion Progress & Equipped Title Panel */}
      <section className="rounded-2xl border border-orange-500/30 bg-[#0d1018] bg-gradient-to-r from-orange-950/50 via-[#111520] to-[#0d1018] p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#25130b] border border-orange-500/40 text-orange-400 shrink-0">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-100 tracking-tight">
                    FFXIV Title Tracker
                  </h2>
                  {activeEquippedTitleId > 0 && equippedTitleDisplay ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-500/20 text-orange-300 border border-orange-500/50">
                      <Crown className="w-3 h-3 text-orange-400 shrink-0" />
                      <span>Equipped: {equippedTitleDisplay}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#070A12] text-slate-400 border border-slate-800">
                      <Crown className="w-3 h-3 text-slate-500 shrink-0" />
                      <span>Equipped: None</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  Automatic title catalog &amp; unlock detection via Dalamud Relay and linked Lodestone profile
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Completion Progress Bar */}
        <div className="rounded-xl border border-orange-500/20 bg-[#070A12] p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-slate-200">
                Overall Title Completion
              </span>
              <span className="font-mono tabular-nums font-bold text-orange-400">
                {stats.unlockedCount} / {stats.totalCount}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-orange-500/20 border border-orange-500/50 font-mono tabular-nums text-[11px] font-bold text-orange-300">
                {stats.completionPct}%
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1 text-orange-400 font-medium">
                <Star className="w-3.5 h-3.5 fill-orange-400/70 text-orange-400" />
                {stats.starredCount} Chase
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono tabular-nums">{stats.lockedCount} Remaining</span>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-600 via-orange-400 to-amber-300 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, stats.completionPct))}%` }}
            />
          </div>
        </div>

        {catalogError && titles.length === 0 && (
          <div className="px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{catalogError}</span>
          </div>
        )}

        {/* Search + Status + Category + Expansion + Gender + Sort Toolbar */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="title-tracker-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title name, achievement, or unlock requirement..."
              className="w-full pl-8 pr-8 py-1.5 rounded-xl text-xs bg-[#070A12] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-orange-500/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                aria-label="Clear title search"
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
              ] as Array<{ id: TitleStatusFilter; label: string; count: number }>
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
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
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Structured Category Filter Dropdown (Colored Pillar Groups) */}
          <ThemedSelect
            ariaLabel="Filter titles by category"
            accentColor="orange"
            value={categoryFilter}
            onChange={setCategoryFilter}
            className="max-w-[240px]"
            options={[
              {
                value: 'All',
                label: 'All Categories',
                subLabel: String(stats.totalCount),
              },
            ]}
            groups={BROAD_CATEGORY_PILLARS.map((pillar) => {
              const pStats = stats.pillarBreakdown[pillar];
              if (!pStats || pStats.total === 0) return null;
              return {
                label: pillar,
                tone: BROAD_CATEGORY_HEADER_TONE[pillar],
                badgeText: `${pStats.unlocked}/${pStats.total}`,
                options: [
                  {
                    value: `pillar:${pillar}`,
                    label: `All ${pillar}`,
                    subLabel: `${pStats.unlocked}/${pStats.total}`,
                  },
                  ...pStats.subCategories.map((sub) => ({
                    value: `sub:${pillar}::${sub.subName}`,
                    label: sub.subName,
                    subLabel: `${sub.unlocked}/${sub.total}`,
                  })),
                ],
              };
            }).filter((g): g is NonNullable<typeof g> => Boolean(g))}
          />

          {/* Expansion Filter Dropdown */}
          <ThemedSelect
            ariaLabel="Filter titles by expansion"
            accentColor="orange"
            value={expansionFilter}
            onChange={(val) => setExpansionFilter(val as 'All' | TitleExpansion)}
            options={[
              { value: 'All', label: 'All Expansions' },
              ...TITLE_EXPANSIONS.map((exp) => ({ value: exp, label: exp })),
            ]}
          />

          {/* Gender Display Mode */}
          <ThemedSelect
            ariaLabel="Title gender text display"
            accentColor="orange"
            value={genderMode}
            onChange={(val) => setGenderMode(val as TitleGenderMode)}
            options={[
              { value: 'both', label: 'Masc / Fem' },
              { value: 'masculine', label: 'Masculine Only' },
              { value: 'feminine', label: 'Feminine Only' },
            ]}
          />

          {/* Sort Selector */}
          <ThemedSelect
            ariaLabel="Sort titles"
            accentColor="orange"
            value={sortMode}
            onChange={(val) => setSortMode(val as TitleSortMode)}
            options={[
              { value: 'order', label: 'Sort: Patch Order' },
              { value: 'rarest', label: 'Sort: Rarest First' },
              { value: 'common', label: 'Sort: Most Common' },
              { value: 'alpha', label: 'Sort: Name (A–Z)' },
            ]}
          />
        </div>
      </section>

      {/* Newly-Unlocked Title Banner (below filter toolbar, above title grid) */}
      {activeNewTitles.length > 0 && (() => {
        const primary = activeNewTitles[0];
        const getTitleLabel = (t: FFXIVTitle) =>
          genderMode === 'feminine' ? t.femaleName : t.name;
        const multiPreview = activeNewTitles
          .slice(0, 4)
          .map(getTitleLabel)
          .join(', ');
        const remainingCount = Math.max(0, activeNewTitles.length - 4);

        return (
          <div
            id="title-tracker-new-unlock-banner"
            className="relative rounded-xl border border-orange-500/50 bg-gradient-to-r from-orange-950/40 via-[#0B101B] to-slate-950 px-4 py-3 flex items-center justify-between gap-3 new-loot-rgb-glow"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-lg bg-[#070A12] border border-orange-500/35 flex items-center justify-center shrink-0 overflow-hidden">
                {primary.icon ? (
                  <img
                    src={primary.icon}
                    alt=""
                    className="w-8 h-8 object-contain"
                  />
                ) : (
                  <Award className="w-4 h-4 text-orange-400" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider uppercase text-white shadow-sm border border-white/25 new-loot-rgb-badge select-none shrink-0">
                    NEW
                  </span>
                  {activeNewTitles.length === 1 ? (
                    <span className="text-xs font-bold text-white break-words">
                      {getTitleLabel(primary)}
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-white break-words">
                      {activeNewTitles.length} new titles unlocked:{' '}
                      <span className="text-orange-300 font-semibold">
                        {multiPreview}
                        {remainingCount > 0 ? ` (+${remainingCount} more)` : ''}
                      </span>
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed truncate">
                  {activeNewTitles.length === 1
                    ? primary.achievementName
                      ? `${primary.achievementName} — ${primary.unlockRequirement}`
                      : primary.unlockRequirement
                    : primary.achievementName
                    ? `Latest: ${primary.achievementName} — ${primary.unlockRequirement}`
                    : primary.unlockRequirement}
                </p>
              </div>
            </div>

            <button
              id="title-tracker-new-unlock-dismiss"
              type="button"
              onClick={handleDismissNewUnlocks}
              aria-label="Dismiss newly unlocked title banner"
              title="Dismiss"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 relative z-10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })()}

      {/* Title Results Accordion List */}
      {isLoadingCatalog && titles.length === 0 ? (
        <div className="rounded-2xl border border-orange-500/25 bg-[#0B101B] py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-orange-400" />
          <p className="text-xs font-medium">Loading FFXIV master title catalog...</p>
        </div>
      ) : accordionGroups.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#0B101B] py-14 px-6 text-center space-y-2">
          <Crown className="w-7 h-7 text-slate-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-300">
            No titles match your active filters
          </p>
          <p className="text-xs text-slate-500">
            Try clearing your search query or switching category, status, or expansion filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
            <span>
              Showing{' '}
              <strong className="text-slate-200 font-mono tabular-nums">
                {filteredTitles.length.toLocaleString()}
              </strong>{' '}
              matching {filteredTitles.length === 1 ? 'title' : 'titles'} across{' '}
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
                aria-label="Group titles by"
                className="inline-flex items-center p-0.5 rounded-xl bg-[#070A12] border border-slate-800/90"
              >
                <span className="px-2 text-[11px] font-medium text-slate-400 select-none">
                  Group:
                </span>
                <button
                  id="title-tracker-group-expansion"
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
                  id="title-tracker-group-category"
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
                id="title-tracker-toggle-all-expansions"
                type="button"
                onClick={handleToggleAllGroups}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#0B101B] hover:bg-[#131927] border border-slate-800 hover:border-orange-500/45 text-slate-300 hover:text-orange-200 transition-colors cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-orange-400" />
                <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {accordionGroups.map((group) => {
              const expanded = isGroupOpen(group.accordionKey);
              const limit = sectionLimits[group.accordionKey] ?? PAGE_BATCH_SIZE;
              const visibleItems = expanded ? group.items.slice(0, limit) : [];
              const hasFilteredSubset = group.items.length !== group.totalCount;

              return (
                <section
                  key={group.accordionKey}
                  id={`title-group-${group.slug}`}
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
                            ({group.items.length} matching)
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
                        {visibleItems.map((title) => {
                          const info = getTitleUnlockInfo(title);
                          const isStarred = starredSet.has(title.id);
                          const primaryLabel =
                            genderMode === 'feminine' ? title.femaleName : title.name;
                          const showSecondaryFemale =
                            genderMode === 'both' &&
                            title.femaleName &&
                            title.femaleName !== title.name;
                          const isUltraRare =
                            title.rarityPercent !== null &&
                            title.rarityPercent > 0 &&
                            title.rarityPercent <= 2.0;

                          return (
                            <div
                              key={title.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => onInspectTitle?.(title)}
                              onKeyDown={(e) => {
                                if (
                                  e.target === e.currentTarget &&
                                  (e.key === 'Enter' || e.key === ' ')
                                ) {
                                  e.preventDefault();
                                  onInspectTitle?.(title);
                                }
                              }}
                              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/70 ${
                                info.isEquipped
                                  ? 'bg-[#1f120b] border-orange-500/55 shadow-[0_0_16px_rgba(249,115,22,0.14)] hover:border-orange-400/80'
                                  : info.isUnlocked
                                  ? 'bg-[#081915] border-emerald-500/35 hover:border-emerald-400/65'
                                  : isStarred
                                  ? 'bg-[#1a110b] border-orange-500/45 hover:border-orange-400/75'
                                  : 'bg-[#0B101B] border-slate-800/85 hover:border-orange-500/55 hover:bg-[#0f1523]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                  <div className="w-9 h-9 rounded-lg bg-[#070A12] border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                                    {title.icon ? (
                                      <img
                                        src={title.icon}
                                        alt=""
                                        loading="lazy"
                                        className="w-8 h-8 object-contain"
                                      />
                                    ) : (
                                      <Award className="w-4 h-4 text-orange-400" />
                                    )}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <h4
                                        className={`text-sm font-bold leading-snug break-words ${
                                          info.isEquipped
                                            ? 'text-orange-300'
                                            : info.isUnlocked
                                            ? 'text-emerald-200'
                                            : 'text-slate-100'
                                        }`}
                                      >
                                        {primaryLabel}
                                      </h4>
                                      {info.isEquipped && (
                                        <span className="px-1.5 py-0.5 rounded bg-orange-500/20 border border-orange-500/50 text-[10px] font-bold text-orange-300">
                                          Equipped
                                        </span>
                                      )}
                                    </div>

                                    {showSecondaryFemale && (
                                      <p className="text-[11px] text-slate-400 mt-0.5 break-words">
                                        <span className="text-rose-300/85 font-medium">♀</span>{' '}
                                        {title.femaleName}
                                      </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                      <span
                                        className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                                          CATEGORY_BADGE_CLASS[title.category]
                                        }`}
                                      >
                                        {title.category}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${
                                          EXPANSION_BADGE_CLASS[title.expansion]
                                        }`}
                                      >
                                        {title.expansion} · {title.patch}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded border text-[10px] font-mono tabular-nums ${
                                          isUltraRare
                                            ? 'bg-purple-500/15 text-purple-200 border-purple-400/45 font-semibold'
                                            : 'bg-[#070A12] text-slate-400 border-slate-800'
                                        }`}
                                        title="Global FFXIV Collect ownership percentage"
                                      >
                                        {title.rarityLabel} owned
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Starred Chase Bookmark Control */}
                                <div className="flex items-center shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleStarTitle(title.id);
                                    }}
                                    title={
                                      isStarred ? 'Remove from Chase Titles' : 'Star as Chase Title'
                                    }
                                    aria-label={
                                      isStarred
                                        ? `Unstar ${title.name}`
                                        : `Star ${title.name} as chase title`
                                    }
                                    className={`p-1.5 rounded-lg border transition cursor-pointer ${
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
                              </div>

                              {/* Achievement / Unlock Requirement Footer */}
                              <div className="pt-2.5 border-t border-slate-800/75 flex items-end justify-between gap-2.5">
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  {title.achievementName && (
                                    <div className="text-[11px] font-semibold text-orange-300 truncate">
                                      {title.achievementName}
                                      {typeof title.achievementPoints === 'number' &&
                                        title.achievementPoints > 0 && (
                                          <span className="ml-1.5 text-[10px] font-mono text-orange-400/85">
                                            ({title.achievementPoints} pts)
                                          </span>
                                        )}
                                    </div>
                                  )}
                                  <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                                    {title.unlockRequirement}
                                  </p>
                                </div>

                                <div className="shrink-0">
                                  {info.isUnlocked ? (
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
                            {group.items.length - limit} remaining)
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
                            Show All ({group.items.length})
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
    </div>
  );
};
