import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CloudSun,
  Coins,
  Compass,
  MapPin,
  Music,
  Orbit,
  Palmtree,
  PawPrint,
  Rocket,
  Scissors,
  Search,
  Shield,
  Shirt,
  Sofa,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { SyncedCurrencyBalances } from '../utils/currencyTracker';
import { ExpansionName } from '../data/relicSeriesData';
import {
  DOH_DOL_JOBS,
  DOH_DOL_RELIC_SERIES,
  DohDolRelicSeriesDefinition,
} from '../data/completionistMatrixData';
import { detectDohDolRelicTools } from '../utils/completionistProgressManager';
import { buildIconLoadOrder } from '../utils/iconUrlResolver';
import {
  COSMIC_COLLECTIBLES,
  COSMIC_ZONES,
  CosmicCollectibleCategory,
  LifestyleSubTab,
  SANCTUARY_COWRIE_COLLECTIBLES,
  SANCTUARY_FACILITIES,
  SANCTUARY_MAX_RANK,
  SANCTUARY_RANK_MILESTONES,
  SANCTUARY_RARE_ANIMALS,
  SanctuaryAnimalCategory,
  SanctuaryCollectibleCategory,
  buildUnlockedAndOwnedNameSets,
  getCurrentEorzeanTime,
  isAnimalTimeWindowActive,
  resolveCollectibleOwnership,
  resolveSyncedCurrencyBalance,
} from '../data/lifestyleProgressionData';
import { PageHeader } from './PageHeader';
import { ADVENTURER_PLATE_CLASSES, GildedTopHairline } from './AdventurerPlatePrimitives';
import { ThemedSelect } from './ThemedSelect';

const CURRENCY_ICON_IDS = {
  seafarersCowrie: 65096, // Item #37549 Seafarer's Cowrie
  cosmocredit: 65112, // Item #45690 Cosmocredit
  lunarCredit: 65126, // Item #45691 Lunar Credit
} as const;

interface XivIconProps {
  iconId: number;
  alt: string;
  sizeClassName?: string;
  imgClassName?: string;
  fallback: React.ReactNode;
}

const XivIcon: React.FC<XivIconProps> = React.memo(
  ({
    iconId,
    alt,
    sizeClassName = 'w-6 h-6',
    imgClassName = 'object-contain',
    fallback,
  }) => {
    const candidates = useMemo(() => buildIconLoadOrder(iconId), [iconId]);
    const [idx, setIdx] = useState(0);

    useEffect(() => {
      setIdx(0);
    }, [iconId]);

    const src = candidates[idx];
    if (!src) {
      return <>{fallback}</>;
    }

    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`${sizeClassName} ${imgClassName} block select-none`}
        onError={() => setIdx((prev) => prev + 1)}
      />
    );
  }
);
XivIcon.displayName = 'XivIcon';

function getCollectibleFallbackIcon(
  category: SanctuaryCollectibleCategory | CosmicCollectibleCategory
): React.ReactNode {
  const cls = 'w-7 h-7 text-pink-400/70';
  switch (category) {
    case 'Orchestrion':
      return <Music className={cls} />;
    case 'Hairstyle':
      return <Scissors className={cls} />;
    case 'Barding':
      return <Shield className={cls} />;
    case 'Glamour':
      return <Shirt className={cls} />;
    case 'Furnishing':
      return <Sofa className={cls} />;
    case 'Accessory':
      return <Sparkles className={cls} />;
    case 'Mount':
    case 'Minion':
    default:
      return <PawPrint className={cls} />;
  }
}

interface LifestyleProgressionViewProps {
  inventory: InventorySlot[];
  character?: LodestoneCharacter | null;
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  syncedCurrencies?: SyncedCurrencyBalances;
  onJumpToRelicSeries?: (seriesId: string, expansion?: ExpansionName) => void;
  isDarkMode?: boolean;
}

const OWNERSHIP_BADGE_META = {
  unlocked: {
    label: 'Unlocked',
    dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45',
    light: 'bg-emerald-50 text-emerald-700 border-emerald-300',
  },
  in_bag: {
    label: 'Owned (Bag)',
    dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45',
    light: 'bg-emerald-50 text-emerald-700 border-emerald-300',
  },
  manual: {
    label: 'Owned',
    dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/45',
    light: 'bg-emerald-50 text-emerald-700 border-emerald-300',
  },
  pending: {
    label: 'Pending',
    dark: 'bg-slate-800/70 text-slate-400 border-slate-700/70',
    light: 'bg-slate-100 text-slate-500 border-slate-200',
  },
} as const;

const FACILITY_GROUP_LABEL: Record<string, string> = {
  core: 'Core Estate & Plots',
  workshop: 'Workshops (Handicrafts)',
  granary: 'Granaries (Expeditions)',
  landmark: 'Landmark Plots',
};

function normalizeAnimalSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export const LifestyleProgressionView: React.FC<LifestyleProgressionViewProps> = ({
  inventory,
  syncedUnlocks,
  syncedCurrencies,
  onJumpToRelicSeries,
  isDarkMode = true,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<LifestyleSubTab>(() => {
    try {
      const saved = window.localStorage.getItem('eorzea_lifestyle_subtab_v1');
      return saved === 'cosmic' ? 'cosmic' : 'sanctuary';
    } catch {
      return 'sanctuary';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('eorzea_lifestyle_subtab_v1', activeSubTab);
    } catch {
      // Ignore storage errors
    }
  }, [activeSubTab]);

  const islandData = syncedUnlocks?.lifestyleProgression?.islandSanctuary;
  const cosmicData = syncedUnlocks?.lifestyleProgression?.cosmicExploration;
  const hasSanctuaryData = Boolean(islandData?.snapshotCaptured);
  const sanctuaryRank =
    hasSanctuaryData && typeof islandData?.sanctuaryRank === 'number'
      ? Math.min(SANCTUARY_MAX_RANK, Math.max(1, Math.floor(islandData.sanctuaryRank)))
      : null;
  const sanctuaryFacilityTiers = islandData?.facilityTiers || {};

  const cosmicZoneStages = cosmicData?.zoneStages || {};
  const hasCosmicStages = Object.keys(cosmicZoneStages).length > 0;

  const cosmicSeries: DohDolRelicSeriesDefinition | undefined = useMemo(
    () => DOH_DOL_RELIC_SERIES.find((s) => s.id === 'dt-cosmic'),
    []
  );

  // Tool detection from bags, armory, retainers, and equipped gear
  const detectedDohDolBySeries = useMemo(() => detectDohDolRelicTools(inventory), [inventory]);

  // Eorzean Time clock (ticks every 5 seconds)
  const [etSnapshot, setEtSnapshot] = useState(() => getCurrentEorzeanTime());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setEtSnapshot(getCurrentEorzeanTime());
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  // Unlock & bag name/ID indexes
  const { unlockedNames, unlockedIds, bagOwnedNames } = useMemo(
    () => buildUnlockedAndOwnedNameSets(inventory, syncedUnlocks),
    [inventory, syncedUnlocks]
  );

  const caughtAnimalSet = useMemo(() => {
    const set = new Set<string>();
    if (Array.isArray(islandData?.caughtAnimalIds)) {
      for (const rawId of islandData.caughtAnimalIds) {
        if (!rawId) continue;
        set.add(rawId);
        set.add(normalizeAnimalSlug(rawId));
      }
    }
    return set;
  }, [islandData?.caughtAnimalIds]);

  // Currencies
  const cowrieBalanceInfo = useMemo(() => {
    const resolved = resolveSyncedCurrencyBalance(syncedCurrencies, inventory, [
      'seafarers_cowrie',
      'seafarer_cowrie',
      'seafarerscowrie',
      'seafarercowrie',
    ]);
    if (resolved.amount !== null) return resolved;
    if (
      typeof islandData?.seafarersCowries === 'number' &&
      Number.isFinite(islandData.seafarersCowries)
    ) {
      return { amount: Math.floor(islandData.seafarersCowries), source: 'synced' as const };
    }
    return resolved;
  }, [syncedCurrencies, inventory, islandData?.seafarersCowries]);

  const lunarBalanceInfo = useMemo(() => {
    const resolved = resolveSyncedCurrencyBalance(syncedCurrencies, inventory, [
      'lunar_credit',
      'lunar_credits',
      'lunarcredit',
    ]);
    if (resolved.amount !== null) return resolved;
    if (
      typeof cosmicData?.lunarCredits === 'number' &&
      Number.isFinite(cosmicData.lunarCredits)
    ) {
      return { amount: Math.floor(cosmicData.lunarCredits), source: 'synced' as const };
    }
    return resolved;
  }, [syncedCurrencies, inventory, cosmicData?.lunarCredits]);

  const cosmoCreditBalanceInfo = useMemo(() => {
    const resolved = resolveSyncedCurrencyBalance(syncedCurrencies, inventory, [
      'cosmocredit',
      'cosmocredits',
    ]);
    if (resolved.amount !== null) return resolved;
    if (
      typeof cosmicData?.cosmocredits === 'number' &&
      Number.isFinite(cosmicData.cosmocredits)
    ) {
      return { amount: Math.floor(cosmicData.cosmocredits), source: 'synced' as const };
    }
    return resolved;
  }, [syncedCurrencies, inventory, cosmicData?.cosmocredits]);

  const displayCowries = cowrieBalanceInfo.amount;
  const displayLunarCredits = lunarBalanceInfo.amount;
  const displayCosmocredits = cosmoCreditBalanceInfo.amount;

  // Filters: Island Sanctuary
  const [animalSearch, setAnimalSearch] = useState('');
  const [animalStatusFilter, setAnimalStatusFilter] = useState<'all' | 'caught' | 'pending' | 'active'>('all');
  const [animalTypeFilter, setAnimalTypeFilter] = useState<'all' | SanctuaryAnimalCategory>('all');
  const [sanctuaryCollectibleSearch, setSanctuaryCollectibleSearch] = useState('');
  const [sanctuaryCollectibleCat, setSanctuaryCollectibleCat] = useState<'all' | SanctuaryCollectibleCategory>('all');
  const [sanctuaryCollectibleStatus, setSanctuaryCollectibleStatus] = useState<'all' | 'owned' | 'pending'>('all');

  // Filters: Cosmic Exploration
  const [cosmicCollectibleSearch, setCosmicCollectibleSearch] = useState('');
  const [cosmicCollectibleSource, setCosmicCollectibleSource] = useState<'all' | 'Lunar Credits' | 'Cosmocredits' | 'Cosmic Score'>('all');
  const [cosmicCollectibleCat, setCosmicCollectibleCat] = useState<'all' | CosmicCollectibleCategory>('all');
  const [cosmicCollectibleStatus, setCosmicCollectibleStatus] = useState<'all' | 'owned' | 'pending'>('all');

  // Derived summaries
  const facilitySummary = useMemo(() => {
    let totalCurrent = 0;
    let totalMax = 0;
    for (const f of SANCTUARY_FACILITIES) {
      const tier = hasSanctuaryData
        ? Math.min(f.maxTier, Math.max(0, Number(sanctuaryFacilityTiers[f.id] ?? 0)))
        : 0;
      totalCurrent += tier;
      totalMax += f.maxTier;
    }
    return {
      totalCurrent,
      totalMax,
      percent: totalMax > 0 ? Math.round((totalCurrent / totalMax) * 100) : 0,
    };
  }, [hasSanctuaryData, sanctuaryFacilityTiers]);

  const sanctuaryCollectibleRows = useMemo(() => {
    return SANCTUARY_COWRIE_COLLECTIBLES.map((item) => ({
      item,
      ownership: resolveCollectibleOwnership(
        item,
        unlockedNames,
        bagOwnedNames,
        undefined,
        unlockedIds
      ),
    }));
  }, [unlockedNames, unlockedIds, bagOwnedNames]);

  const sanctuaryCollectiblesOwnedCount = useMemo(
    () => sanctuaryCollectibleRows.filter((r) => r.ownership !== 'pending').length,
    [sanctuaryCollectibleRows]
  );

  const cosmicCollectibleRows = useMemo(() => {
    return COSMIC_COLLECTIBLES.map((item) => ({
      item,
      ownership: resolveCollectibleOwnership(
        item,
        unlockedNames,
        bagOwnedNames,
        undefined,
        unlockedIds
      ),
    }));
  }, [unlockedNames, unlockedIds, bagOwnedNames]);

  const cosmicCollectiblesOwnedCount = useMemo(
    () => cosmicCollectibleRows.filter((r) => r.ownership !== 'pending').length,
    [cosmicCollectibleRows]
  );

  const cosmicToolSummary = useMemo(() => {
    if (!cosmicSeries) {
      return { completedJobs: 0, inProgressJobs: 0, totalUnitsDone: 0, totalUnitsMax: 0, percent: 0 };
    }
    let completedJobs = 0;
    let inProgressJobs = 0;
    let totalUnitsDone = 0;
    const totalUnitsMax = DOH_DOL_JOBS.length * cosmicSeries.totalSteps;
    const seriesMap = detectedDohDolBySeries[cosmicSeries.id] || {};
    for (const job of DOH_DOL_JOBS) {
      const detected = seriesMap[job.code] || [];
      const detectedStep = Math.min(
        cosmicSeries.totalSteps,
        detected.reduce((mx, d) => Math.max(mx, d.step), 0)
      );
      totalUnitsDone += detectedStep;
      if (detectedStep >= cosmicSeries.totalSteps) completedJobs++;
      else if (detectedStep > 0) inProgressJobs++;
    }
    return {
      completedJobs,
      inProgressJobs,
      totalUnitsDone,
      totalUnitsMax,
      percent: totalUnitsMax > 0 ? Math.round((totalUnitsDone / totalUnitsMax) * 100) : 0,
    };
  }, [cosmicSeries, detectedDohDolBySeries]);

  const isAnimalCaught = (animalId: string, animalName: string): boolean => {
    if (!hasSanctuaryData) return false;
    return (
      caughtAnimalSet.has(animalId) ||
      caughtAnimalSet.has(normalizeAnimalSlug(animalName))
    );
  };

  const caughtAnimalsCount = useMemo(() => {
    if (!hasSanctuaryData) return 0;
    return SANCTUARY_RARE_ANIMALS.filter((a) => isAnimalCaught(a.id, a.name)).length;
  }, [hasSanctuaryData, caughtAnimalSet]);

  const filteredAnimals = useMemo(() => {
    const q = animalSearch.trim().toLowerCase();
    return SANCTUARY_RARE_ANIMALS.filter((a) => {
      const caught = isAnimalCaught(a.id, a.name);
      const isActiveNow = isAnimalTimeWindowActive(a, etSnapshot.hours);
      if (animalStatusFilter === 'caught' && !caught) return false;
      if (animalStatusFilter === 'pending' && caught) return false;
      if (animalStatusFilter === 'active' && !isActiveNow) return false;
      if (animalTypeFilter !== 'all' && a.category !== animalTypeFilter) return false;
      if (q && !`${a.name} ${a.weather} ${a.etWindow} ${a.coords} ${a.restraint}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [animalSearch, animalStatusFilter, animalTypeFilter, caughtAnimalSet, hasSanctuaryData, etSnapshot.hours]);

  const filteredSanctuaryCollectibles = useMemo(() => {
    const q = sanctuaryCollectibleSearch.trim().toLowerCase();
    return sanctuaryCollectibleRows.filter(({ item, ownership }) => {
      if (sanctuaryCollectibleCat !== 'all' && item.category !== sanctuaryCollectibleCat) return false;
      if (sanctuaryCollectibleStatus === 'owned' && ownership === 'pending') return false;
      if (sanctuaryCollectibleStatus === 'pending' && ownership !== 'pending') return false;
      if (q && !`${item.name} ${item.category} ${item.vendor}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [sanctuaryCollectibleRows, sanctuaryCollectibleSearch, sanctuaryCollectibleCat, sanctuaryCollectibleStatus]);

  const filteredCosmicCollectibles = useMemo(() => {
    const q = cosmicCollectibleSearch.trim().toLowerCase();
    return cosmicCollectibleRows.filter(({ item, ownership }) => {
      if (cosmicCollectibleSource !== 'all' && item.source !== cosmicCollectibleSource) return false;
      if (cosmicCollectibleCat !== 'all' && item.category !== cosmicCollectibleCat) return false;
      if (cosmicCollectibleStatus === 'owned' && ownership === 'pending') return false;
      if (cosmicCollectibleStatus === 'pending' && ownership !== 'pending') return false;
      if (q && !`${item.name} ${item.category} ${item.vendor} ${item.zone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cosmicCollectibleRows, cosmicCollectibleSearch, cosmicCollectibleSource, cosmicCollectibleCat, cosmicCollectibleStatus]);

  const effectiveRank = sanctuaryRank ?? 0;

  const currentRankMilestone = useMemo(() => {
    if (sanctuaryRank === null) return null;
    return (
      [...SANCTUARY_RANK_MILESTONES].reverse().find((m) => m.rank <= sanctuaryRank) ||
      SANCTUARY_RANK_MILESTONES[0]
    );
  }, [sanctuaryRank]);

  const nextRankMilestone = useMemo(() => {
    if (sanctuaryRank === null) return SANCTUARY_RANK_MILESTONES[0];
    return SANCTUARY_RANK_MILESTONES.find((m) => m.rank > sanctuaryRank) || null;
  }, [sanctuaryRank]);

  const totalCosmicStagesDone = COSMIC_ZONES.reduce(
    (sum, z) => sum + Math.min(6, Math.max(0, Number(cosmicZoneStages[z.id] ?? 0))),
    0
  );
  const totalCosmicStagesMax = COSMIC_ZONES.length * 6;

  const panelFrameClass = isDarkMode
    ? 'relative rounded-[8px] border border-pink-500/25 bg-gradient-to-b from-[#132230]/95 via-[#0f1c28]/95 to-[#0b151e]/98 shadow-[inset_0_1px_0_rgba(236,72,153,0.16),0_12px_30px_rgba(0,0,0,0.48)] transition-colors hover:border-pink-500/45 overflow-hidden'
    : 'relative rounded-[8px] border border-pink-200 bg-white shadow-sm overflow-hidden';

  const cornerTickClass = isDarkMode
    ? 'pointer-events-none absolute w-3 h-3 border-pink-400/40'
    : 'pointer-events-none absolute w-3 h-3 border-pink-400/50';

  const innerDoubleBorder = (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 m-0">
      {isDarkMode && (
        <span className="pointer-events-none absolute inset-[3px] rounded-[5px] border border-pink-400/12" />
      )}
      <span className={`${cornerTickClass} top-0 left-0 border-t border-l rounded-tl-[7px]`} />
      <span className={`${cornerTickClass} top-0 right-0 border-t border-r rounded-tr-[7px]`} />
      <span className={`${cornerTickClass} bottom-0 left-0 border-b border-l rounded-bl-[7px]`} />
      <span className={`${cornerTickClass} bottom-0 right-0 border-b border-r rounded-br-[7px]`} />
    </div>
  );

  const cardTopHoverEdge = (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent ${
        isDarkMode ? 'via-pink-400/75' : 'via-pink-400/60'
      } to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100`}
    />
  );

  const headerBackdrop = (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className={`absolute inset-0 ${
          isDarkMode
            ? 'bg-[radial-gradient(ellipse_55%_95%_at_16%_22%,rgba(236,72,153,0.16),transparent_65%),radial-gradient(ellipse_50%_85%_at_86%_78%,rgba(217,70,239,0.11),transparent_70%)]'
            : 'bg-[radial-gradient(ellipse_55%_95%_at_16%_22%,rgba(236,72,153,0.10),transparent_65%),radial-gradient(ellipse_50%_85%_at_86%_78%,rgba(217,70,239,0.08),transparent_70%)]'
        }`}
      />
      <svg
        className={`absolute inset-0 w-full h-full ${isDarkMode ? 'opacity-[0.34]' : 'opacity-[0.16]'}`}
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="lifestyle-header-grid" width="36" height="36" patternUnits="userSpaceOnUse">
            <path
              d="M 36 0 L 0 0 0 36"
              fill="none"
              stroke={isDarkMode ? 'rgba(244,114,182,0.16)' : 'rgba(219,39,119,0.18)'}
              strokeWidth="0.6"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#lifestyle-header-grid)" />
        <g fill={isDarkMode ? '#f9a8d4' : '#db2777'}>
          <circle cx="8%" cy="28%" r="1.2" opacity="0.55" />
          <circle cx="19%" cy="72%" r="0.9" opacity="0.4" />
          <circle cx="31%" cy="18%" r="1.1" opacity="0.45" />
          <circle cx="44%" cy="82%" r="0.8" opacity="0.35" />
          <circle cx="58%" cy="24%" r="1.0" opacity="0.4" />
          <circle cx="71%" cy="66%" r="1.2" opacity="0.5" />
          <circle cx="84%" cy="22%" r="0.9" opacity="0.45" />
          <circle cx="93%" cy="62%" r="1.1" opacity="0.55" />
        </g>
        <g stroke={isDarkMode ? '#f472b6' : '#ec4899'} strokeWidth="0.8" opacity="0.45">
          <path d="M 140 20 L 140 28 M 136 24 L 144 24" />
          <path d="M 460 56 L 460 64 M 456 60 L 464 60" />
          <path d="M 860 18 L 860 26 M 856 22 L 864 22" />
        </g>
      </svg>
      {isDarkMode && <GildedTopHairline tone="pink" />}
    </div>
  );

  const activeNowCount = useMemo(
    () => SANCTUARY_RARE_ANIMALS.filter((a) => isAnimalTimeWindowActive(a, etSnapshot.hours)).length,
    [etSnapshot.hours]
  );

  const visitIslandHint = (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border shrink-0 ${
        isDarkMode
          ? 'bg-pink-500/10 border-pink-400/30 text-pink-200/90'
          : 'bg-pink-50 border-pink-200 text-pink-700'
      }`}
    >
      <Compass className="w-3 h-3 shrink-0" />
      Visit Island Sanctuary
    </span>
  );

  return (
    <div id="lifestyle-progression-view" className="space-y-4 sm:space-y-5 pb-10">
      <PageHeader
        id="lifestyle-progression-header"
        eyebrow="LIFESTYLE PROGRESSION"
        eyebrowSuffix={`ET ${etSnapshot.formatted12h}`}
        title="Island Sanctuary & Cosmic Exploration"
        accent="pink"
        isDarkMode={isDarkMode}
        backdrop={headerBackdrop}
        stats={[
          {
            id: 'stat-sanctuary-rank',
            label: 'Sanctuary Rank',
            value:
              sanctuaryRank !== null
                ? `${sanctuaryRank} / ${SANCTUARY_MAX_RANK}`
                : `— / ${SANCTUARY_MAX_RANK}`,
            subValue: hasSanctuaryData ? `(${facilitySummary.percent}%)` : undefined,
          },
          {
            id: 'stat-rare-animals',
            label: 'Pasture Rares',
            value: hasSanctuaryData
              ? `${caughtAnimalsCount} / ${SANCTUARY_RARE_ANIMALS.length}`
              : `— / ${SANCTUARY_RARE_ANIMALS.length}`,
            subValue:
              hasSanctuaryData && activeNowCount > 0
                ? `(${activeNowCount} open)`
                : undefined,
          },
          {
            id: 'stat-cowrie-rewards',
            label: 'Cowrie Rewards',
            value: `${sanctuaryCollectiblesOwnedCount} / ${SANCTUARY_COWRIE_COLLECTIBLES.length}`,
            subValue:
              displayCowries !== null && displayCowries > 0
                ? `${displayCowries.toLocaleString()} Cowries`
                : undefined,
          },
          {
            id: 'stat-cosmic-tools',
            label: 'Cosmic Tools',
            value: `${cosmicToolSummary.completedJobs} / ${DOH_DOL_JOBS.length}`,
            subValue: hasCosmicStages
              ? `${totalCosmicStagesDone}/${totalCosmicStagesMax} stages`
              : cosmicToolSummary.percent > 0
              ? `(${cosmicToolSummary.percent}%)`
              : undefined,
          },
        ]}
        rightExtra={
          <div
            role="tablist"
            aria-label="Lifestyle progression sections"
            className={`inline-flex items-center h-9 p-0.5 rounded-xl border text-xs font-semibold shrink-0 ${
              isDarkMode
                ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)]'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              id="lifestyle-subtab-sanctuary"
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'sanctuary'}
              onClick={() => setActiveSubTab('sanctuary')}
              className={`relative inline-flex items-center gap-1.5 h-full px-3 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                activeSubTab === 'sanctuary'
                  ? isDarkMode
                    ? 'bg-pink-500/20 text-pink-200 border-pink-400/50 shadow-[0_0_12px_rgba(236,72,153,0.18)]'
                    : 'bg-white text-pink-700 border-pink-300 shadow-sm'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Palmtree className="w-3.5 h-3.5" />
              Island Sanctuary
              {activeSubTab === 'sanctuary' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[1px] h-[2px] w-10 rounded-full bg-gradient-to-r from-transparent via-pink-300 to-transparent shadow-[0_0_8px_rgba(244,114,182,0.85)]"
                />
              )}
            </button>
            <button
              id="lifestyle-subtab-cosmic"
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'cosmic'}
              onClick={() => setActiveSubTab('cosmic')}
              className={`relative inline-flex items-center gap-1.5 h-full px-3 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                activeSubTab === 'cosmic'
                  ? isDarkMode
                    ? 'bg-pink-500/20 text-pink-200 border-pink-400/50 shadow-[0_0_12px_rgba(236,72,153,0.18)]'
                    : 'bg-white text-pink-700 border-pink-300 shadow-sm'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              Cosmic Exploration
              {activeSubTab === 'cosmic' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[1px] h-[2px] w-10 rounded-full bg-gradient-to-r from-transparent via-pink-300 to-transparent shadow-[0_0_8px_rgba(244,114,182,0.85)]"
                />
              )}
            </button>
          </div>
        }
      />

      {/* ================================================================= */}
      {/* SUB-TAB 1: ISLAND SANCTUARY                                       */}
      {/* ================================================================= */}
      {activeSubTab === 'sanctuary' && (
        <div className="space-y-5">
          {/* Row 1: Rank & Core Progress + Workshop / Landmark Milestones */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Sanctuary Rank & Balance Panel */}
            <section className={`${panelFrameClass} xl:col-span-5 p-5`}>
              <GildedTopHairline tone="pink" />
              {innerDoubleBorder}
              <div className="relative z-10 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p
                      className={`text-[10px] font-bold uppercase tracking-[0.14em] ${
                        isDarkMode ? 'text-pink-400' : 'text-pink-700'
                      }`}
                    >
                      Unnamed Island · Rank Progression
                    </p>
                    <h2 className={ADVENTURER_PLATE_CLASSES.cardTitle(isDarkMode)}>
                      {sanctuaryRank !== null
                        ? `Sanctuary Rank ${sanctuaryRank}`
                        : 'Sanctuary Rank —'}
                    </h2>
                    <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      {currentRankMilestone
                        ? `${currentRankMilestone.phase} Phase · ${currentRankMilestone.headline}`
                        : 'Visit your Island Sanctuary to populate rank progress.'}
                    </p>
                  </div>
                  {!hasSanctuaryData && visitIslandHint}
                </div>

                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className={isDarkMode ? 'text-pink-300' : 'text-pink-700'}>
                      {sanctuaryRank !== null
                        ? `${Math.round((sanctuaryRank / SANCTUARY_MAX_RANK) * 100)}% to Rank 20`
                        : '— / 20'}
                    </span>
                    <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                      {effectiveRank >= 10 ? 'Flight Unlocked' : 'Flight at Rank 10'}
                    </span>
                  </div>
                  <div className={`h-2.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`}>
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-400 to-pink-300 shadow-[0_0_12px_rgba(236,72,153,0.45)] transition-all duration-300"
                      style={{
                        width: `${
                          sanctuaryRank !== null ? (sanctuaryRank / SANCTUARY_MAX_RANK) * 100 : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                {/* Current & Upcoming Milestone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div
                    className={`rounded-lg border p-3 ${
                      isDarkMode
                        ? 'bg-[#09121a]/80 border-emerald-400/25'
                        : 'bg-emerald-50/60 border-emerald-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                      Current Rank Unlocks
                    </div>
                    {currentRankMilestone ? (
                      <ul className="space-y-1 text-xs">
                        {currentRankMilestone.unlocks.map((u) => (
                          <li key={u} className={`flex items-start gap-1.5 ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{u}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        Unlocked rewards appear once inside the island.
                      </p>
                    )}
                  </div>
                  <div
                    className={`rounded-lg border p-3 ${
                      isDarkMode
                        ? 'bg-[#09121a]/80 border-pink-500/25'
                        : 'bg-pink-50/60 border-pink-200'
                    }`}
                  >
                    <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-pink-400' : 'text-pink-700'}`}>
                      {nextRankMilestone ? `Next: Rank ${nextRankMilestone.rank}` : 'All Ranks Complete'}
                    </div>
                    {nextRankMilestone ? (
                      <ul className="space-y-1 text-xs">
                        {nextRankMilestone.unlocks.map((u) => (
                          <li key={u} className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>
                            · {u}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-emerald-400 font-semibold">
                        Maximum Sanctuary Rank reached!
                      </p>
                    )}
                  </div>
                </div>

                {/* Seafarer's Cowrie Wallet Balance */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 ${
                    isDarkMode
                      ? 'bg-[#09121a]/90 border-pink-500/25'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 ${
                        isDarkMode
                          ? 'bg-[#070e15] border-slate-700/70'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <XivIcon
                        iconId={CURRENCY_ICON_IDS.seafarersCowrie}
                        alt="Seafarer's Cowries"
                        sizeClassName="w-6 h-6"
                        fallback={<Coins className="w-4 h-4 text-pink-400" />}
                      />
                    </div>
                    <div className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                      Seafarer's Cowries
                    </div>
                  </div>
                  <div className={`text-base font-mono tabular-nums font-bold shrink-0 ${isDarkMode ? 'text-pink-300' : 'text-pink-800'}`}>
                    {displayCowries !== null ? displayCowries.toLocaleString() : '—'}
                  </div>
                </div>
              </div>
            </section>

            {/* Workshop, Granary & Landmark Build Milestones */}
            <section className={`${panelFrameClass} xl:col-span-7 p-5`}>
              <GildedTopHairline tone="pink" />
              {innerDoubleBorder}
              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p
                      className={`text-[10px] font-bold uppercase tracking-[0.14em] ${
                        isDarkMode ? 'text-pink-400' : 'text-pink-700'
                      }`}
                    >
                      Facility Development
                    </p>
                    <h2 className={ADVENTURER_PLATE_CLASSES.cardTitle(isDarkMode)}>
                      Workshops, Granaries &amp; Landmarks
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!hasSanctuaryData && visitIslandHint}
                    <span
                      className={`px-2.5 py-1 rounded-md border text-xs font-mono tabular-nums font-semibold ${
                        hasSanctuaryData && facilitySummary.percent === 100
                          ? isDarkMode
                            ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                            : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : isDarkMode
                          ? 'bg-pink-500/15 border-pink-400/35 text-pink-200'
                          : 'bg-pink-50 border-pink-200 text-pink-700'
                      }`}
                    >
                      {hasSanctuaryData
                        ? `${facilitySummary.totalCurrent} / ${facilitySummary.totalMax} Tiers (${facilitySummary.percent}%)`
                        : `— / ${facilitySummary.totalMax} Tiers`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(['core', 'workshop', 'granary', 'landmark'] as const).map((groupKey) => {
                    const items = SANCTUARY_FACILITIES.filter((f) => f.group === groupKey);
                    return (
                      <div
                        key={groupKey}
                        className={`rounded-lg border p-3 space-y-2.5 ${
                          isDarkMode
                            ? 'bg-[#09121a]/80 border-slate-700/60'
                            : 'bg-slate-50/80 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-pink-400">
                          <Building2 className="w-3.5 h-3.5" />
                          {FACILITY_GROUP_LABEL[groupKey]}
                        </div>
                        <div className="space-y-2">
                          {items.map((fac) => {
                            const currentTier = hasSanctuaryData
                              ? Math.min(fac.maxTier, Math.max(0, Number(sanctuaryFacilityTiers[fac.id] ?? 0)))
                              : 0;
                            const isMax = hasSanctuaryData && currentTier >= fac.maxTier;
                            const nextRankReq = fac.rankReqs[currentTier];
                            return (
                              <div key={fac.id} className="space-y-1">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span
                                    className={`font-semibold truncate ${
                                      isDarkMode ? 'text-slate-100' : 'text-slate-800'
                                    }`}
                                    title={fac.note}
                                  >
                                    {fac.name}
                                  </span>
                                  <span
                                    className={`text-[10.5px] font-mono tabular-nums shrink-0 ${
                                      isMax
                                        ? 'text-emerald-400 font-semibold'
                                        : isDarkMode
                                        ? 'text-slate-400'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {!hasSanctuaryData
                                      ? 'Pending'
                                      : isMax
                                      ? fac.maxTier === 1
                                        ? 'Built'
                                        : `Max (T${fac.maxTier})`
                                      : nextRankReq && nextRankReq > effectiveRank
                                      ? `R${nextRankReq} req.`
                                      : fac.maxTier === 1
                                      ? 'Pending'
                                      : `T${currentTier}/${fac.maxTier}`}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  {Array.from({ length: fac.maxTier }, (_, idx) => {
                                    const tierNum = idx + 1;
                                    const filled = hasSanctuaryData && tierNum <= currentTier;
                                    return (
                                      <div
                                        key={tierNum}
                                        title={`${fac.name} — ${
                                          fac.maxTier === 1
                                            ? filled
                                              ? 'Built'
                                              : 'Not built'
                                            : `Tier ${tierNum}`
                                        } (Rank ${fac.rankReqs[idx] || 1})`}
                                        className={`h-5 flex-1 rounded-[4px] border text-[10px] font-mono font-semibold flex items-center justify-center ${
                                          filled
                                            ? isDarkMode
                                              ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                                              : 'bg-emerald-100 border-emerald-400 text-emerald-800'
                                            : isDarkMode
                                            ? 'bg-[#070e15] border-slate-700/70 text-slate-500'
                                            : 'bg-white border-slate-200 text-slate-400'
                                        }`}
                                      >
                                        {fac.maxTier === 1 ? (filled ? 'Built' : 'Pending') : `T${tierNum}`}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* Row 2: Rare Pasture Animals Checklist */}
          <section className={`${panelFrameClass} p-5`}>
            <GildedTopHairline tone="pink" />
            {innerDoubleBorder}
            <div className="relative z-10 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p
                    className={`text-[10px] font-bold uppercase tracking-[0.14em] ${
                      isDarkMode ? 'text-pink-400' : 'text-pink-700'
                    }`}
                  >
                    Pasture Wildlife · ET {etSnapshot.formatted12h}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className={ADVENTURER_PLATE_CLASSES.cardTitle(isDarkMode)}>
                      Rare Pasture Animals (
                      {hasSanctuaryData ? caughtAnimalsCount : '—'} / {SANCTUARY_RARE_ANIMALS.length})
                    </h2>
                    {!hasSanctuaryData && visitIslandHint}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-52">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={animalSearch}
                      onChange={(e) => setAnimalSearch(e.target.value)}
                      placeholder="Search animal, weather..."
                      className={`w-full h-9 pl-8 pr-7 rounded-[6px] border text-xs outline-none ${
                        isDarkMode
                          ? 'bg-[#081018] border-pink-500/25 text-slate-100 placeholder-slate-500 focus:border-pink-400 focus:ring-1 focus:ring-pink-400/30'
                          : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-pink-500'
                      }`}
                    />
                    {animalSearch && (
                      <button
                        type="button"
                        onClick={() => setAnimalSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <ThemedSelect
                    accentColor="pink"
                    value={animalStatusFilter}
                    onChange={(v) => setAnimalStatusFilter(v as typeof animalStatusFilter)}
                    isDarkMode={isDarkMode}
                    options={[
                      { value: 'all', label: 'Status: All' },
                      { value: 'active', label: `Active ET Now (${activeNowCount})` },
                      { value: 'pending', label: 'Pending Only' },
                      { value: 'caught', label: 'Caught Only' },
                    ]}
                  />
                  <ThemedSelect
                    accentColor="pink"
                    value={animalTypeFilter}
                    onChange={(v) => setAnimalTypeFilter(v as typeof animalTypeFilter)}
                    isDarkMode={isDarkMode}
                    options={[
                      { value: 'all', label: 'Condition: All' },
                      { value: 'time', label: 'Time Only' },
                      { value: 'weather', label: 'Weather Only' },
                      { value: 'both', label: 'Weather + Time' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredAnimals.map((animal) => {
                  const caught = isAnimalCaught(animal.id, animal.name);
                  const isWindowOpen = isAnimalTimeWindowActive(animal, etSnapshot.hours);
                  const needsRank = sanctuaryRank !== null && animal.rankReq > sanctuaryRank;
                  return (
                    <div
                      key={animal.id}
                      className={`group relative overflow-hidden text-left rounded-lg border p-3.5 flex flex-col justify-between gap-3 ${
                        caught
                          ? isDarkMode
                            ? 'bg-emerald-950/20 border-emerald-400/45'
                            : 'bg-emerald-50 border-emerald-300'
                          : isWindowOpen
                          ? isDarkMode
                            ? 'bg-[#1a1322] border-pink-400/45 shadow-[0_0_16px_rgba(236,72,153,0.14)] transition-colors hover:border-pink-400/70'
                            : 'bg-pink-50/70 border-pink-300'
                          : isDarkMode
                          ? 'bg-[#0a131c]/90 border-slate-700/65 transition-colors hover:border-pink-500/50'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      {cardTopHoverEdge}
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-16 h-16 p-0 rounded-xl overflow-hidden shrink-0 border shadow-[0_2px_10px_rgba(0,0,0,0.45)] flex items-center justify-center ${
                            caught
                              ? isDarkMode
                                ? 'bg-emerald-950/40 border-emerald-400/45'
                                : 'bg-emerald-50 border-emerald-300'
                              : isDarkMode
                              ? 'bg-slate-950 border-slate-700/60'
                              : 'bg-slate-100 border-slate-300'
                          }`}
                        >
                          <XivIcon
                            iconId={animal.iconId}
                            alt={animal.name}
                            sizeClassName="w-full h-full"
                            imgClassName="object-cover"
                            fallback={<PawPrint className="w-7 h-7 text-slate-500" />}
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-sm font-bold leading-snug ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}
                              title={animal.name}
                            >
                              {animal.name}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border shrink-0 ${
                                caught
                                  ? isDarkMode
                                    ? 'bg-emerald-500/18 text-emerald-300 border-emerald-400/50'
                                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : isDarkMode
                                  ? 'bg-slate-800/80 text-slate-400 border-slate-700'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              {caught ? 'Caught' : 'Pending'}
                            </span>
                          </div>
                          <div className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            <span>{animal.size}</span>
                            <span>·</span>
                            <span>{animal.restraint}</span>
                            {needsRank && (
                              <>
                                <span>·</span>
                                <span className="text-amber-300 font-semibold">Rank {animal.rankReq}+</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`pt-2.5 border-t space-y-1 text-[11px] ${
                          isDarkMode ? 'border-slate-700/45' : 'border-slate-200/80'
                        }`}
                      >
                        <div className={`flex items-center gap-1.5 ${isDarkMode ? 'text-pink-300' : 'text-pink-800'}`}>
                          <CloudSun className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{animal.weather}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            <Clock className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            {animal.etWindow}
                          </span>
                          {!caught && isWindowOpen && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 shrink-0">
                              Open
                            </span>
                          )}
                        </div>
                        <div className={`flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-mono tabular-nums">{animal.coords}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {filteredAnimals.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  No rare pasture animals match your current filters.
                </div>
              )}
            </div>
          </section>

          {/* Row 3: Seafarer's Cowrie Collectibles */}
          <section className={`${panelFrameClass} p-5`}>
            <GildedTopHairline tone="pink" />
            {innerDoubleBorder}
            <div className="relative z-10 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <p
                    className={`text-[10px] font-bold uppercase tracking-[0.14em] ${
                      isDarkMode ? 'text-pink-400' : 'text-pink-700'
                    }`}
                  >
                    Horrendous Hoarder · Cozy Cabin (X: 12.6, Y: 28.3)
                  </p>
                  <h2 className={ADVENTURER_PLATE_CLASSES.cardTitle(isDarkMode)}>
                    Seafarer's Cowrie Collectibles ({sanctuaryCollectiblesOwnedCount} / {SANCTUARY_COWRIE_COLLECTIBLES.length})
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-52">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={sanctuaryCollectibleSearch}
                      onChange={(e) => setSanctuaryCollectibleSearch(e.target.value)}
                      placeholder="Search mount, minion, roll..."
                      className={`w-full h-9 pl-8 pr-7 rounded-[6px] border text-xs outline-none ${
                        isDarkMode
                          ? 'bg-[#081018] border-pink-500/25 text-slate-100 placeholder-slate-500 focus:border-pink-400 focus:ring-1 focus:ring-pink-400/30'
                          : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-pink-500'
                      }`}
                    />
                    {sanctuaryCollectibleSearch && (
                      <button
                        type="button"
                        onClick={() => setSanctuaryCollectibleSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <ThemedSelect
                    accentColor="pink"
                    value={sanctuaryCollectibleCat}
                    onChange={(v) => setSanctuaryCollectibleCat(v as typeof sanctuaryCollectibleCat)}
                    isDarkMode={isDarkMode}
                    options={[
                      { value: 'all', label: 'Type: All' },
                      { value: 'Mount', label: 'Mounts' },
                      { value: 'Minion', label: 'Minions' },
                      { value: 'Orchestrion', label: 'Orchestrion Rolls' },
                      { value: 'Hairstyle', label: 'Hairstyles' },
                      { value: 'Barding', label: 'Bardings' },
                      { value: 'Accessory', label: 'Fashion Accessories' },
                      { value: 'Glamour', label: 'Glamour Sets' },
                    ]}
                  />
                  <ThemedSelect
                    accentColor="pink"
                    value={sanctuaryCollectibleStatus}
                    onChange={(v) => setSanctuaryCollectibleStatus(v as typeof sanctuaryCollectibleStatus)}
                    isDarkMode={isDarkMode}
                    options={[
                      { value: 'all', label: 'Status: All' },
                      { value: 'owned', label: 'Unlocked / Owned' },
                      { value: 'pending', label: 'Pending Only' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredSanctuaryCollectibles.map(({ item, ownership }) => {
                  const badge = OWNERSHIP_BADGE_META[ownership];
                  const needsRank =
                    sanctuaryRank !== null && item.rankReq > sanctuaryRank && ownership === 'pending';
                  return (
                    <div
                      key={item.id}
                      className={`group relative overflow-hidden text-left rounded-lg border p-3.5 flex flex-col justify-between gap-3 ${
                        ownership !== 'pending'
                          ? isDarkMode
                            ? 'bg-emerald-950/18 border-emerald-400/40'
                            : 'bg-emerald-50/70 border-emerald-300'
                          : isDarkMode
                          ? 'bg-[#0a131c]/90 border-slate-700/65 transition-colors hover:border-pink-500/50'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      {cardTopHoverEdge}
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-16 h-16 p-0 rounded-xl overflow-hidden shrink-0 border shadow-[0_2px_10px_rgba(0,0,0,0.45)] flex items-center justify-center ${
                            ownership !== 'pending'
                              ? isDarkMode
                                ? 'bg-emerald-950/40 border-emerald-400/45'
                                : 'bg-emerald-50 border-emerald-300'
                              : isDarkMode
                              ? 'bg-slate-950 border-slate-700/60'
                              : 'bg-slate-100 border-slate-300'
                          }`}
                        >
                          <XivIcon
                            iconId={item.iconId}
                            alt={item.name}
                            sizeClassName="w-full h-full"
                            imgClassName="object-cover"
                            fallback={getCollectibleFallbackIcon(item.category)}
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-sm font-bold leading-snug ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}
                              title={item.name}
                            >
                              {item.name}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border shrink-0 ${
                                isDarkMode ? badge.dark : badge.light
                              }`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            <span className={isDarkMode ? 'text-pink-400 font-medium' : 'text-pink-700 font-medium'}>
                              {item.category}
                            </span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">
                              {item.cost.toLocaleString()} Cowries
                            </span>
                            {needsRank && (
                              <>
                                <span>·</span>
                                <span className="text-amber-300 font-semibold">Rank {item.rankReq}+</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`pt-2.5 border-t space-y-1 text-[11px] ${
                          isDarkMode ? 'border-slate-700/45' : 'border-slate-200/80'
                        }`}
                      >
                        <div className={`flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.vendor}</span>
                        </div>
                        {item.notes && (
                          <div className={`text-[10.5px] ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                            {item.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: COSMIC EXPLORATION                                     */}
      {/* ================================================================= */}
      {activeSubTab === 'cosmic' && (
        <div className="space-y-5">
          {/* Row 1: Zone & Infrastructure Progression */}
          <section className={`${panelFrameClass} p-5`}>
            <GildedTopHairline tone="pink" />
            {innerDoubleBorder}
            <div className="relative z-10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p
                    className={`text-[10px] font-bold uppercase tracking-[0.14em] ${
                      isDarkMode ? 'text-pink-400' : 'text-pink-700'
                    }`}
                  >
                    Dawntrail · Planetary Infrastructure
                  </p>
                  <h2 className={ADVENTURER_PLATE_CLASSES.cardTitle(isDarkMode)}>
                    Cosmic Zone &amp; Base Development (
                    {hasCosmicStages ? totalCosmicStagesDone : '—'} / {totalCosmicStagesMax})
                  </h2>
                </div>

                {/* Currency Readouts with real icons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div
                    className={`rounded-lg border px-3 py-1.5 flex items-center gap-2 ${
                      isDarkMode ? 'bg-[#09121a] border-pink-500/25' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <XivIcon
                      iconId={CURRENCY_ICON_IDS.cosmocredit}
                      alt="Cosmocredits"
                      sizeClassName="w-5 h-5"
                      fallback={<Coins className="w-4 h-4 text-pink-400 shrink-0" />}
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Cosmocredits
                    </span>
                    <span className={`text-xs font-mono tabular-nums font-bold ${isDarkMode ? 'text-pink-300' : 'text-pink-800'}`}>
                      {displayCosmocredits !== null ? displayCosmocredits.toLocaleString() : '—'}
                    </span>
                  </div>
                  <div
                    className={`rounded-lg border px-3 py-1.5 flex items-center gap-2 ${
                      isDarkMode ? 'bg-[#09121a] border-pink-500/25' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <XivIcon
                      iconId={CURRENCY_ICON_IDS.lunarCredit}
                      alt="Lunar Credits"
                      sizeClassName="w-5 h-5"
                      fallback={<Coins className="w-4 h-4 text-pink-400 shrink-0" />}
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Lunar Credits
                    </span>
                    <span className={`text-xs font-mono tabular-nums font-bold ${isDarkMode ? 'text-pink-300' : 'text-pink-800'}`}>
                      {displayLunarCredits !== null ? displayLunarCredits.toLocaleString() : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                {COSMIC_ZONES.map((zone) => {
                  const rawStage = cosmicZoneStages[zone.id];
                  const zoneSynced = typeof rawStage === 'number' && Number.isFinite(rawStage);
                  const stageCount = zoneSynced ? Math.min(6, Math.max(0, Math.floor(rawStage))) : 0;
                  const pct = Math.round((stageCount / 6) * 100);
                  const isComplete = zoneSynced && stageCount >= 6;
                  return (
                    <div
                      key={zone.id}
                      className={`group relative overflow-hidden rounded-lg border p-4 space-y-3 ${
                        isComplete
                          ? isDarkMode
                            ? 'bg-emerald-950/18 border-emerald-400/45'
                            : 'bg-emerald-50/70 border-emerald-300'
                          : isDarkMode
                          ? 'bg-[#09121a]/85 border-slate-700/65 transition-colors hover:border-pink-500/50'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      {cardTopHoverEdge}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <Rocket className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                            <h3 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              {zone.name}
                            </h3>
                            <span className="text-[10px] font-mono text-slate-400">{zone.patch}</span>
                          </div>
                          <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            {zone.hub} · {zone.creditName}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border shrink-0 ${
                            isComplete
                              ? isDarkMode
                                ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-300'
                                : 'bg-emerald-100 border-emerald-300 text-emerald-800'
                              : isDarkMode
                              ? 'bg-pink-500/12 border-pink-400/35 text-pink-200'
                              : 'bg-pink-50 border-pink-200 text-pink-700'
                          }`}
                        >
                          {!zoneSynced ? 'Pending' : isComplete ? 'Complete' : `Stage ${stageCount}/6`}
                        </span>
                      </div>

                      <div className={`h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`}>
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isComplete
                              ? 'bg-emerald-400'
                              : 'bg-gradient-to-r from-pink-500 to-fuchsia-400 shadow-[0_0_10px_rgba(236,72,153,0.42)]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        {zone.stages.map((st) => {
                          const done = zoneSynced && st.stage <= stageCount;
                          return (
                            <div
                              key={st.stage}
                              className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-[11px] ${
                                done
                                  ? isDarkMode
                                    ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : isDarkMode
                                  ? 'bg-[#070e15] border-slate-800 text-slate-400'
                                  : 'bg-white border-slate-200 text-slate-600'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="font-mono text-[10px] shrink-0">S{st.stage}</span>
                                <span className="truncate font-medium">{st.title}</span>
                              </span>
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  done ? 'text-emerald-400' : 'text-slate-600'
                                }`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Row 2: Compact Cosmic Tools Summary Card */}
          <section className={`${panelFrameClass} p-5`}>
            <GildedTopHairline tone="pink" />
            {innerDoubleBorder}
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                    isDarkMode
                      ? 'bg-[#09121a] border-pink-500/30 text-pink-400'
                      : 'bg-pink-50 border-pink-200 text-pink-700'
                  }`}
                >
                  <Wrench className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <h2 className={ADVENTURER_PLATE_CLASSES.cardTitle(isDarkMode)}>
                    Cosmic Tools: {cosmicToolSummary.completedJobs} / {DOH_DOL_JOBS.length}
                  </h2>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Tool &amp; material counts from bags &amp; retainers
                    {cosmicToolSummary.inProgressJobs > 0
                      ? ` · ${cosmicToolSummary.inProgressJobs} in progress`
                      : ''}
                  </p>
                </div>
              </div>

              {onJumpToRelicSeries && (
                <button
                  id="jump-to-cosmic-relic-planner"
                  type="button"
                  onClick={() => onJumpToRelicSeries('dt-cosmic', 'Dawntrail')}
                  className={`inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-[6px] border text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                    isDarkMode
                      ? 'bg-pink-500/18 border-pink-400/55 text-pink-100 hover:bg-pink-500/28 hover:border-pink-300 shadow-[0_0_12px_rgba(236,72,153,0.18)]'
                      : 'bg-pink-50 border-pink-300 text-pink-800 hover:bg-pink-100'
                  }`}
                >
                  Open Relic Tool Planner
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </section>

          {/* Row 3: Lunar Credit & Cosmocredit Collectibles */}
          <section className={`${panelFrameClass} p-5`}>
            <GildedTopHairline tone="pink" />
            {innerDoubleBorder}
            <div className="relative z-10 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <p
                    className={`text-[10px] font-bold uppercase tracking-[0.14em] flex items-center gap-1.5 ${
                      isDarkMode ? 'text-pink-400' : 'text-pink-700'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Cosmic Fortunes &amp; Exchange
                  </p>
                  <h2 className={ADVENTURER_PLATE_CLASSES.cardTitle(isDarkMode)}>
                    Lunar Credit &amp; Cosmocredit Collectibles ({cosmicCollectiblesOwnedCount} / {COSMIC_COLLECTIBLES.length})
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-52">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={cosmicCollectibleSearch}
                      onChange={(e) => setCosmicCollectibleSearch(e.target.value)}
                      placeholder="Search mount, roll, attire..."
                      className={`w-full h-9 pl-8 pr-7 rounded-[6px] border text-xs outline-none ${
                        isDarkMode
                          ? 'bg-[#081018] border-pink-500/25 text-slate-100 placeholder-slate-500 focus:border-pink-400 focus:ring-1 focus:ring-pink-400/30'
                          : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-pink-500'
                      }`}
                    />
                    {cosmicCollectibleSearch && (
                      <button
                        type="button"
                        onClick={() => setCosmicCollectibleSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <ThemedSelect
                    accentColor="pink"
                    value={cosmicCollectibleSource}
                    onChange={(v) => setCosmicCollectibleSource(v as typeof cosmicCollectibleSource)}
                    isDarkMode={isDarkMode}
                    options={[
                      { value: 'all', label: 'Source: All' },
                      { value: 'Lunar Credits', label: 'Lunar Credits' },
                      { value: 'Cosmocredits', label: 'Cosmocredits' },
                      { value: 'Cosmic Score', label: 'Cosmic Score' },
                    ]}
                  />
                  <ThemedSelect
                    accentColor="pink"
                    value={cosmicCollectibleCat}
                    onChange={(v) => setCosmicCollectibleCat(v as typeof cosmicCollectibleCat)}
                    isDarkMode={isDarkMode}
                    options={[
                      { value: 'all', label: 'Type: All' },
                      { value: 'Mount', label: 'Mounts' },
                      { value: 'Minion', label: 'Minions' },
                      { value: 'Orchestrion', label: 'Orchestrion Rolls' },
                      { value: 'Glamour', label: 'Glamour Sets' },
                      { value: 'Accessory', label: 'Accessories / Dyes' },
                      { value: 'Furnishing', label: 'Furnishings' },
                    ]}
                  />
                  <ThemedSelect
                    accentColor="pink"
                    value={cosmicCollectibleStatus}
                    onChange={(v) => setCosmicCollectibleStatus(v as typeof cosmicCollectibleStatus)}
                    isDarkMode={isDarkMode}
                    options={[
                      { value: 'all', label: 'Status: All' },
                      { value: 'owned', label: 'Unlocked / Owned' },
                      { value: 'pending', label: 'Pending Only' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredCosmicCollectibles.map(({ item, ownership }) => {
                  const badge = OWNERSHIP_BADGE_META[ownership];
                  return (
                    <div
                      key={item.id}
                      className={`group relative overflow-hidden text-left rounded-lg border p-3.5 flex flex-col justify-between gap-3 ${
                        ownership !== 'pending'
                          ? isDarkMode
                            ? 'bg-emerald-950/18 border-emerald-400/40'
                            : 'bg-emerald-50/70 border-emerald-300'
                          : isDarkMode
                          ? 'bg-[#0a131c]/90 border-slate-700/65 transition-colors hover:border-pink-500/50'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      {cardTopHoverEdge}
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-16 h-16 p-0 rounded-xl overflow-hidden shrink-0 border shadow-[0_2px_10px_rgba(0,0,0,0.45)] flex items-center justify-center ${
                            ownership !== 'pending'
                              ? isDarkMode
                                ? 'bg-emerald-950/40 border-emerald-400/45'
                                : 'bg-emerald-50 border-emerald-300'
                              : isDarkMode
                              ? 'bg-slate-950 border-slate-700/60'
                              : 'bg-slate-100 border-slate-300'
                          }`}
                        >
                          <XivIcon
                            iconId={item.iconId}
                            alt={item.name}
                            sizeClassName="w-full h-full"
                            imgClassName="object-cover"
                            fallback={getCollectibleFallbackIcon(item.category)}
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-sm font-bold leading-snug ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}
                              title={item.name}
                            >
                              {item.name}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border shrink-0 ${
                                isDarkMode ? badge.dark : badge.light
                              }`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            <span className={isDarkMode ? 'text-pink-400 font-medium' : 'text-pink-700 font-medium'}>
                              {item.category}
                            </span>
                            <span>·</span>
                            <span>{item.source}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Compass className="w-3 h-3" />
                              {item.zone}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className={`pt-2.5 border-t space-y-1 text-[11px] ${
                          isDarkMode ? 'border-slate-700/45' : 'border-slate-200/80'
                        }`}
                      >
                        <div className={`flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{item.vendor}</span>
                        </div>
                        <div className={`text-[10.5px] ${isDarkMode ? 'text-pink-300/80' : 'text-pink-700'}`}>
                          {item.costLabel}
                        </div>
                        {item.notes && (
                          <div className={`text-[10.5px] ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                            {item.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
