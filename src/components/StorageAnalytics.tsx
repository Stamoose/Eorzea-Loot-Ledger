import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  PieChart,
  Coins,
  Shield,
  Layers,
  HardDrive,
  History,
  Sparkles,
  ShoppingBag,
  Swords,
  Store,
  Pickaxe,
  Trash2,
  Clock,
  Search,
  RefreshCw,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  InventorySlot,
  StorageLocation,
  RecentLootEntry,
  LootAcquisitionSourceType,
  FFXIVItem,
} from '../types/ffxiv';
import { loadRetainerNames, formatContainerTimestamp } from '../services/storageService';
import { resolveItemSynchronous } from '../services/ffxivApiService';
import {
  UniversalisPriceEntry,
  UNIVERSALIS_NA_REGION,
  DEFAULT_UNIVERSALIS_WORLD,
  getAllFreshCachedPrices,
  getEffectiveMarketPrice,
  fetchUniversalisBatchPrices,
  getLastUniversalisRefreshAt,
  subscribeUniversalisRefreshAt,
} from '../services/universalisService';
import { classifyFFXIVItem, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { cleanRetainerDisplayName } from '../utils/locationHelper';
import { FFXIVItemIcon } from './FFXIVItemIcon';

interface StorageAnalyticsProps {
  inventory: InventorySlot[];
  recentLoot?: RecentLootEntry[];
  onClearRecentLoot?: () => void;
  onSelectItem?: (item: FFXIVItem) => void;
  onApplyMarketPrices?: (pricesByItemId: Record<number, UniversalisPriceEntry>) => void;
  worldName?: string;
  isDarkMode: boolean;
}

const SOURCE_FILTERS: ('All' | LootAcquisitionSourceType)[] = [
  'All',
  'Enemy / Duty Drop',
  'Raid / Trial Drop',
  'Market Board / Trade',
  'Vendor / Shop Purchase',
  'Gathered / Field Drop',
  'Quest / Coffer Reward',
];

function getSourceBadgeStyle(sourceType: LootAcquisitionSourceType, isDarkMode: boolean) {
  switch (sourceType) {
    case 'Raid / Trial Drop':
      return {
        badge: isDarkMode
          ? 'bg-cyan-950/90 text-cyan-300 border-cyan-500/40'
          : 'bg-cyan-100 text-cyan-800 border-cyan-300',
        icon: <Swords className="w-3 h-3 text-cyan-400" />,
      };
    case 'Enemy / Duty Drop':
      return {
        badge: isDarkMode
          ? 'bg-rose-950/90 text-rose-300 border-rose-500/40'
          : 'bg-rose-100 text-rose-800 border-rose-300',
        icon: <Swords className="w-3 h-3 text-rose-400" />,
      };
    case 'Market Board / Trade':
      return {
        badge: isDarkMode
          ? 'bg-amber-950/90 text-amber-300 border-amber-500/40'
          : 'bg-amber-100 text-amber-800 border-amber-300',
        icon: <ShoppingBag className="w-3 h-3 text-amber-400" />,
      };
    case 'Vendor / Shop Purchase':
      return {
        badge: isDarkMode
          ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/40'
          : 'bg-emerald-100 text-emerald-800 border-emerald-300',
        icon: <Store className="w-3 h-3 text-emerald-400" />,
      };
    case 'Gathered / Field Drop':
      return {
        badge: isDarkMode
          ? 'bg-teal-950/90 text-teal-300 border-teal-500/40'
          : 'bg-teal-100 text-teal-800 border-teal-300',
        icon: <Pickaxe className="w-3 h-3 text-teal-400" />,
      };
    case 'Quest / Coffer Reward':
    default:
      return {
        badge: isDarkMode
          ? 'bg-purple-950/90 text-purple-300 border-purple-500/40'
          : 'bg-purple-100 text-purple-800 border-purple-300',
        icon: <Sparkles className="w-3 h-3 text-purple-400" />,
      };
  }
}

function formatLocationName(loc: StorageLocation, retainerNames: Record<string, string>): string {
  if (loc === 'inventory_1') return 'Bag 1';
  if (loc === 'inventory_2') return 'Bag 2';
  if (loc === 'inventory_3') return 'Bag 3';
  if (loc === 'inventory_4') return 'Bag 4';
  if (loc === 'saddlebag') return 'Chocobo Saddlebag';
  if (loc === 'armory_chest') return 'Armoury Storage';
  if (loc === 'glamour_dresser') return 'Glamour Dresser';
  if (loc === 'armoire') return 'Armoire';
  if (loc === 'fc_chest') return 'FC Chest';
  if (loc.startsWith('retainer_')) {
    return retainerNames[loc] ? `Retainer: ${retainerNames[loc]}` : loc.replace('retainer_', 'Retainer ');
  }
  return loc;
}

export const StorageAnalytics: React.FC<StorageAnalyticsProps> = ({
  inventory,
  recentLoot = [],
  onClearRecentLoot,
  onSelectItem,
  onApplyMarketPrices,
  worldName = DEFAULT_UNIVERSALIS_WORLD,
  isDarkMode,
}) => {
  const [selectedSourceFilter, setSelectedSourceFilter] = useState<'All' | LootAcquisitionSourceType>('All');
  const [lootSearchQuery, setLootSearchQuery] = useState('');
  const [hideEmptyRetainers, setHideEmptyRetainers] = useState(false);
  const [isRefreshingPrices, setIsRefreshingPrices] = useState(false);
  const [priceRevision, setPriceRevision] = useState(0);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<number | null>(() =>
    getLastUniversalisRefreshAt()
  );
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setLastRefreshedAt(getLastUniversalisRefreshAt());
    return subscribeUniversalisRefreshAt((ts) => {
      if (isMountedRef.current) {
        setLastRefreshedAt(ts);
        setNowTick(Date.now());
      }
    });
  }, []);

  useEffect(() => {
    if (!lastRefreshedAt || nowTick - lastRefreshedAt >= 60_000) return;
    const timer = window.setInterval(() => {
      if (isMountedRef.current) {
        setNowTick(Date.now());
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [lastRefreshedAt, nowTick]);

  const getTargetMarketScope = useCallback((): string => {
    try {
      const saved =
        typeof window !== 'undefined' ? window.localStorage.getItem('ffxiv_market_scope_v1') : null;
      if (saved === 'home') {
        return worldName?.trim() || DEFAULT_UNIVERSALIS_WORLD;
      }
    } catch {
      // Ignore storage errors
    }
    return UNIVERSALIS_NA_REGION;
  }, [worldName]);

  const tradableItemIds = useMemo(() => {
    const seenIds = new Set<number>();
    const ids: number[] = [];

    inventory.forEach((slot) => {
      if (!slot || !slot.item) return;
      if (
        slot.location === 'glamour_dresser' ||
        slot.location === 'armoire' ||
        slot.location === 'equipped' ||
        slot.location === 'retainer_equipped'
      ) {
        return;
      }

      const itemId = slot.itemId || slot.item.id;
      if (!itemId || itemId <= 0 || itemId >= 500000 || seenIds.has(itemId)) return;

      const isEquipContainer = slot.location === 'armory_chest';
      const effectiveCategory = isEquipContainer
        ? 'Gear & Glamour'
        : slot.item.uiCategory ||
          (slot.item.category &&
          slot.item.category !== 'Gear & Glamour' &&
          slot.item.category !== 'Miscellany & Salvage'
            ? slot.item.category
            : undefined);

      const cls = classifyFFXIVItem(
        slot.item.name || '',
        effectiveCategory,
        slot.item.itemLevel,
        isEquipContainer || slot.item.uiCategory
          ? slot.item.equipLevel
          : (slot.item.equipLevel || 0) > 1
          ? slot.item.equipLevel
          : 0,
        slot.item.utility?.marketBoard?.isTradable,
        slot.isHQ,
        true,
        slot.item.utility?.patchVersion,
        slot.item.description
      );

      if (
        cls.isUntradable ||
        slot.item.utility?.isUntradable ||
        slot.item.utility?.marketBoard?.isTradable === false
      ) {
        return;
      }

      seenIds.add(itemId);
      ids.push(itemId);
    });

    return ids;
  }, [inventory]);

  const handleRefreshUniversalisPrices = useCallback(async () => {
    if (isRefreshingPrices || tradableItemIds.length === 0) return;
    setIsRefreshingPrices(true);
    try {
      const scopeTarget = getTargetMarketScope();
      const fetchedMap = await fetchUniversalisBatchPrices(tradableItemIds, scopeTarget, {
        forceRefresh: true,
      });
      if (!isMountedRef.current) return;
      setPriceRevision((r) => r + 1);
      if (Object.keys(fetchedMap).length > 0) {
        onApplyMarketPrices?.(fetchedMap);
      }
    } finally {
      if (isMountedRef.current) {
        setIsRefreshingPrices(false);
      }
    }
  }, [isRefreshingPrices, tradableItemIds, getTargetMarketScope, onApplyMarketPrices]);

  const cachedPrices = useMemo(() => {
    return getAllFreshCachedPrices(getTargetMarketScope());
  }, [getTargetMarketScope, priceRevision]);

  // Aggregate Metrics
  const totalItemsCount = inventory.reduce((acc, curr) => acc + (curr?.quantity || 0), 0);
  const totalGilValue = useMemo(() => {
    const homeWorld = worldName?.trim() || DEFAULT_UNIVERSALIS_WORLD;
    return inventory.reduce((acc, curr) => {
      if (!curr || !curr.item) return acc;
      if (
        curr.location === 'glamour_dresser' ||
        curr.location === 'armoire' ||
        curr.location === 'equipped' ||
        curr.location === 'retainer_equipped'
      ) {
        return acc;
      }

      const mb = curr.item.utility?.marketBoard;
      if (curr.item.utility?.isUntradable || mb?.isTradable === false) {
        return acc;
      }

      const itemId = curr.itemId || curr.item.id;
      const cached = cachedPrices[itemId];
      if (cached) {
        if (!cached.isTradable) return acc;
        const unitGil = getEffectiveMarketPrice(cached, curr.isHQ, homeWorld);
        return unitGil > 0 ? acc + unitGil * (curr.quantity || 1) : acc;
      }

      if (mb?.isTradable && mb?.isLiveUniversalis && (mb.marketEstimateGil || 0) > 0) {
        return acc + mb.marketEstimateGil! * (curr.quantity || 1);
      }
      return acc;
    }, 0);
  }, [inventory, cachedPrices, worldName]);

  const { totalGcSeals, eligibleGcPieceCount } = useMemo(() => {
    const eligibleContainers = new Set<StorageLocation>([
      'inventory_1',
      'inventory_2',
      'inventory_3',
      'inventory_4',
      'armory_chest',
    ]);

    let seals = 0;
    let pieces = 0;

    inventory.forEach((curr) => {
      if (!curr?.item || !eligibleContainers.has(curr.location)) return;
      const qty = curr.quantity || 1;

      if (curr.item.utility?.grandCompany?.sealValue && curr.item.utility.grandCompany.sealValue > 0) {
        seals += curr.item.utility.grandCompany.sealValue * qty;
        pieces += qty;
        return;
      }

      const ilvl = Number(curr.item.itemLevel || 0);
      if (ilvl <= 1) return;

      const isEquipContainer = curr.location === 'armory_chest';
      const effectiveCategory = isEquipContainer
        ? 'Gear & Glamour'
        : curr.item.uiCategory ||
          (curr.item.category &&
          curr.item.category !== 'Gear & Glamour' &&
          curr.item.category !== 'Miscellany & Salvage'
            ? curr.item.category
            : undefined);

      const cls = classifyFFXIVItem(
        curr.item.name || '',
        effectiveCategory,
        curr.item.itemLevel,
        isEquipContainer || curr.item.uiCategory
          ? curr.item.equipLevel
          : (curr.item.equipLevel || 0) > 1
          ? curr.item.equipLevel
          : 0,
        curr.item.utility?.marketBoard?.isTradable,
        curr.isHQ,
        true,
        curr.item.utility?.patchVersion,
        curr.item.description
      );

      const metadataText = [
        curr.item.utility?.verdictLabel,
        curr.item.utility?.actionLabel,
        curr.item.utility?.sourceBadge,
        curr.item.utility?.sourceOrigin,
        curr.item.category,
        cls.sourceBadge,
        cls.actionLabel,
        cls.sourceOrigin,
      ]
        .filter(Boolean)
        .join(' ');

      const isEligibleGcGear =
        /expert delivery|gc turn-?in|duty loot gear|tomestone gear|combat gear/i.test(metadataText) &&
        !cls.relicInfo &&
        (cls.authenticCategory === 'Gear & Glamour' || curr.item.category === 'Gear & Glamour');

      if (isEligibleGcGear) {
        seals += Math.round(ilvl * 5.75) * qty;
        pieces += qty;
      }
    });

    return { totalGcSeals: seals, eligibleGcPieceCount: pieces };
  }, [inventory]);

  // Category distribution
  const categoryStats: Record<string, { count: number; items: number }> = {};
  inventory.forEach((s) => {
    if (!s || !s.item) return;
    const cat = s.item.category || 'Other';
    if (!categoryStats[cat]) {
      categoryStats[cat] = { count: 0, items: 0 };
    }
    categoryStats[cat].count += s.quantity || 1;
    categoryStats[cat].items += 1;
  });

  const savedRetainers = useMemo(() => loadRetainerNames(), [inventory]);

  const slotCountsByLocation = useMemo(() => {
    const counts = new Map<string, number>();
    inventory.forEach((slot) => {
      if (!slot?.location) return;
      counts.set(slot.location, (counts.get(slot.location) || 0) + 1);
    });
    return counts;
  }, [inventory]);

  // Calculate dynamic list of all active storage locations with custom retainer names
  const bagCapacities = useMemo(() => {
    const list: { id: StorageLocation; label: string; maxSlots: number; isRetainer?: boolean }[] = [
      { id: 'inventory_1', label: 'Bag 1', maxSlots: 35 },
      { id: 'inventory_2', label: 'Bag 2', maxSlots: 35 },
      { id: 'inventory_3', label: 'Bag 3', maxSlots: 35 },
      { id: 'inventory_4', label: 'Bag 4', maxSlots: 35 },
      { id: 'saddlebag', label: 'Chocobo Saddlebag', maxSlots: 70 },
    ];

    let maxRetainerFound = 0;
    const retainerCustomNames = new Map<number, string>();

    Object.entries(savedRetainers).forEach(([key, name]) => {
      if (key.startsWith('retainer_') && typeof name === 'string') {
        const num = parseInt(key.replace('retainer_', ''), 10);
        const clean = name.trim();
        if (!isNaN(num) && num >= 1 && num <= 10 && clean && !clean.includes('Span<') && !clean.includes('System.')) {
          if (num > maxRetainerFound) maxRetainerFound = num;
          retainerCustomNames.set(num, clean);
        }
      }
    });

    inventory.forEach((slot) => {
      const targetRetLoc =
        slot.location === 'retainer_equipped' ? slot.retainerId : slot.location;
      if (targetRetLoc?.startsWith('retainer_') && targetRetLoc !== 'retainer_equipped') {
        const num = parseInt(targetRetLoc.replace('retainer_', ''), 10);
        if (!isNaN(num)) {
          if (num > maxRetainerFound) maxRetainerFound = Math.min(10, num);
          const rName = cleanRetainerDisplayName(slot.retainerName);
          if (rName && !retainerCustomNames.has(num)) {
            retainerCustomNames.set(num, rName);
          }
        }
      }
    });

    for (let i = 1; i <= maxRetainerFound; i++) {
      const customName = retainerCustomNames.get(i);
      const label = customName ? `Retainer: ${customName}` : `Retainer ${i}`;
      list.push({
        id: `retainer_${i}` as StorageLocation,
        label,
        maxSlots: 175,
        isRetainer: true,
      });
    }

    return list;
  }, [inventory, savedRetainers]);

  const equippedCountsByRetainer = useMemo(() => {
    const map = new Map<string, number>();
    const retNameToId = new Map<string, string>();
    bagCapacities.forEach((b) => {
      if (b.isRetainer && b.label.startsWith('Retainer: ')) {
        retNameToId.set(b.label.slice('Retainer: '.length).trim().toLowerCase(), b.id);
      }
    });
    inventory.forEach((slot) => {
      if (slot.location !== 'retainer_equipped') return;
      const rName = cleanRetainerDisplayName(slot.retainerName)?.toLowerCase();
      const targetId =
        (slot.retainerId && /^retainer_([1-9]|10)$/.test(slot.retainerId) ? slot.retainerId : undefined) ||
        (rName ? retNameToId.get(rName) : undefined);
      if (targetId) {
        map.set(targetId, (map.get(targetId) || 0) + 1);
      }
    });
    return map;
  }, [inventory, bagCapacities]);

  const characterBags = useMemo(
    () => bagCapacities.filter((b) => !b.isRetainer),
    [bagCapacities]
  );
  const retainerBags = useMemo(
    () => bagCapacities.filter((b) => b.isRetainer),
    [bagCapacities]
  );
  const emptyRetainerCount = useMemo(
    () => retainerBags.filter((b) => (slotCountsByLocation.get(b.id) || 0) === 0).length,
    [retainerBags, slotCountsByLocation]
  );
  const visibleRetainerBags = useMemo(
    () =>
      hideEmptyRetainers
        ? retainerBags.filter((b) => (slotCountsByLocation.get(b.id) || 0) > 0)
        : retainerBags,
    [retainerBags, hideEmptyRetainers, slotCountsByLocation]
  );
  const retainerUsedTotal = useMemo(
    () => retainerBags.reduce((sum, b) => sum + (slotCountsByLocation.get(b.id) || 0), 0),
    [retainerBags, slotCountsByLocation]
  );
  const retainerMaxTotal = retainerBags.length * 175;
  const bagsAndSaddlebagUsed = useMemo(
    () => characterBags.reduce((sum, b) => sum + (slotCountsByLocation.get(b.id) || 0), 0),
    [characterBags, slotCountsByLocation]
  );
  const bagsAndSaddlebagMax = useMemo(
    () => characterBags.reduce((sum, b) => sum + b.maxSlots, 0),
    [characterBags]
  );
  const armoryUsed = slotCountsByLocation.get('armory_chest') || 0;
  const armoryMax = 700;
  const storageUsedSlots = bagsAndSaddlebagUsed + armoryUsed + retainerUsedTotal;
  const storageTotalSlots = bagsAndSaddlebagMax + armoryMax + retainerMaxTotal;
  const storageUtilizationPct =
    storageTotalSlots > 0 ? Math.min(100, Math.round((storageUsedSlots / storageTotalSlots) * 100)) : 0;

  // Filtered Recently Looted list (newest first, max 75)
  const filteredRecentLoot = useMemo(() => {
    return recentLoot.filter((entry) => {
      if (selectedSourceFilter !== 'All' && entry.sourceType !== selectedSourceFilter) {
        return false;
      }
      if (lootSearchQuery.trim()) {
        const q = lootSearchQuery.toLowerCase();
        return (
          (entry.name || '').toLowerCase().includes(q) ||
          (entry.sourceType || '').toLowerCase().includes(q) ||
          (entry.sourceDetail || '').toLowerCase().includes(q) ||
          (entry.category || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [recentLoot, selectedSourceFilter, lootSearchQuery]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div
        className={`p-6 rounded-2xl border relative overflow-hidden shadow-md transition-all ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0C111F] via-[#0D1E16] to-[#0E281F] border-emerald-900/50 backdrop-blur-xl shadow-[0_4px_30px_rgba(16,185,129,0.18)]'
            : 'bg-gradient-to-r from-emerald-50 via-teal-50 to-white border-emerald-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold border tracking-wide ${
                  isDarkMode
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}
              >
                Vault & Market Metrics
              </span>
            </div>
            <div>
              <h1 className={`font-display text-xl font-bold tracking-[0.02em] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Storage Capacity & Gil Valuation
              </h1>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mt-0.5 max-w-xl`}>
                Aggregate breakdown of all item categories, total estimated market board liquidity, Grand Company expert delivery seals, bag occupancy, and chronological loot history.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0 self-start lg:self-auto">
            <button
              type="button"
              onClick={handleRefreshUniversalisPrices}
              disabled={isRefreshingPrices || tradableItemIds.length === 0}
              title={
                tradableItemIds.length === 0
                  ? 'No tradable items in storage to price'
                  : `Fetch live Universalis Market Board prices for ${tradableItemIds.length} tradable items`
              }
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isDarkMode
                  ? 'bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-200 border-emerald-500/40 hover:border-emerald-400/70 shadow-[0_0_14px_rgba(16,185,129,0.2)]'
                  : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-300 shadow-xs'
              }`}
            >
              <RefreshCw className={`w-4 h-4 text-emerald-400 shrink-0 ${isRefreshingPrices ? 'animate-spin' : ''}`} />
              <span>{isRefreshingPrices ? 'Refreshing Prices...' : 'Refresh Universalis Prices'}</span>
            </button>
            <span
              title={
                lastRefreshedAt
                  ? new Date(lastRefreshedAt).toLocaleString()
                  : 'No Universalis price fetch recorded yet'
              }
              className={`text-[11px] font-medium tabular-nums text-right ${
                isDarkMode ? 'text-slate-400/80' : 'text-slate-500'
              }`}
            >
              Last refreshed:{' '}
              {!lastRefreshedAt
                ? 'Never'
                : nowTick - lastRefreshedAt < 60_000
                ? 'Just now'
                : new Date(lastRefreshedAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
            </span>
          </div>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Metric 1: Total Live Market Gil */}
        <div
          className={`p-5 rounded-2xl border transition-all duration-300 ${
            isDarkMode ? 'bg-[#0A0E1A]/90 border-emerald-950/70 hover:border-amber-500/50 hover:shadow-[0_0_20px_rgba(245,158,11,0.2)] shadow-md backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Total Market Value</span>
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-amber-950/50 text-amber-300 border border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-amber-500/10 text-amber-600'}`}>
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-bold font-mono ${isDarkMode ? 'text-amber-300' : 'text-amber-600'}`}>
              {totalGilValue > 0 ? totalGilValue.toLocaleString() : '0'}{' '}
              <span className={`text-xs font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Gil</span>
            </h3>
            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
              {totalGilValue > 0
                ? 'Sum of live Universalis-looked-up tradables'
                : 'Inspect tradable items for live Universalis prices'}
            </p>
          </div>
        </div>

        {/* Metric 2: Grand Company Seals */}
        <div
          className={`p-5 rounded-2xl border transition-all duration-300 ${
            isDarkMode ? 'bg-[#0A0E1A]/90 border-emerald-950/70 hover:border-emerald-500/50 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] shadow-md backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Claimable GC Seals</span>
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'bg-emerald-500/15 text-emerald-400'}`}>
              <Shield className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold font-mono text-emerald-400">
              {totalGcSeals.toLocaleString()}{' '}
              <span className={`text-xs font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Seals</span>
            </h3>
            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
              {eligibleGcPieceCount > 0
                ? `From ${eligibleGcPieceCount.toLocaleString()} Expert Delivery gear ${eligibleGcPieceCount === 1 ? 'piece' : 'pieces'}`
                : 'No eligible Expert Delivery gear in bags'}
            </p>
          </div>
        </div>

        {/* Metric 3: Storage Utilization */}
        <div
          className={`p-5 rounded-2xl border transition-all duration-300 ${
            isDarkMode ? 'bg-[#0A0E1A]/90 border-emerald-950/70 hover:border-purple-500/50 hover:shadow-[0_0_20px_rgba(168,85,247,0.2)] shadow-md backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Storage Utilization</span>
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-purple-950/50 text-purple-300 border border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.2)]' : 'bg-purple-500/10 text-purple-600'}`}>
              <HardDrive className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-bold font-mono ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>
              {storageUtilizationPct}%{' '}
              <span className={`text-xs font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                ({storageUsedSlots.toLocaleString()} / {storageTotalSlots.toLocaleString()} slots)
              </span>
            </h3>
            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Bags {bagsAndSaddlebagUsed}/{bagsAndSaddlebagMax} · Armoury {armoryUsed}/{armoryMax}
              {retainerBags.length > 0 ? ` · Retainers ${retainerUsedTotal}/${retainerMaxTotal}` : ''}
            </p>
          </div>
        </div>

        {/* Metric 4: Total Tracked Slots */}
        <div
          className={`p-5 rounded-2xl border transition-all duration-300 ${
            isDarkMode ? 'bg-[#0A0E1A]/90 border-emerald-950/70 hover:border-emerald-500/50 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] shadow-md backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Total Tracked Items</span>
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'bg-emerald-500/10 text-emerald-600'}`}>
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-bold font-mono ${isDarkMode ? 'text-emerald-300' : 'text-slate-900'}`}>
              {totalItemsCount.toLocaleString()}{' '}
              <span className={`text-xs font-sans font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Units</span>
            </h3>
            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>In {inventory.length} unique inventory slots</p>
          </div>
        </div>
      </div>

      {/* Bag Capacity & Category Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bag Occupancy Matrix */}
        <div
          className={`p-6 rounded-2xl border space-y-4 shadow-md ${
            isDarkMode ? 'bg-[#0A0E1A]/90 border-emerald-950/70 backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <HardDrive className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
              <h4 className={`font-bold text-sm ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                Bag Occupancy & Capacity
              </h4>
            </div>
            <span className={`text-xs shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              140 Main Bag Slots
            </span>
          </div>

          <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
            {characterBags.map((bag) => {
              const currentSlots = slotCountsByLocation.get(bag.id) || 0;
              const percent = Math.min(100, Math.round((currentSlots / bag.maxSlots) * 100));

              return (
                <div key={bag.id} className="space-y-1.5">
                  <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 text-xs">
                    <span className={`font-medium break-words ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      {bag.label}
                    </span>
                    <span className={`font-mono shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      <strong className={isDarkMode ? 'text-emerald-300' : 'text-slate-700'}>{currentSlots}</strong> / {bag.maxSlots} slots ({percent}%)
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-[#07090E] border border-emerald-950/60' : 'bg-slate-100'}`}>
                    <div
                      className={`h-full transition-all duration-300 ${
                        percent >= 90
                          ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]'
                          : percent >= 60
                          ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {retainerBags.length > 0 && (
              <div
                className={`pt-3 mt-1 border-t space-y-3.5 ${
                  isDarkMode ? 'border-emerald-950/70' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      Retainers ({retainerBags.length})
                    </span>
                    <span className={`text-[11px] font-mono ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                      {retainerUsedTotal} / {retainerMaxTotal} slots
                    </span>
                  </div>

                  {emptyRetainerCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setHideEmptyRetainers((prev) => !prev)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#07090E] hover:bg-emerald-950/50 text-slate-300 border-emerald-950/80 hover:border-emerald-500/40'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {hideEmptyRetainers ? (
                        <ChevronRight className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <ChevronDown className="w-3 h-3 text-emerald-400" />
                      )}
                      <span>
                        {hideEmptyRetainers
                          ? `Show ${emptyRetainerCount} empty`
                          : `Collapse ${emptyRetainerCount} empty`}
                      </span>
                    </button>
                  )}
                </div>

                {visibleRetainerBags.length === 0 ? (
                  <div
                    className={`py-2.5 px-3 rounded-xl border text-[11px] ${
                      isDarkMode
                        ? 'bg-[#07090E]/60 border-emerald-950/60 text-slate-400'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    All {retainerBags.length} retainers are empty (0 / 175 slots).
                  </div>
                ) : (
                  visibleRetainerBags.map((bag) => {
                    const currentSlots = slotCountsByLocation.get(bag.id) || 0;
                    const equippedCount = equippedCountsByRetainer.get(bag.id) || 0;
                    const percent = Math.min(100, Math.round((currentSlots / bag.maxSlots) * 100));

                    return (
                      <div key={bag.id} className="space-y-1.5">
                        <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 text-xs">
                          <span className={`font-medium break-words inline-flex items-center gap-1.5 flex-wrap ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                            <span>{bag.label}</span>
                            {equippedCount > 0 && (
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.2 rounded border ${
                                  isDarkMode
                                    ? 'bg-violet-950/70 text-violet-300 border-violet-500/40'
                                    : 'bg-violet-50 text-violet-700 border-violet-200'
                                }`}
                              >
                                +{equippedCount} equipped
                              </span>
                            )}
                          </span>
                          <span className={`font-mono shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            <strong className={isDarkMode ? 'text-emerald-300' : 'text-slate-700'}>{currentSlots}</strong> / {bag.maxSlots} slots ({percent}%)
                          </span>
                        </div>
                        <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-[#07090E] border border-emerald-950/60' : 'bg-slate-100'}`}>
                          <div
                            className={`h-full transition-all duration-300 ${
                              percent >= 90
                                ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]'
                                : percent >= 60
                                ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                                : 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Category Breakdown */}
        <div
          className={`p-6 rounded-2xl border space-y-4 flex flex-col justify-between shadow-md min-w-0 ${
            isDarkMode ? 'bg-[#0A0E1A]/90 border-emerald-950/70 backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <PieChart className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                <h4 className={`font-bold text-sm ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  Item Category Breakdown
                </h4>
              </div>
              <span className={`text-xs shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {Object.keys(categoryStats).length} {Object.keys(categoryStats).length === 1 ? 'Type' : 'Types'}
              </span>
            </div>

            {Object.keys(categoryStats).length === 0 ? (
              <div className="p-8 rounded-xl border border-emerald-950/50 bg-[#07090E]/60 text-center text-xs text-slate-500">
                No items currently in storage. Category distribution will populate automatically once your inventory syncs.
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {Object.entries(categoryStats).map(([cat, stat]) => (
                  <div
                    key={cat}
                    className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${
                      isDarkMode ? 'bg-[#07090E] border-emerald-950/80 hover:border-emerald-500/40' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className={`font-semibold min-w-0 break-words ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>{cat}</span>
                    <div className="text-right shrink-0">
                      <span className={`font-mono font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                        {stat.count} {stat.count === 1 ? 'pc' : 'pcs'}
                      </span>
                      <span className={`text-[11px] ml-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                        ({stat.items} {stat.items === 1 ? 'slot' : 'slots'})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recently Looted Chronological Ledger (Tracks up to 75 items before rolling off) */}
      <div
        className={`p-6 rounded-2xl border space-y-4 shadow-md ${
          isDarkMode ? 'bg-[#0A0E1A]/90 border-emerald-950/70 backdrop-blur-xl' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="p-2 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-400">
                <History className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-base text-slate-100">Recently Looted & Acquired</h4>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-500/40">
                    {recentLoot.length} / 75 Tracked
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Chronological log of the latest 75 items acquired in-game—classified by enemy/duty drops, raid coffers, Market Board purchases, vendor shops, and gathering nodes.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Search within Recently Looted */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={lootSearchQuery}
                onChange={(e) => setLootSearchQuery(e.target.value)}
                placeholder="Search recent loot or source..."
                className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border outline-none transition-all ${
                  isDarkMode
                    ? 'bg-[#07090E] border-emerald-950/80 focus:border-emerald-400 text-slate-100 placeholder-slate-500'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              />
            </div>

            {recentLoot.length > 0 && onClearRecentLoot && (
              <button
                type="button"
                onClick={onClearRecentLoot}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-900/60 bg-rose-950/30 hover:bg-rose-950/60 text-rose-300 transition-colors cursor-pointer"
                title="Clear Recently Looted History"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Log</span>
              </button>
            )}
          </div>
        </div>

        {/* Source Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-emerald-950/50">
          {SOURCE_FILTERS.map((src) => {
            const isSelected = selectedSourceFilter === src;
            return (
              <button
                key={src}
                type="button"
                onClick={() => setSelectedSourceFilter(src)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                    : 'bg-[#07090E] text-slate-400 hover:text-slate-200 border border-emerald-950/60'
                }`}
              >
                {src}
              </button>
            );
          })}
        </div>

        {/* Chronological List (Up to 75 Items) */}
        {filteredRecentLoot.length === 0 ? (
          <div className="p-10 rounded-xl border border-emerald-950/60 bg-[#07090E]/70 text-center space-y-2">
            <History className="w-8 h-8 text-emerald-500/50 mx-auto" />
            <div className="text-sm font-bold text-slate-200">
              {recentLoot.length === 0 ? 'No Newly Looted Items Recorded Yet' : 'No Recent Loot Matches Filter'}
            </div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {recentLoot.length === 0
                ? 'As you loot enemies, open dungeon/raid coffers, purchase from vendors or the Market Board, or gather materials in-game, up to 75 items will be logged here in chronological order.'
                : 'Try selecting "All" or clearing your search query above.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1 custom-scrollbar">
            {filteredRecentLoot.map((entry, idx) => {
              const style = getSourceBadgeStyle(entry.sourceType, isDarkMode);
              const locLabel = formatLocationName(entry.location, savedRetainers);
              const entryCls = classifyFFXIVItem(entry.name, entry.category, entry.itemLevel, 0, undefined, entry.isHQ);
              const effectiveEntryQty = entryCls.isUnique ? 1 : (entry.quantity || 1);
              const totalGil = entry.isLiveUniversalis && entry.estimatedGil ? entry.estimatedGil * effectiveEntryQty : 0;

              return (
                <div
                  key={entry.id}
                  onClick={() => {
                    if (onSelectItem) {
                      const resolved = resolveItemSynchronous(
                        entry.itemId,
                        entry.name,
                        entry.isHQ,
                        entry.icon,
                        entry.itemLevel,
                        entry.category
                      );
                      onSelectItem(resolved);
                    }
                  }}
                  className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                    onSelectItem ? 'cursor-pointer' : ''
                  } ${
                    isDarkMode
                      ? 'bg-[#07090E]/90 border-emerald-950/80 hover:border-emerald-500/50 hover:bg-[#0D1322]'
                      : 'bg-slate-50 border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[11px] font-mono text-slate-500 w-6 text-right flex-shrink-0">
                      #{idx + 1}
                    </span>

                    <div className="flex flex-col items-center gap-1 flex-shrink-0">
                      <div className="relative flex-shrink-0">
                        <FFXIVItemIcon
                          icon={entry.icon}
                          name={entry.name}
                          itemId={entry.itemId}
                          className="w-10 h-10 rounded-lg border border-slate-700/80"
                        />
                        {entry.isHQ && (
                          <span className="absolute -top-1 -right-1 px-1 py-0.2 rounded text-[9px] font-extrabold bg-amber-400 text-black shadow">
                            HQ
                          </span>
                        )}
                      </div>
                      {shouldShowItemLevel(entry.itemLevel, entry.category, entry.name) && (
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-slate-800/90 text-indigo-300 border border-indigo-500/40 whitespace-nowrap">
                          ilvl {entry.itemLevel}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-100 break-words">
                          {entry.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          +{entry.quantity}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${style.badge}`}
                        >
                          {style.icon}
                          <span>{entry.sourceType}</span>
                        </span>
                        <span className="text-slate-400 break-words">
                          {entry.sourceDetail}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Side Metadata: Bag Location, Value & Timestamp */}
                  <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-1.5 flex-shrink-0 text-right pl-9 sm:pl-0">
                    <div className="flex items-center gap-2">
                      {totalGil > 0 && (
                        <span className="text-[11px] font-mono font-semibold text-amber-300">
                          ~{totalGil.toLocaleString()} Gil
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#0B101B] text-slate-300 border border-slate-800">
                        → {locLabel}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                      <Clock className="w-3 h-3 text-emerald-400/70" />
                      <span>{formatContainerTimestamp(entry.timestamp)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
