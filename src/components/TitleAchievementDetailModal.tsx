import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Crown,
  Gift,
  Globe,
  Lock,
  PackageCheck,
  ScrollText,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { FFXIVItem, InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { QUEST_CATEGORY_LABELS, QuestCatalogEntry } from '../data/questCatalogData';
import {
  BroadCategoryPillar,
  FFXIVTitle,
  TitleExpansion,
  fetchMasterTitleCatalog,
  getTitleCharacterProfileKey,
  loadCachedTitleCatalog,
  loadTitleUserTrackingState,
  resolveBroadCategoryPillar,
  resolveVerifiedEquippedTitle,
  saveTitleUserTrackingState,
} from '../services/titleService';
import {
  AchievementUserTrackingState,
  FFXIVAchievement,
  fetchMasterAchievementCatalog,
  loadAchievementUserTrackingState,
  loadCachedAchievementCatalog,
  saveAchievementUserTrackingState,
} from '../services/achievementService';
import {
  fetchQuestDetails,
  getCachedQuestDetails,
  resolveQuestRewardItemAndSlot,
} from '../services/questDetailService';
import { getItemLocations, getLocationBadgeStyle } from '../utils/locationHelper';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import type { AppTabId } from './SideNav';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

export type InspectedHonorTarget =
  | { kind: 'title'; title: FFXIVTitle }
  | { kind: 'achievement'; achievement: FFXIVAchievement };

interface TitleAchievementDetailModalProps {
  target: InspectedHonorTarget | null;
  character?: LodestoneCharacter;
  syncedUnlocks?: SyncedCharacterUnlocks;
  inventory: InventorySlot[];
  questByNormalizedNameMap: Map<string, QuestCatalogEntry[]>;
  completedQuestSet: Set<number>;
  starSyncNonce?: number;
  onStarChanged?: () => void;
  onClose: () => void;
  onInspectTarget: (next: InspectedHonorTarget) => void;
  onSelectQuest: (quest: QuestCatalogEntry) => void;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onJumpToTitle?: (titleName: string) => void;
  activeSectionTab?: AppTabId;
  isDarkMode?: boolean;
}

const EXPANSION_BADGE_CLASS: Record<TitleExpansion, string> = {
  Dawntrail: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  Endwalker: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  Shadowbringers: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  Stormblood: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  Heavensward: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
  'A Realm Reborn': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  'General & Legacy': 'bg-slate-500/15 text-slate-300 border-slate-600/45',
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

export function normalizeQuestLookupName(raw: string): string {
  return (raw || '')
    .replace(/[\uE000-\uF8FF]/g, '') // Strip private-use FFXIV glyphs
    .replace(/[“”"「」『』]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function findMatchingQuestsInText(
  text: string,
  preferredExpansion: string,
  questByNormalizedNameMap: Map<string, QuestCatalogEntry[]>
): QuestCatalogEntry[] {
  if (!text || questByNormalizedNameMap.size === 0) return [];

  const candidates: string[] = [];
  const patterns = [
    /“([^”]{2,110})”/g,
    /"([^"]{2,110})"/g,
    /「([^」]{2,110})」/g,
    /(?:Complete|Completing)\s+(?:the\s+)?(?:(?:main scenario|side|feature|chronicle|role|tribal|allied society|class|job|delivery|custom delivery)\s+)?quests?\s+([A-Z0-9][^.,;\n]{2,80})/gi,
  ];

  for (const regex of patterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match[1]) candidates.push(match[1]);
    }
  }

  const seenIds = new Set<number>();
  const matched: QuestCatalogEntry[] = [];

  for (const rawCandidate of candidates) {
    const normalized = normalizeQuestLookupName(rawCandidate);
    const stripped = normalizeQuestLookupName(rawCandidate.replace(/[.,;:!?]+$/g, ''));
    const list =
      questByNormalizedNameMap.get(normalized) ||
      (stripped && stripped !== normalized ? questByNormalizedNameMap.get(stripped) : undefined);

    if (!list || list.length === 0) continue;

    // Prefer an entry matching the achievement/title expansion when multiple quests share a name
    const preferred =
      list.find((q) => q.expansion === preferredExpansion) || list[0];
    if (!seenIds.has(preferred.id)) {
      seenIds.add(preferred.id);
      matched.push(preferred);
    }
  }

  return matched;
}

export const TitleAchievementDetailModal: React.FC<TitleAchievementDetailModalProps> = ({
  target,
  character,
  syncedUnlocks,
  inventory,
  questByNormalizedNameMap,
  completedQuestSet,
  starSyncNonce = 0,
  onStarChanged,
  onClose,
  onInspectTarget,
  onSelectQuest,
  onSelectItem,
  onJumpToTitle,
  activeSectionTab,
  isDarkMode = true,
}) => {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [hoveredReward, setHoveredReward] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);
  const [localStarTick, setLocalStarTick] = useState(0);

  const [fetchedTitles, setFetchedTitles] = useState<FFXIVTitle[] | null>(null);
  const [fetchedAchievements, setFetchedAchievements] = useState<FFXIVAchievement[] | null>(null);
  const questPrewarmTimerRef = useRef<number | null>(null);

  const cachedTitles = useMemo(
    () => fetchedTitles ?? loadCachedTitleCatalog()?.titles ?? [],
    [fetchedTitles, target]
  );
  const cachedAchievements = useMemo(
    () => fetchedAchievements ?? loadCachedAchievementCatalog()?.achievements ?? [],
    [fetchedAchievements, target]
  );

  const profileKey = useMemo(() => getTitleCharacterProfileKey(character), [character]);

  // Reset scroll and hover tooltip when target changes
  useEffect(() => {
    setHoveredReward(null);
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
    if (questPrewarmTimerRef.current !== null) {
      window.clearTimeout(questPrewarmTimerRef.current);
      questPrewarmTimerRef.current = null;
    }
  }, [target]);

  useEffect(() => {
    return () => {
      if (questPrewarmTimerRef.current !== null) {
        window.clearTimeout(questPrewarmTimerRef.current);
      }
    };
  }, []);

  // Lazy-load missing cross-reference catalog only when needed for linking
  useEffect(() => {
    if (!target) return;
    let cancelled = false;

    if (target.kind === 'title' && target.title.achievementId && cachedAchievements.length === 0) {
      fetchMasterAchievementCatalog()
        .then((res) => {
          if (!cancelled && res.achievements.length > 0) {
            setFetchedAchievements(res.achievements);
          }
        })
        .catch(() => {
          // Non-fatal: modal still displays title's embedded achievement name & points
        });
    } else if (
      target.kind === 'achievement' &&
      target.achievement.rewardType === 'title' &&
      cachedTitles.length === 0
    ) {
      fetchMasterTitleCatalog()
        .then((res) => {
          if (!cancelled && res.titles.length > 0) {
            setFetchedTitles(res.titles);
          }
        })
        .catch(() => {
          // Non-fatal: modal still displays rewardTitleName
        });
    }

    return () => {
      cancelled = true;
    };
  }, [target, cachedAchievements.length, cachedTitles.length]);

  // Escape closes only when no higher stacked modal is open
  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (
          document.getElementById('item-utility-modal') ||
          document.getElementById('quest-details-modal')
        ) {
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, onClose]);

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

  const titleUserState = useMemo(
    () => loadTitleUserTrackingState(profileKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profileKey, starSyncNonce, localStarTick, target]
  );

  const achievementUserState = useMemo(
    () => loadAchievementUserTrackingState(profileKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profileKey, starSyncNonce, localStarTick, target]
  );

  const equippedResolution = useMemo(
    () =>
      resolveVerifiedEquippedTitle({
        syncedActiveTitleId: syncedUnlocks?.activeTitleId,
        characterActiveTitleId: character?.activeTitleId,
        characterTitle: character?.title,
        ffxivCollectActiveTitleId: titleUserState.ffxivCollectActiveTitleId,
        ffxivCollectActiveTitleName: titleUserState.ffxivCollectActiveTitleName,
        freeCompany: character?.freeCompany,
        companyTag: character?.companyTag,
        titles: cachedTitles,
      }),
    [
      syncedUnlocks?.activeTitleId,
      character?.activeTitleId,
      character?.title,
      character?.freeCompany,
      character?.companyTag,
      titleUserState.ffxivCollectActiveTitleId,
      titleUserState.ffxivCollectActiveTitleName,
      cachedTitles,
    ]
  );

  const unlockedTitleSet = useMemo(() => {
    const set = new Set<number>([
      ...(syncedUnlocks?.unlockedTitleIds || []),
      ...(titleUserState.ffxivCollectUnlockedIds || []),
    ]);
    if (equippedResolution.activeTitleId > 0) {
      set.add(equippedResolution.activeTitleId);
    }
    if (character?.activeTitleId && character.activeTitleId > 0) {
      set.add(character.activeTitleId);
    }
    return set;
  }, [
    syncedUnlocks?.unlockedTitleIds,
    titleUserState.ffxivCollectUnlockedIds,
    equippedResolution.activeTitleId,
    character?.activeTitleId,
  ]);

  const unlockedAchievementSet = useMemo(() => {
    const set = new Set<number>([
      ...(syncedUnlocks?.unlockedAchievementIds || []),
      ...(achievementUserState.ffxivCollectUnlockedIds || []),
    ]);
    if (unlockedTitleSet.size > 0) {
      for (const t of cachedTitles) {
        if (unlockedTitleSet.has(t.id) && t.achievementId && t.achievementId > 0) {
          set.add(t.achievementId);
        }
      }
      for (const a of cachedAchievements) {
        if (a.rewardTitleId && unlockedTitleSet.has(a.rewardTitleId)) {
          set.add(a.id);
        }
      }
    }
    return set;
  }, [
    syncedUnlocks?.unlockedAchievementIds,
    achievementUserState.ffxivCollectUnlockedIds,
    unlockedTitleSet,
    cachedTitles,
    cachedAchievements,
  ]);

  const linkedAchievement = useMemo(() => {
    if (!target || target.kind !== 'title' || !target.title.achievementId) return null;
    return cachedAchievements.find((a) => a.id === target.title.achievementId) || null;
  }, [target, cachedAchievements]);

  const linkedRewardTitle = useMemo(() => {
    if (!target || target.kind !== 'achievement' || target.achievement.rewardType !== 'title') {
      return null;
    }
    const ach = target.achievement;
    if (ach.rewardTitleId) {
      const byId = cachedTitles.find((t) => t.id === ach.rewardTitleId);
      if (byId) return byId;
    }
    const byAchId = cachedTitles.find((t) => t.achievementId === ach.id);
    if (byAchId) return byAchId;
    if (ach.rewardTitleName) {
      const lower = ach.rewardTitleName.trim().toLowerCase();
      return (
        cachedTitles.find(
          (t) =>
            t.name.trim().toLowerCase() === lower ||
            t.femaleName.trim().toLowerCase() === lower
        ) || null
      );
    }
    return null;
  }, [target, cachedTitles]);

  const resolvedItemReward = useMemo(() => {
    if (
      !target ||
      target.kind !== 'achievement' ||
      target.achievement.rewardType !== 'item' ||
      !target.achievement.rewardItemName
    ) {
      return null;
    }
    return resolveQuestRewardItemAndSlot(
      {
        name: target.achievement.rewardItemName,
        questName: target.achievement.name,
      },
      inventory
    );
  }, [target, inventory]);

  const rewardItemLocations = useMemo(() => {
    if (!resolvedItemReward) return [];
    return getItemLocations(
      inventory,
      resolvedItemReward.item.id,
      resolvedItemReward.item.name
    );
  }, [inventory, resolvedItemReward]);

  const prerequisiteQuests = useMemo(() => {
    if (!target) return [];
    const text =
      target.kind === 'title'
        ? target.title.unlockRequirement || linkedAchievement?.description || ''
        : target.achievement.description || '';
    const expansion =
      target.kind === 'title' ? target.title.expansion : target.achievement.expansion;
    return findMatchingQuestsInText(text, expansion, questByNormalizedNameMap);
  }, [target, linkedAchievement, questByNormalizedNameMap]);

  const scheduleQuestPrewarm = (quest: QuestCatalogEntry) => {
    if (getCachedQuestDetails(quest.id)) return;
    if (questPrewarmTimerRef.current !== null) {
      window.clearTimeout(questPrewarmTimerRef.current);
    }
    questPrewarmTimerRef.current = window.setTimeout(() => {
      fetchQuestDetails(quest).catch(() => {});
    }, 65);
  };

  const cancelQuestPrewarm = () => {
    if (questPrewarmTimerRef.current !== null) {
      window.clearTimeout(questPrewarmTimerRef.current);
      questPrewarmTimerRef.current = null;
    }
  };

  if (!target || typeof document === 'undefined') return null;

  const isTitle = target.kind === 'title';
  const titleObj = isTitle ? target.title : null;
  const achObj = !isTitle ? target.achievement : null;

  const isEquipped = Boolean(
    titleObj &&
      equippedResolution.activeTitleId > 0 &&
      titleObj.id === equippedResolution.activeTitleId
  );

  const isUnlocked = titleObj
    ? unlockedTitleSet.has(titleObj.id)
    : achObj
    ? unlockedAchievementSet.has(achObj.id) ||
      Boolean(achObj.rewardTitleId && unlockedTitleSet.has(achObj.rewardTitleId))
    : false;

  const isStarred = titleObj
    ? titleUserState.starredIds.includes(titleObj.id)
    : achObj
    ? achievementUserState.starredIds.includes(achObj.id)
    : false;

  const handleToggleStar = () => {
    if (titleObj) {
      const nextStars = new Set(titleUserState.starredIds);
      if (nextStars.has(titleObj.id)) {
        nextStars.delete(titleObj.id);
      } else {
        nextStars.add(titleObj.id);
      }
      saveTitleUserTrackingState(profileKey, {
        ...titleUserState,
        starredIds: Array.from(nextStars),
      });
    } else if (achObj) {
      const nextStars = new Set(achievementUserState.starredIds);
      if (nextStars.has(achObj.id)) {
        nextStars.delete(achObj.id);
      } else {
        nextStars.add(achObj.id);
      }
      const nextState: AchievementUserTrackingState = {
        ...achievementUserState,
        starredIds: Array.from(nextStars),
      };
      saveAchievementUserTrackingState(profileKey, nextState);
    }
    setLocalStarTick((t) => t + 1);
    onStarChanged?.();
  };

  const displayName = titleObj ? titleObj.name : achObj?.name || '';
  const hasGenderVariant = Boolean(
    titleObj && titleObj.femaleName && titleObj.femaleName !== titleObj.name
  );
  const iconUrl = titleObj ? titleObj.icon : achObj?.icon || '';
  const expansion: TitleExpansion = titleObj
    ? titleObj.expansion
    : achObj?.expansion || 'General & Legacy';
  const patch = titleObj ? titleObj.patch : achObj?.patch || '—';
  const rarityLabel = titleObj ? titleObj.rarityLabel : achObj?.rarityLabel || '—';
  const rarityPercent = titleObj ? titleObj.rarityPercent : achObj?.rarityPercent ?? null;
  const points = titleObj ? titleObj.achievementPoints ?? 0 : achObj?.points ?? 0;

  const rawType = titleObj ? titleObj.achievementType : achObj?.typeName || '';
  const rawSubCategory = titleObj
    ? titleObj.achievementCategory || titleObj.category
    : achObj?.categoryName || '';
  const broadCategory = resolveBroadCategoryPillar(
    rawType,
    titleObj ? titleObj.category : null
  );
  const subCategoryLabel =
    rawSubCategory && rawSubCategory.toLowerCase() !== broadCategory.toLowerCase()
      ? rawSubCategory
      : rawType && rawType.toLowerCase() !== broadCategory.toLowerCase()
      ? rawType
      : '';

  const fullDescription = titleObj
    ? titleObj.unlockRequirement || linkedAchievement?.description || 'Unlock details unavailable.'
    : achObj?.description || 'Unlock details unavailable.';

  const isUltraRare = rarityPercent !== null && rarityPercent > 0 && rarityPercent <= 2.0;

  const modalGlow = getTabModalGlowPreset(activeSectionTab ?? 'titles');

  return createPortal(
    <div
      id="title-achievement-detail-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="honor-detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-2xl pointer-events-none">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${modalGlow.radialBgClass}`}
        />
        <div
          className={`pointer-events-auto relative z-10 w-full max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border bg-[#0B101B] text-slate-100 ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`}
        >
          {/* Sticky Section-Tinted Header */}
          <div
            className={`sticky top-0 z-10 shrink-0 px-5 py-4 sm:px-6 sm:py-5 border-b ${modalGlow.headerBgClass} ${modalGlow.headerBorderClass}`}
          >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              {/* Large Icon Container */}
              <div className="w-12 h-12 rounded-xl bg-[#070A12] border border-orange-500/35 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                {iconUrl ? (
                  <img
                    src={iconUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain"
                  />
                ) : isTitle ? (
                  <Crown className="w-5 h-5 text-orange-400" />
                ) : (
                  <Trophy className="w-5 h-5 text-orange-400" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                {/* Metadata Badges Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-orange-500/40 bg-orange-500/15 text-[11px] font-semibold text-orange-300">
                    {isTitle ? (
                      <Crown className="w-3 h-3 text-orange-400" />
                    ) : (
                      <Trophy className="w-3 h-3 text-orange-400" />
                    )}
                    <span>{isTitle ? 'Title' : 'Achievement'}</span>
                  </span>

                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${BROAD_CATEGORY_BADGE_CLASS[broadCategory]}`}
                  >
                    {broadCategory}
                  </span>

                  {subCategoryLabel && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-slate-700/80 bg-[#070A12] text-[11px] font-medium text-slate-300">
                      {subCategoryLabel}
                    </span>
                  )}

                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${EXPANSION_BADGE_CLASS[expansion]}`}
                  >
                    {expansion}
                  </span>

                  <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-slate-800 bg-[#070A12] text-[11px] font-mono tabular-nums text-slate-300">
                    Patch {patch}
                  </span>
                </div>

                {/* Title / Achievement Name & Equipped Indicator */}
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="honor-detail-modal-title"
                    className="text-lg sm:text-xl font-bold leading-snug tracking-tight text-white break-words"
                  >
                    {displayName}
                  </h2>
                  {isEquipped && (
                    <span className="px-2 py-0.5 rounded-md bg-orange-500/20 border border-orange-500/50 text-[11px] font-bold text-orange-300">
                      Equipped
                    </span>
                  )}
                </div>

                {/* Masculine / Feminine Variants (when distinct) */}
                {hasGenderVariant && titleObj && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="text-sky-400 font-semibold">♂ Masculine:</span>
                      <span className="font-medium text-white">{titleObj.name}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="text-rose-300 font-semibold">♀ Feminine:</span>
                      <span className="font-medium text-white">{titleObj.femaleName}</span>
                    </span>
                  </div>
                )}

                {/* Points & Global Rarity Row */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {points > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-950/50 border border-orange-500/35 font-mono tabular-nums font-semibold text-orange-300">
                      <Award className="w-3 h-3 text-orange-400" />
                      <span>{points} pts</span>
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono tabular-nums ${
                      isUltraRare
                        ? 'bg-purple-500/15 border-purple-400/45 text-purple-200 font-semibold'
                        : 'bg-[#070A12] border-slate-800 text-slate-300'
                    }`}
                    title="Global FFXIV Collect ownership percentage"
                  >
                    <Globe className="w-3 h-3 text-orange-400" />
                    <span>{rarityLabel} owned globally</span>
                  </span>
                  {titleObj && (
                    <span className="px-2 py-0.5 rounded-md bg-[#070A12] border border-slate-800 text-[11px] text-slate-400">
                      {titleObj.isPrefix ? 'Prefix Title' : 'Suffix Title'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right Header Controls: Static Read-Only Sync Badge, Chase Star, Close */}
            <div className="flex items-center gap-2 shrink-0">
              <span
                title="Unlock state is synced automatically from Dalamud Relay & FFXIV Collect"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold select-none ${
                  isUnlocked
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-[#070A12] border-slate-800 text-slate-400'
                }`}
              >
                {isUnlocked ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{isUnlocked ? 'Unlocked' : 'Locked'}</span>
              </span>

              <button
                type="button"
                onClick={handleToggleStar}
                title={isStarred ? 'Remove from Starred Chase' : 'Star as Chase target'}
                aria-label={
                  isStarred ? `Unstar ${displayName}` : `Star ${displayName} as chase target`
                }
                aria-pressed={isStarred}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  isStarred
                    ? 'bg-orange-500/20 border-orange-500/50 text-orange-300'
                    : 'bg-[#070A12] border-slate-800 text-slate-400 hover:text-orange-300 hover:border-orange-500/40'
                }`}
              >
                <Star className={`w-4 h-4 ${isStarred ? 'fill-orange-400' : ''}`} />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspection modal"
                className="p-1.5 rounded-lg border border-slate-800 bg-[#070A12] text-slate-400 hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div
          ref={bodyRef}
          className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5 bg-[#0B101B]"
        >
          {/* Full Untruncated Unlock Requirement */}
          <section className="rounded-xl border border-orange-500/25 bg-[#070A12] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                {isTitle ? 'Unlock Requirement' : 'Achievement Requirement'}
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                ID #{titleObj ? titleObj.id : achObj?.id}
              </span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
              {fullDescription}
            </p>
          </section>

          {/* Linked Achievement Details (when viewing a Title) */}
          {titleObj && titleObj.achievementName && (
            <section className="rounded-xl border border-slate-800/90 bg-[#0d121f] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-orange-400 shrink-0" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                    Linked Achievement
                  </h3>
                </div>
                {typeof titleObj.achievementPoints === 'number' &&
                  titleObj.achievementPoints > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-orange-500/15 border border-orange-500/35 text-[11px] font-mono tabular-nums font-bold text-orange-300">
                      +{titleObj.achievementPoints} pts
                    </span>
                  )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-bold text-white break-words">
                    {titleObj.achievementName}
                  </div>
                  <div className="text-xs text-slate-400">
                    {titleObj.achievementCategory &&
                    titleObj.achievementCategory !== titleObj.achievementType
                      ? `${titleObj.achievementType} · ${titleObj.achievementCategory}`
                      : titleObj.achievementType || broadCategory}
                  </div>
                </div>

                {linkedAchievement && (
                  <button
                    type="button"
                    onClick={() =>
                      onInspectTarget({ kind: 'achievement', achievement: linkedAchievement })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/45 text-xs font-semibold text-orange-200 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                  >
                    <span>Inspect Achievement</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Linked Title Reward (when viewing an Achievement that grants a Title) */}
          {achObj && achObj.rewardType === 'title' && achObj.rewardTitleName && (
            <section className="rounded-xl border border-orange-500/30 bg-[#140e0a] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-orange-400 shrink-0" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                  Unlocked Title Reward
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-bold text-orange-200 break-words">
                    {achObj.rewardTitleName}
                  </div>
                  {achObj.rewardTitleFemaleName &&
                    achObj.rewardTitleFemaleName !== achObj.rewardTitleName && (
                      <div className="text-xs text-slate-300">
                        <span className="text-rose-300 font-semibold">♀ Feminine: </span>
                        <span>{achObj.rewardTitleFemaleName}</span>
                      </div>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {linkedRewardTitle && (
                    <button
                      type="button"
                      onClick={() =>
                        onInspectTarget({ kind: 'title', title: linkedRewardTitle })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/45 text-xs font-semibold text-orange-200 transition-colors cursor-pointer"
                    >
                      <Crown className="w-3.5 h-3.5 text-orange-400" />
                      <span>Inspect Title</span>
                    </button>
                  )}
                  {onJumpToTitle && (
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToTitle(achObj.rewardTitleName!);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#070A12] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      <span>View in Titles</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Item / Collectible Reward (when viewing an Achievement with an Item reward) */}
          {achObj && achObj.rewardType === 'item' && achObj.rewardItemName && resolvedItemReward && (
            <section className="rounded-xl border border-orange-500/30 bg-[#110e16] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-orange-400 shrink-0" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                    Item / Collectible Reward
                  </h3>
                </div>
                {achObj.rewardCollectibleLabel && (
                  <span className="px-2 py-0.5 rounded-md bg-orange-500/15 border border-orange-500/35 text-[11px] font-semibold text-orange-300">
                    {achObj.rewardCollectibleLabel}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onSelectItem(
                    resolvedItemReward.item,
                    resolvedItemReward.matchedInventorySlot
                  )
                }
                onMouseEnter={(e) =>
                  setHoveredReward({
                    slot: resolvedItemReward.tooltipSlot,
                    rect: e.currentTarget.getBoundingClientRect(),
                  })
                }
                onMouseLeave={() => setHoveredReward(null)}
                className="w-full text-left rounded-xl border border-orange-500/35 bg-[#070A12] hover:bg-[#131826] hover:border-orange-400/65 p-3 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <FFXIVItemIcon
                    icon={resolvedItemReward.item.icon}
                    name={resolvedItemReward.item.name}
                    itemId={resolvedItemReward.item.id}
                    category={resolvedItemReward.item.category}
                    sizeClassName="w-10 h-10"
                    roundedClassName="rounded-lg"
                    showHQBadge={false}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm font-bold text-orange-200 truncate">
                      {achObj.rewardItemName}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {resolvedItemReward.ownedQty > 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-mono tabular-nums font-semibold">
                          <PackageCheck className="w-3 h-3" />
                          <span>Owned: {resolvedItemReward.ownedQty}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          Click to inspect item &amp; acquisition details
                        </span>
                      )}
                      {rewardItemLocations.slice(0, 2).map((loc) => (
                        <span
                          key={loc.location}
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${getLocationBadgeStyle(
                            loc.location,
                            Boolean(loc.isRetainer),
                            isDarkMode
                          )}`}
                        >
                          {loc.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 text-orange-400 shrink-0" />
              </button>
            </section>
          )}

          {/* Prerequisite Quest Links (matched from description/unlock requirement) */}
          {prerequisiteQuests.length > 0 && (
            <section className="rounded-xl border border-slate-800/90 bg-[#0d121f] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-orange-400 shrink-0" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                  Referenced {prerequisiteQuests.length === 1 ? 'Quest' : 'Quests'}
                </h3>
              </div>

              <div className="space-y-2">
                {prerequisiteQuests.map((quest) => {
                  const questDone = completedQuestSet.has(quest.id);
                  const isMsq = quest.category === 'msq';
                  const isBlue = !isMsq && quest.isFeatureUnlock;
                  const typeLabel = isMsq
                    ? 'Main Scenario'
                    : isBlue
                    ? 'Feature Unlock'
                    : QUEST_CATEGORY_LABELS[quest.category];

                  return (
                    <button
                      key={quest.id}
                      type="button"
                      onMouseEnter={() => scheduleQuestPrewarm(quest)}
                      onMouseLeave={cancelQuestPrewarm}
                      onClick={() => onSelectQuest(quest)}
                      className="w-full text-left rounded-xl border border-slate-800 bg-[#070A12] hover:bg-[#111727] hover:border-orange-500/45 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {questDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-100 truncate">
                            {quest.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 mt-0.5">
                            <span
                              className={
                                isMsq
                                  ? 'text-rose-300 font-medium'
                                  : isBlue
                                  ? 'text-sky-300 font-medium'
                                  : 'text-amber-300 font-medium'
                              }
                            >
                              {typeLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">Lv. {quest.level}</span>
                            <span aria-hidden="true">·</span>
                            <span>{quest.startZone || quest.zone}</span>
                          </div>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-300 shrink-0">
                        <span>Quest Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
        </div>
      </div>

      {hoveredReward && (
        <ItemHoverTooltip
          slot={hoveredReward.slot}
          anchorRect={hoveredReward.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>,
    document.body
  );
};
