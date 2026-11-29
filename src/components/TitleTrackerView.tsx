import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Crown,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import {
  FFXIVTitle,
  TITLE_CATEGORIES,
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
  resolveVerifiedEquippedTitle,
  saveTitleUserTrackingState,
} from '../services/titleService';

interface TitleTrackerViewProps {
  character?: LodestoneCharacter;
  syncedUnlocks?: SyncedCharacterUnlocks;
  isDarkMode?: boolean;
}

type TitleStatusFilter = 'all' | 'unlocked' | 'locked' | 'starred';
type TitleGenderMode = 'both' | 'masculine' | 'feminine';
type TitleSortMode = 'order' | 'rarest' | 'common' | 'alpha';

const EXPANSION_BADGE_CLASS: Record<TitleExpansion, string> = {
  Dawntrail: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  Endwalker: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  Shadowbringers: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  Stormblood: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  Heavensward: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
  'A Realm Reborn': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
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
  const [categoryFilter, setCategoryFilter] = useState<TitleCategoryFilter>('All');
  const [expansionFilter, setExpansionFilter] = useState<'All' | TitleExpansion>('All');
  const [genderMode, setGenderMode] = useState<TitleGenderMode>('both');
  const [sortMode, setSortMode] = useState<TitleSortMode>('order');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_BATCH_SIZE);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleLimit(PAGE_BATCH_SIZE);
  }, [searchQuery, statusFilter, categoryFilter, expansionFilter, sortMode]);

  // Automatic background master catalog sync & cache
  useEffect(() => {
    let cancelled = false;
    setCatalogError('');
    fetchMasterTitleCatalog()
      .then((res) => {
        if (!cancelled) {
          setTitles(res.titles);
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
  }, []);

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

  // Keep per-profile state synchronized & track newly unlocked titles since baseline snapshot
  useEffect(() => {
    if (stateProfileKey !== profileKey) {
      const freshBase = loadTitleUserTrackingState(profileKey);
      const { nextState, changed } = reconcileNewlyUnlockedTitles(
        freshBase,
        allCurrentUnlockedIds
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
        allCurrentUnlockedIds
      );
      if (changed) {
        saveTitleUserTrackingState(profileKey, nextState);
        return nextState;
      }
      return prev;
    });
  }, [profileKey, stateProfileKey, allCurrentUnlockedIds]);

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
    },
    [profileKey]
  );

  // Compute global counts + category breakdown
  const stats = useMemo(() => {
    let unlockedCount = 0;
    let starredCount = 0;
    const categoryCounts: Record<string, { total: number; unlocked: number }> = {};
    for (const cat of TITLE_CATEGORIES) {
      categoryCounts[cat] = { total: 0, unlocked: 0 };
    }

    for (const title of titles) {
      const { isUnlocked } = getTitleUnlockInfo(title);
      if (isUnlocked) unlockedCount += 1;
      if (starredSet.has(title.id)) starredCount += 1;
      if (!categoryCounts[title.category]) {
        categoryCounts[title.category] = { total: 0, unlocked: 0 };
      }
      categoryCounts[title.category].total += 1;
      if (isUnlocked) categoryCounts[title.category].unlocked += 1;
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
      categoryCounts,
    };
  }, [titles, getTitleUnlockInfo, starredSet]);

  const filteredTitles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = titles.filter((title) => {
      const { isUnlocked } = getTitleUnlockInfo(title);
      const isStarred = starredSet.has(title.id);

      if (statusFilter === 'unlocked' && !isUnlocked) return false;
      if (statusFilter === 'locked' && isUnlocked) return false;
      if (statusFilter === 'starred' && !isStarred) return false;
      if (categoryFilter !== 'All' && title.category !== categoryFilter) return false;
      if (expansionFilter !== 'All' && title.expansion !== expansionFilter) return false;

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

  const visibleTitles = useMemo(
    () => filteredTitles.slice(0, visibleLimit),
    [filteredTitles, visibleLimit]
  );

  const equippedTitleDisplay = activeEquippedTitle
    ? genderMode === 'feminine'
      ? activeEquippedTitle.femaleName
      : activeEquippedTitle.name
    : '';

  return (
    <div id="title-tracker-view" className="space-y-5">
      {/* Completion Progress & Equipped Title Panel */}
      <section className="rounded-2xl border border-cyan-950/70 bg-[#0B101B]/90 backdrop-blur-xl p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 shrink-0">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-100 tracking-tight">
                    FFXIV Title Tracker
                  </h2>
                  {activeEquippedTitleId > 0 && equippedTitleDisplay ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-200 border border-amber-400/45">
                      <Crown className="w-3 h-3 text-amber-300 shrink-0" />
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
        <div className="rounded-xl border border-slate-800/80 bg-[#070A12]/90 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-slate-200">
                Overall Title Completion
              </span>
              <span className="font-mono tabular-nums font-bold text-cyan-300">
                {stats.unlockedCount} / {stats.totalCount}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 font-mono tabular-nums text-[11px] font-bold text-cyan-200">
                {stats.completionPct}%
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                <Star className="w-3.5 h-3.5 fill-amber-400/70 text-amber-300" />
                {stats.starredCount} Chase
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono tabular-nums">{stats.lockedCount} Remaining</span>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 transition-all duration-500"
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
              className="w-full pl-8 pr-8 py-1.5 rounded-xl text-xs bg-[#070A12] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70"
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
                      ? tab.id === 'starred'
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                        : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tab.id === 'starred' && (
                    <Star
                      className={`w-3 h-3 ${
                        active ? 'fill-amber-400 text-amber-300' : 'text-amber-400/70'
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

          {/* Category Filter Dropdown */}
          <select
            aria-label="Filter titles by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TitleCategoryFilter)}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#070A12] border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400/70 cursor-pointer max-w-full min-w-0"
          >
            <option value="All">All Categories ({stats.totalCount})</option>
            {TITLE_CATEGORIES.map((cat) => {
              const count = stats.categoryCounts[cat];
              return (
                <option key={cat} value={cat}>
                  {cat} ({count?.unlocked || 0}/{count?.total || 0})
                </option>
              );
            })}
          </select>

          {/* Expansion Filter Dropdown */}
          <select
            aria-label="Filter titles by expansion"
            value={expansionFilter}
            onChange={(e) => setExpansionFilter(e.target.value as 'All' | TitleExpansion)}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#070A12] border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400/70 cursor-pointer max-w-full min-w-0"
          >
            <option value="All">All Expansions</option>
            {TITLE_EXPANSIONS.map((exp) => (
              <option key={exp} value={exp}>
                {exp}
              </option>
            ))}
          </select>

          {/* Gender Display Mode */}
          <select
            aria-label="Title gender text display"
            value={genderMode}
            onChange={(e) => setGenderMode(e.target.value as TitleGenderMode)}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#070A12] border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400/70 cursor-pointer max-w-full min-w-0"
          >
            <option value="both">Masc / Fem</option>
            <option value="masculine">Masculine Only</option>
            <option value="feminine">Feminine Only</option>
          </select>

          {/* Sort Selector */}
          <select
            aria-label="Sort titles"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as TitleSortMode)}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#070A12] border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-400/70 cursor-pointer max-w-full min-w-0"
          >
            <option value="order">Sort: Patch Order</option>
            <option value="rarest">Sort: Rarest First</option>
            <option value="common">Sort: Most Common</option>
            <option value="alpha">Sort: Name (A–Z)</option>
          </select>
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
            className="relative rounded-xl border border-cyan-500/50 bg-gradient-to-r from-[#09111E] via-[#0B1222] to-[#121629] px-4 py-3 flex items-center justify-between gap-3 new-loot-rgb-glow"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-lg bg-[#070A12] border border-slate-700/80 flex items-center justify-center shrink-0 overflow-hidden">
                {primary.icon ? (
                  <img
                    src={primary.icon}
                    alt=""
                    className="w-8 h-8 object-contain"
                  />
                ) : (
                  <Award className="w-4 h-4 text-amber-300" />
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
                      <span className="text-cyan-200 font-semibold">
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

      {/* Title Results Grid */}
      {isLoadingCatalog && titles.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#0B101B]/90 py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
          <p className="text-xs font-medium">Loading FFXIV master title catalog...</p>
        </div>
      ) : filteredTitles.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#0B101B]/90 py-14 px-6 text-center space-y-2">
          <Sparkles className="w-7 h-7 text-slate-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-300">
            No titles match your active filters
          </p>
          <p className="text-xs text-slate-500">
            Try clearing your search query or switching category, status, or expansion filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>
              Showing{' '}
              <strong className="text-slate-200 font-mono tabular-nums">
                {visibleTitles.length}
              </strong>{' '}
              of{' '}
              <strong className="text-slate-200 font-mono tabular-nums">
                {filteredTitles.length}
              </strong>{' '}
              matching titles
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {visibleTitles.map((title) => {
              const info = getTitleUnlockInfo(title);
              const isStarred = starredSet.has(title.id);
              const primaryLabel =
                genderMode === 'feminine' ? title.femaleName : title.name;
              const showSecondaryFemale =
                genderMode === 'both' &&
                title.femaleName &&
                title.femaleName !== title.name;
              const isUltraRare =
                title.rarityPercent !== null && title.rarityPercent > 0 && title.rarityPercent <= 2.0;

              return (
                <div
                  key={title.id}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                    info.isEquipped
                      ? 'bg-amber-950/20 border-amber-400/60 shadow-[0_0_16px_rgba(251,191,36,0.12)]'
                      : info.isUnlocked
                      ? 'bg-emerald-950/15 border-emerald-500/35'
                      : isStarred
                      ? 'bg-[#101423] border-amber-500/45'
                      : 'bg-[#0B101B]/90 border-slate-800/85 hover:border-cyan-500/35'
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
                          <Award className="w-4 h-4 text-amber-300" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3
                            className={`text-sm font-bold leading-snug break-words ${
                              info.isEquipped
                                ? 'text-amber-200'
                                : info.isUnlocked
                                ? 'text-emerald-200'
                                : 'text-slate-100'
                            }`}
                          >
                            {primaryLabel}
                          </h3>
                          {info.isEquipped && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/55 text-[10px] font-bold text-amber-200">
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
                        onClick={() => toggleStarTitle(title.id)}
                        title={
                          isStarred ? 'Remove from Chase Titles' : 'Star as Chase Title'
                        }
                        aria-label={
                          isStarred ? `Unstar ${title.name}` : `Star ${title.name} as chase title`
                        }
                        className={`p-1.5 rounded-lg border transition cursor-pointer ${
                          isStarred
                            ? 'bg-amber-500/20 border-amber-400/55 text-amber-300'
                            : 'bg-[#070A12] border-slate-800 text-slate-500 hover:text-amber-300 hover:border-amber-500/40'
                        }`}
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Achievement / Unlock Requirement Footer */}
                  <div className="pt-2.5 border-t border-slate-800/75 flex items-end justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {title.achievementName && (
                        <div className="text-[11px] font-semibold text-cyan-300/95 truncate">
                          {title.achievementName}
                          {typeof title.achievementPoints === 'number' &&
                            title.achievementPoints > 0 && (
                              <span className="ml-1.5 text-[10px] font-mono text-amber-300/80">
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

          {/* Incremental Pagination Controls */}
          {visibleLimit < filteredTitles.length && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + PAGE_BATCH_SIZE)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/45 text-cyan-200 transition cursor-pointer"
              >
                Show Next {Math.min(PAGE_BATCH_SIZE, filteredTitles.length - visibleLimit)} Titles
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredTitles.length)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-[#0B101B] hover:bg-slate-800 border border-slate-800 text-slate-300 transition cursor-pointer"
              >
                Show All ({filteredTitles.length})
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
