import React, { useState, useMemo, useEffect } from 'react';
import {
  Zap,
  Search,
  MapPin,
  ChevronDown,
  ChevronsUpDown,
  Check,
  ExternalLink,
  PackageCheck,
  Info,
} from 'lucide-react';
import { FFXIVItem, GearItem, InventorySlot } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { useViewDensity } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { EXPANSION_ORDER, ExpansionName } from '../data/relicSeriesData';
import {
  RAID_TIER_CATALOG_SORTED,
  RaidCurrencyDefinition,
  RaidCurrencyMode,
  RaidTierDefinition,
  RaidTurnInOption,
} from '../data/raidGearData';
import {
  RAID_TURN_IN_PIECES,
  RaidExchangePiece,
} from '../data/raidGearPiecesData';
import { getItemLocations, getLocationBadgeStyle } from '../utils/locationHelper';
import { RaidTierRoleMatrix } from './RaidTierRoleMatrix';
import {
  buildRaidOwnershipIndex,
  getCurrencyRedemptionStats,
  getOwnedCountForRaidCurrency,
  getTierStats,
  getTurnInPieceProgress,
  pieceMatchesRole,
  RAID_ROLE_FILTERS,
  RaidRoleFilter,
} from '../utils/raidProgressManager';

interface RaidGearTrackerProps {
  inventory: InventorySlot[];
  equippedItems?: (GearItem | null | undefined)[];
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  isDarkMode: boolean;
}

type RaidViewMode = 'all' | 'normal' | 'savage' | 'alliance';

const RAID_EXPANSIONS: ExpansionName[] = EXPANSION_ORDER.filter(
  (exp) => exp !== 'A Realm Reborn'
);

const getRoleBadgeStyle = (role: string, isDarkMode: boolean): string => {
  switch (role) {
    case 'Fending':
      return isDarkMode
        ? 'bg-sky-950/70 text-sky-300 border-sky-500/40'
        : 'bg-sky-50 text-sky-800 border-sky-200';
    case 'Healing':
      return isDarkMode
        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
        : 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Maiming':
    case 'Striking':
    case 'Scouting':
    case 'Slaying':
      return isDarkMode
        ? 'bg-rose-950/70 text-rose-300 border-rose-500/40'
        : 'bg-rose-50 text-rose-800 border-rose-200';
    case 'Aiming':
      return isDarkMode
        ? 'bg-amber-950/70 text-amber-300 border-amber-500/40'
        : 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Casting':
      return isDarkMode
        ? 'bg-purple-950/70 text-purple-300 border-purple-500/40'
        : 'bg-purple-50 text-purple-800 border-purple-200';
    default:
      return isDarkMode
        ? 'bg-slate-900 text-slate-300 border-slate-700'
        : 'bg-slate-100 text-slate-700 border-slate-300';
  }
};

const getPieceUnitLabel = (
  turnIn: RaidTurnInOption,
  count: number,
  roleFilter: RaidRoleFilter
): string => {
  if (turnIn.slotType === 'Weapon') {
    if (roleFilter === 'all') return count === 1 ? 'Job Weapon' : 'Job Weapons';
    return count === 1 ? `${roleFilter} Weapon` : `${roleFilter} Weapons`;
  }
  if (turnIn.slotType === 'Upgrade') {
    return count === 1 ? 'Upgrade' : 'Upgrades';
  }
  if (turnIn.slotType === 'Mount / Misc') {
    return count === 1 ? 'Mount' : 'Mounts';
  }
  if (roleFilter === 'all') {
    return count === 1 ? 'Role Piece' : 'Role Pieces';
  }
  return roleFilter;
};

export const RaidGearTracker: React.FC<RaidGearTrackerProps> = ({
  inventory,
  equippedItems = [],
  onSelectItem,
  isDarkMode,
}) => {
  const { viewDensity } = useViewDensity();
  const [viewMode, setViewMode] = useState<RaidViewMode>('all');
  const [selectedExpansion, setSelectedExpansion] = useState<'All' | ExpansionName>('All');
  const [selectedRole, setSelectedRole] = useState<RaidRoleFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showReadyOnly, setShowReadyOnly] = useState<boolean>(false);
  const [showLeftoversDrawer, setShowLeftoversDrawer] = useState<boolean>(false);
  const [expandedTiers, setExpandedTiers] = useState<Record<string, boolean>>({});
  const preReadyExpandedTiersRef = React.useRef<Record<string, boolean> | null>(null);
  const [expandedTurnInKeys, setExpandedTurnInKeys] = useState<Record<string, boolean>>({});
  const [tierModeOverride, setTierModeOverride] = useState<
    Record<string, 'all' | RaidCurrencyMode>
  >({});
  const [hoveredSlotState, setHoveredSlotState] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  useEffect(() => {
    if (!hoveredSlotState) return;
    const handleScrollOrResize = () => setHoveredSlotState(null);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [hoveredSlotState]);

  const ownershipIndex = useMemo(
    () => buildRaidOwnershipIndex(inventory, equippedItems),
    [inventory, equippedItems]
  );

  // Precompute stats per tier (scoped to active role filter)
  const tierStatsMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof getTierStats>> = {};
    for (const tier of RAID_TIER_CATALOG_SORTED) {
      map[tier.id] = getTierStats(tier, inventory, ownershipIndex, selectedRole);
    }
    return map;
  }, [inventory, ownershipIndex, selectedRole]);

  // Global summary KPIs
  const globalSummary = useMemo(() => {
    let totalTokensHeld = 0;
    let totalCurrencyTypesHeld = 0;
    let totalReadyTurnIns = 0;
    let totalOwnedPieces = 0;
    let totalPieces = 0;

    for (const tier of RAID_TIER_CATALOG_SORTED) {
      const st = tierStatsMap[tier.id];
      totalTokensHeld += st.totalOwnedTokens;
      totalCurrencyTypesHeld += st.ownedCurrencyTypes;
      totalReadyTurnIns += st.readyTurnInCount;
      totalOwnedPieces += st.ownedPieces;
      totalPieces += st.totalPieces;
    }

    return {
      totalTokensHeld,
      totalCurrencyTypesHeld,
      totalReadyTurnIns,
      totalOwnedPieces,
      totalPieces,
    };
  }, [tierStatsMap]);

  // Build inspectable FFXIVItem + InventorySlot for any Raid Currency
  const buildInspectableCurrency = (
    tier: RaidTierDefinition,
    currency: RaidCurrencyDefinition,
    ownedCount: number
  ): { item: FFXIVItem; slot: InventorySlot } => {
    const nameKey = currency.name.trim().toLowerCase();
    const realSlot = inventory.find(
      (s) => s.itemId === currency.itemId || s.item?.name?.trim().toLowerCase() === nameKey
    );
    const dbItem = FFXIV_DATABASE.find(
      (i) => i.id === currency.itemId || i.name.trim().toLowerCase() === nameKey
    );

    const rewardSummary = currency.turnIns
      .map((t) =>
        t.costPerTurnIn > 0
          ? `${t.costPerTurnIn}x → ${t.gearName}${t.rewardIlvl > 1 ? ` (ilvl ${t.rewardIlvl})` : ''}`
          : `${t.gearName} (4th Floor Drop)`
      )
      .join(' · ');

    const baseItem: FFXIVItem = dbItem
      ? {
          ...dbItem,
          icon: currency.icon || dbItem.icon,
          utility: {
            ...dbItem.utility,
            tradeIns: currency.turnIns
              .filter((t) => t.costPerTurnIn > 0)
              .map((t) => ({
                shopName: tier.title,
                npc: tier.vendorNpc,
                location: tier.vendorLocation,
                costsCount: t.costPerTurnIn,
                rewardItem: `${t.gearName}${t.rewardIlvl > 1 ? ` (ilvl ${t.rewardIlvl})` : ''}`,
                category: t.slotType === 'Upgrade' ? 'Other' : 'Gear',
              })),
          },
        }
      : {
          id: realSlot?.itemId || currency.itemId,
          name: currency.name,
          icon: realSlot?.item?.icon || currency.icon,
          itemLevel: realSlot?.item?.itemLevel || 1,
          rarity: realSlot?.item?.rarity || 'rare',
          category: 'Raid Totem & Token',
          description: `Raid exchange currency from ${tier.title} (${currency.sourceFloor}). ${rewardSummary}.`,
          stackSize: 999,
          canBeHQ: false,
          utility: {
            expansion: tier.expansion,
            patchVersion: tier.patchRange,
            verdict: 'raid_exchange',
            verdictLabel: `${tier.expansion} Raid Exchange Token`,
            verdictReason: `Trade at ${tier.vendorNpc} in ${tier.vendorLocation}: ${rewardSummary}.`,
            sourceOrigin: `${tier.title} (${currency.sourceFloor})`,
            isUntradable: true,
            marketBoard: { isTradable: false, marketEstimateGil: 0, vendorSellPrice: 0 },
            tradeIns: currency.turnIns
              .filter((t) => t.costPerTurnIn > 0)
              .map((t) => ({
                shopName: tier.title,
                npc: tier.vendorNpc,
                location: tier.vendorLocation,
                costsCount: t.costPerTurnIn,
                rewardItem: `${t.gearName}${t.rewardIlvl > 1 ? ` (ilvl ${t.rewardIlvl})` : ''}`,
                category: t.slotType === 'Upgrade' ? 'Other' : 'Gear',
              })),
          },
        };

    const inspectSlot: InventorySlot = realSlot
      ? {
          ...realSlot,
          item: baseItem,
          quantity: ownedCount || realSlot.quantity,
        }
      : {
          id: `raid-token-${tier.id}-${currency.itemId}`,
          location: 'inventory_1',
          itemId: baseItem.id,
          item: baseItem,
          quantity: ownedCount,
          isHQ: false,
          purposeNote: rewardSummary,
          lastUpdated: new Date().toISOString(),
        };

    return { item: baseItem, slot: inspectSlot };
  };

  // Build inspectable FFXIVItem + InventorySlot for any exchangeable gear/mount/upgrade piece
  const buildInspectablePiece = (
    tier: RaidTierDefinition,
    currency: RaidCurrencyDefinition,
    turnIn: RaidTurnInOption,
    piece: RaidExchangePiece,
    locations: ReturnType<typeof getItemLocations>
  ): { item: FFXIVItem; slot: InventorySlot } => {
    const nameKey = piece.name.trim().toLowerCase();
    const realSlot = inventory.find(
      (s) => s.itemId === piece.id || s.item?.name?.trim().toLowerCase() === nameKey
    );
    const dbItem = FFXIV_DATABASE.find(
      (i) => i.id === piece.id || i.name.trim().toLowerCase() === nameKey
    );

    const categoryLabel: FFXIVItem['category'] =
      piece.slot === 'Mount'
        ? 'Miscellany & Salvage'
        : piece.slot === 'Upgrade'
        ? 'Materia & Catalyst'
        : 'Gear & Glamour';

    const baseItem: FFXIVItem = dbItem
      ? { ...dbItem, icon: piece.icon || dbItem.icon }
      : {
          id: piece.id,
          name: piece.name,
          icon: piece.icon,
          itemLevel: piece.ilvl || 1,
          rarity: 'rare',
          category: categoryLabel,
          uiCategory: piece.slot,
          classJobCategory: piece.job ? `${piece.job} (${piece.role})` : piece.role,
          description:
            turnIn.costPerTurnIn > 0
              ? `Obtained by trading ${turnIn.costPerTurnIn}x ${currency.name} at ${tier.vendorNpc} in ${tier.vendorLocation}.`
              : `4th-floor Savage coffer / drop from ${tier.title} (${currency.sourceFloor}).`,
          stackSize: piece.slot === 'Upgrade' ? 999 : 1,
          canBeHQ: false,
          utility: {
            expansion: tier.expansion,
            patchVersion: tier.patchRange,
            verdict: 'raid_exchange',
            verdictLabel: `${tier.title} Reward`,
            verdictReason:
              turnIn.costPerTurnIn > 0
                ? `Costs ${turnIn.costPerTurnIn}x ${currency.name} (${currency.sourceFloor}) at ${tier.vendorNpc}.`
                : `Direct 4th-floor Savage drop from ${currency.sourceFloor}.`,
            sourceOrigin: `${tier.title} (${currency.sourceFloor})`,
            isUntradable: true,
            marketBoard: { isTradable: false, marketEstimateGil: 0, vendorSellPrice: 0 },
          },
        };

    const inspectSlot: InventorySlot = realSlot
      ? { ...realSlot, item: baseItem }
      : {
          id: `raid-piece-${turnIn.id}-${piece.id}`,
          location: locations[0]?.location || 'inventory_1',
          itemId: piece.id,
          item: baseItem,
          quantity: locations.reduce((sum, l) => sum + l.quantity, 0) || 0,
          isHQ: false,
          purposeNote: `${tier.title} · ${currency.name}`,
          lastUpdated: new Date().toISOString(),
        };

    return { item: baseItem, slot: inspectSlot };
  };

  // Helper to check if a currency matches search query (including individual role pieces!)
  const currencyMatchesSearch = (
    tier: RaidTierDefinition,
    currency: RaidCurrencyDefinition,
    q: string
  ): boolean => {
    if (!q) return true;
    if (
      currency.name.toLowerCase().includes(q) ||
      currency.sourceFloor.toLowerCase().includes(q) ||
      tier.title.toLowerCase().includes(q) ||
      tier.expansion.toLowerCase().includes(q) ||
      tier.vendorNpc.toLowerCase().includes(q) ||
      tier.vendorLocation.toLowerCase().includes(q)
    ) {
      return true;
    }
    return currency.turnIns.some((opt) => {
      if (opt.gearName.toLowerCase().includes(q)) return true;
      const pieces = RAID_TURN_IN_PIECES[opt.id] || [];
      return pieces.some(
        (pc) =>
          pieceMatchesRole(pc, selectedRole) &&
          (pc.name.toLowerCase().includes(q) ||
            (pc.job && pc.job.toLowerCase().includes(q)) ||
            pc.role.toLowerCase().includes(q))
      );
    });
  };

  const isCurrencyReadyToRedeem = (
    currency: RaidCurrencyDefinition,
    owned: number
  ): boolean => {
    if (owned <= 0) return false;
    return currency.turnIns.some((opt) => {
      if (opt.costPerTurnIn <= 0) return false;
      const tp = getTurnInPieceProgress(opt, owned, ownershipIndex, selectedRole);
      return tp.missingCount > 0 && tp.redeemableNow > 0;
    });
  };

  // Currencies in storage that are ready to turn in (or leftover after completing all turn-ins)
  const { readyCurrenciesBanner, readyTurnInCountInScope, leftoverCurrenciesBanner } = useMemo(() => {
    const ready: {
      tier: RaidTierDefinition;
      currency: RaidCurrencyDefinition;
      owned: number;
      readyOptions: { option: RaidTurnInOption; affordableCount: number; missingCount: number }[];
    }[] = [];
    const leftover: {
      tier: RaidTierDefinition;
      currency: RaidCurrencyDefinition;
      owned: number;
    }[] = [];

    const q = searchQuery.trim().toLowerCase();

    for (const tier of RAID_TIER_CATALOG_SORTED) {
      if (selectedExpansion !== 'All' && tier.expansion !== selectedExpansion) continue;
      if (viewMode === 'normal' && tier.raidType !== 'Normal & Savage') continue;
      if (viewMode === 'savage' && tier.raidType !== 'Normal & Savage') continue;
      if (viewMode === 'alliance' && tier.raidType !== 'Alliance Raid') continue;

      for (const currency of tier.currencies) {
        if (viewMode === 'normal' && currency.mode !== 'normal') continue;
        if (viewMode === 'savage' && currency.mode !== 'savage') continue;
        if (viewMode === 'alliance' && currency.mode !== 'alliance') continue;
        if (!currencyMatchesSearch(tier, currency, q)) continue;

        const owned = getOwnedCountForRaidCurrency(inventory, currency);
        if (owned <= 0) continue;

        const stats = getCurrencyRedemptionStats(
          currency,
          owned,
          ownershipIndex,
          selectedRole
        );
        if (stats.allTurnInsCompleted) {
          leftover.push({ tier, currency, owned });
        } else {
          const affordable = currency.turnIns
            .filter((opt) => opt.costPerTurnIn > 0)
            .map((opt) => {
              const tp = getTurnInPieceProgress(
                opt,
                owned,
                ownershipIndex,
                selectedRole
              );
              return {
                option: opt,
                affordableCount: tp.redeemableNow,
                missingCount: tp.missingCount,
              };
            })
            .filter((x) => x.missingCount > 0 && x.affordableCount > 0);
          if (affordable.length > 0) {
            ready.push({ tier, currency, owned, readyOptions: affordable });
          }
        }
      }
    }

    const totalReadyTurnInsCount = ready.reduce((sum, item) => sum + item.readyOptions.length, 0);

    return {
      readyCurrenciesBanner: ready,
      readyTurnInCountInScope: totalReadyTurnInsCount,
      leftoverCurrenciesBanner: leftover,
    };
  }, [
    inventory,
    ownershipIndex,
    selectedExpansion,
    selectedRole,
    viewMode,
    searchQuery,
  ]);

  const expansionTiers = useMemo(
    () =>
      selectedExpansion === 'All'
        ? RAID_TIER_CATALOG_SORTED
        : RAID_TIER_CATALOG_SORTED.filter((t) => t.expansion === selectedExpansion),
    [selectedExpansion]
  );

  // Filtered Raid Tiers for active filters, sorted strictly by EXPANSION_ORDER
  const scopedTiers = useMemo(() => {
    let list = [...expansionTiers];

    if (viewMode === 'normal' || viewMode === 'savage') {
      list = list.filter((t) => t.currencies.some((c) => c.mode === viewMode));
    } else if (viewMode === 'alliance') {
      list = list.filter((t) => t.raidType === 'Alliance Raid');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q) ||
          t.expansion.toLowerCase().includes(q) ||
          t.vendorNpc.toLowerCase().includes(q) ||
          t.vendorLocation.toLowerCase().includes(q) ||
          t.currencies.some((c) => currencyMatchesSearch(t, c, q))
      );
    }

    return list;
  }, [expansionTiers, viewMode, searchQuery]);

  const displayedTiers = useMemo(() => {
    if (!showReadyOnly) return scopedTiers;

    const q = searchQuery.trim().toLowerCase();
    return scopedTiers.filter((t) =>
      t.currencies.some((c) => {
        if (viewMode === 'normal' && c.mode !== 'normal') return false;
        if (viewMode === 'savage' && c.mode !== 'savage') return false;
        if (viewMode === 'alliance' && c.mode !== 'alliance') return false;
        if (!currencyMatchesSearch(t, c, q)) return false;
        const owned = getOwnedCountForRaidCurrency(inventory, c);
        return isCurrencyReadyToRedeem(c, owned);
      })
    );
  }, [
    scopedTiers,
    viewMode,
    searchQuery,
    selectedRole,
    showReadyOnly,
    inventory,
    ownershipIndex,
  ]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Control Bar */}
      <div
        className={`p-6 rounded-2xl border shadow-sm transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0B1020] via-[#0F172A] to-[#111B33] border-indigo-900/50'
            : 'bg-gradient-to-r from-slate-50 via-indigo-50/40 to-white border-slate-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <div
              className={`text-xs font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                isDarkMode ? 'text-indigo-300' : 'text-indigo-700'
              }`}
            >
              <span>Expansion Raid Exchange Ledger</span>
              <span aria-hidden="true">·</span>
              <span>Normal Tokens, Savage Books & Alliance Coins</span>
            </div>
            <h1
              className={`font-display text-xl font-bold tracking-[0.02em] ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              Raid Gear &amp; Tokens
            </h1>
            <p className={`text-xs max-w-2xl ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              8-Player Normal &amp; Savage raid tokens, Mythos books, and Alliance upgrade coins
            </p>
          </div>

          {/* Unboxed Tabular KPI Summary */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 min-w-0 font-mono tabular-nums">
            <div>
              <div className={`text-[11px] font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Tokens in Storage
              </div>
              <div className={`text-base font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                {globalSummary.totalTokensHeld}{' '}
                <span className="text-xs font-normal opacity-75">
                  ({globalSummary.totalCurrencyTypesHeld} types)
                </span>
              </div>
            </div>
            <div className={`h-8 w-px ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
            <div>
              <div className={`text-[11px] font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Ready Turn-Ins
              </div>
              <div className={`text-base font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                {globalSummary.totalReadyTurnIns}
              </div>
            </div>
            <div className={`h-8 w-px ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
            <div>
              <div className={`text-[11px] font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {selectedRole === 'all' ? 'Raid Pieces Owned' : `${selectedRole} Owned`}
              </div>
              <div className={`text-base font-bold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>
                {globalSummary.totalOwnedPieces} / {globalSummary.totalPieces}
              </div>
            </div>
          </div>
        </div>

        {/* Single Compact Horizontal Filter Toolbar */}
        <div
          className={`flex flex-wrap items-center gap-x-2.5 gap-y-2 mt-4 pt-4 border-t ${
            isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
          }`}
        >
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tier, token, job, or piece..."
              className={`w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border outline-none transition-colors ${
                isDarkMode
                  ? 'bg-[#07090E] border-slate-800 text-slate-100 placeholder-slate-500 focus:border-indigo-400'
                  : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-indigo-500'
              }`}
            />
            <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 top-2" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1.5 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Raid Type Dropdown */}
          <select
            aria-label="Filter by Raid Type"
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as RaidViewMode)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border outline-none transition-colors cursor-pointer max-w-full min-w-0 ${
              isDarkMode
                ? 'bg-[#07090E] border-slate-800 text-slate-200 focus:border-indigo-400'
                : 'bg-white border-slate-300 text-slate-800 focus:border-indigo-500'
            }`}
          >
            <option value="all">All Raid Types ({expansionTiers.length})</option>
            <option value="normal">Normal Raid Tokens</option>
            <option value="savage">Savage Books &amp; Manifestos</option>
            <option value="alliance">Alliance Coins</option>
          </select>

          {/* Expansion Dropdown */}
          <select
            aria-label="Filter by Expansion"
            value={selectedExpansion}
            onChange={(e) => setSelectedExpansion(e.target.value as 'All' | ExpansionName)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border outline-none transition-colors cursor-pointer max-w-full min-w-0 ${
              isDarkMode
                ? 'bg-[#07090E] border-slate-800 text-slate-200 focus:border-indigo-400'
                : 'bg-white border-slate-300 text-slate-800 focus:border-indigo-500'
            }`}
          >
            <option value="All">All Expansions</option>
            {RAID_EXPANSIONS.map((exp) => (
              <option key={exp} value={exp}>
                {exp}
              </option>
            ))}
          </select>

          {/* Role Dropdown */}
          <select
            aria-label="Filter by Role"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value as RaidRoleFilter)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border outline-none transition-colors cursor-pointer max-w-full min-w-0 ${
              isDarkMode
                ? 'bg-[#07090E] border-slate-800 text-slate-200 focus:border-indigo-400'
                : 'bg-white border-slate-300 text-slate-800 focus:border-indigo-500'
            }`}
          >
            {RAID_ROLE_FILTERS.map((roleOpt) => (
              <option key={roleOpt.id} value={roleOpt.id}>
                {roleOpt.id === 'all' ? 'All Roles' : roleOpt.label}
              </option>
            ))}
          </select>

          {/* Expand / Collapse All Button */}
          {displayedTiers.length > 0 && (() => {
            const expandedVisibleCount = displayedTiers.filter((t) =>
              Boolean(expandedTiers[t.id])
            ).length;
            const areAllExpanded =
              displayedTiers.length > 0 &&
              displayedTiers.every((t) => Boolean(expandedTiers[t.id]));
            const shouldCollapse = areAllExpanded || expandedVisibleCount > 1;
            return (
              <button
                type="button"
                onClick={() => {
                  setExpandedTiers((prev) => {
                    const next = { ...prev };
                    displayedTiers.forEach((t) => {
                      next[t.id] = !shouldCollapse;
                    });
                    return next;
                  });
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#07090E] text-slate-300 hover:text-indigo-200 border-slate-800 hover:border-indigo-500/50'
                    : 'bg-white text-slate-700 hover:text-indigo-700 border-slate-300 hover:border-indigo-400'
                }`}
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-indigo-400" />
                <span>{shouldCollapse ? 'Collapse All' : 'Expand All'}</span>
              </button>
            );
          })()}

          <ViewDensitySwitcher isDarkMode={isDarkMode} accent="indigo" />
        </div>
      </div>

      {/* Compact Single-Line Status Bar (Ready Turn-Ins Toggle + Collapsible Leftovers Drawer) */}
      {(readyTurnInCountInScope > 0 || leftoverCurrenciesBanner.length > 0 || showReadyOnly) && (
        <div
          className={`rounded-xl border overflow-hidden transition-colors ${
            isDarkMode
              ? 'bg-[#0B1120] border-slate-800'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span className={`font-semibold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                <span className="font-mono tabular-nums text-amber-400">
                  {readyTurnInCountInScope}
                </span>{' '}
                Ready Turn-In{readyTurnInCountInScope === 1 ? '' : 's'} Available
              </span>
              {readyCurrenciesBanner.length > 0 && (() => {
                const readyTierCount = new Set(readyCurrenciesBanner.map((r) => r.tier.id)).size;
                const totalScopedTierCount = scopedTiers.length;
                return (
                  <span className={`text-[11px] tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    · Across {readyTierCount} of {totalScopedTierCount} raid &amp; alliance tier{totalScopedTierCount === 1 ? '' : 's'}
                  </span>
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !showReadyOnly;
                  setShowReadyOnly(next);
                  if (next) {
                    preReadyExpandedTiersRef.current = { ...expandedTiers };
                    setExpandedTiers((prev) => {
                      const updated = { ...prev };
                      readyCurrenciesBanner.forEach(({ tier }) => {
                        updated[tier.id] = true;
                      });
                      return updated;
                    });
                  } else if (preReadyExpandedTiersRef.current !== null) {
                    const restored = preReadyExpandedTiersRef.current;
                    preReadyExpandedTiersRef.current = null;
                    setExpandedTiers(restored);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  showReadyOnly
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : isDarkMode
                    ? 'bg-[#07090E] border-slate-800 text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-amber-500'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>{showReadyOnly ? 'Showing Ready Only' : 'Show Ready Only'}</span>
              </button>

              {leftoverCurrenciesBanner.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowLeftoversDrawer((v) => !v)}
                  aria-expanded={showLeftoversDrawer}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    showLeftoversDrawer
                      ? isDarkMode
                        ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200'
                        : 'bg-emerald-100 border-emerald-400 text-emerald-900'
                      : isDarkMode
                      ? 'bg-[#07090E] border-slate-800 text-emerald-300 hover:border-emerald-500/50'
                      : 'bg-white border-slate-300 text-emerald-800 hover:border-emerald-400'
                  }`}
                >
                  <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    Completed Leftovers ({leftoverCurrenciesBanner.length})
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      showLeftoversDrawer ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Completed Leftovers (Safe to Discard) Drawer */}
          {showLeftoversDrawer && leftoverCurrenciesBanner.length > 0 && (
            <div
              className={`px-4 py-3 border-t space-y-2 ${
                isDarkMode
                  ? 'bg-emerald-950/15 border-emerald-500/25'
                  : 'bg-emerald-50/50 border-emerald-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className={isDarkMode ? 'text-emerald-300 font-semibold' : 'text-emerald-900 font-semibold'}>
                  Completed Turn-In Leftovers — Safe to Discard or Spend on Desynth / GC Seals
                </span>
                <span className={isDarkMode ? 'text-slate-400' : 'text-emerald-800'}>
                  Click any token to inspect
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {leftoverCurrenciesBanner.map(({ tier, currency, owned }) => {
                  const locations = getItemLocations(inventory, currency.itemId, currency.name);
                  const inspectable = buildInspectableCurrency(tier, currency, owned);
                  return (
                    <button
                      type="button"
                      key={`leftover-${tier.id}-${currency.itemId}`}
                      onClick={() => {
                        setHoveredSlotState(null);
                        onSelectItem(inspectable.item, inspectable.slot);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-2 text-xs transition-colors cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#07090E] border-emerald-500/35 hover:border-emerald-400 text-emerald-200'
                          : 'bg-white border-emerald-300 hover:border-emerald-500 text-emerald-900'
                      }`}
                    >
                      <FFXIVItemIcon
                        icon={inspectable.item.icon}
                        name={currency.name}
                        itemId={currency.itemId}
                        category="Raid Totem & Token"
                        sizeClassName="w-5 h-5"
                      />
                      <span className="font-semibold">{currency.name}</span>
                      <span className="font-mono tabular-nums text-amber-400 font-bold">
                        {owned}x
                      </span>
                      <span className="text-[11px] opacity-75">
                        · {locations.map((l) => l.label).join(', ')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* RAID TIER LEDGER CARDS */}
      {displayedTiers.length > 0 ? (
        <div className="space-y-4">
          {displayedTiers.map((tier) => {
            const tierStats = tierStatsMap[tier.id];
            const isCollapsed = !expandedTiers[tier.id];
            const hasNormalAndSavage =
              tier.currencies.some((c) => c.mode === 'normal') &&
              tier.currencies.some((c) => c.mode === 'savage');

            const defaultSubMode: 'all' | RaidCurrencyMode =
              viewMode === 'normal'
                ? 'normal'
                : viewMode === 'savage'
                ? 'savage'
                : viewMode === 'alliance'
                ? 'alliance'
                : 'all';
            const activeSubMode = tierModeOverride[tier.id] || defaultSubMode;

            const q = searchQuery.trim().toLowerCase();
            const visibleCurrencies = tier.currencies.filter((c) => {
              if (activeSubMode !== 'all' && c.mode !== activeSubMode) return false;
              if (!currencyMatchesSearch(tier, c, q)) return false;
              if (showReadyOnly) {
                const ownedCount = getOwnedCountForRaidCurrency(inventory, c);
                return isCurrencyReadyToRedeem(c, ownedCount);
              }
              return true;
            });

            const tierPercent =
              tierStats.totalPieces > 0
                ? Math.round((tierStats.ownedPieces / tierStats.totalPieces) * 100)
                : 0;

            return (
              <section
                id={`raid-tier-${tier.id}`}
                key={tier.id}
                className={`rounded-2xl border overflow-hidden transition-colors ${
                  tierStats.isCompletedTier
                    ? isDarkMode
                      ? 'bg-[#0A1112] border-emerald-500/40 hover:border-emerald-400/60'
                      : 'bg-emerald-50/30 border-emerald-300 hover:border-emerald-400'
                    : isDarkMode
                    ? 'bg-[#0A0E1A] border-slate-800 hover:border-indigo-500/40'
                    : 'bg-white border-slate-200 hover:border-indigo-300'
                }`}
              >
                {/* Full-Row Clickable Tier Header */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={!isCollapsed}
                  onClick={() =>
                    setExpandedTiers((prev) => ({
                      ...prev,
                      [tier.id]: !prev[tier.id],
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedTiers((prev) => ({
                        ...prev,
                        [tier.id]: !prev[tier.id],
                      }));
                    }
                  }}
                  className={`w-full text-left p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
                    isDarkMode ? 'hover:bg-slate-900/50' : 'hover:bg-slate-50/80'
                  } ${
                    !isCollapsed
                      ? isDarkMode
                        ? 'border-b border-slate-800/90'
                        : 'border-b border-slate-200'
                      : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div
                      className={`font-readable flex flex-wrap items-center gap-2 text-[13px] tracking-[0.01em] ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      <span className={`font-sans text-xs tracking-normal font-semibold ${isDarkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>
                        {tier.expansion}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Patch {tier.patchRange}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tier.raidType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tier.ilvlRange}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        {tier.vendorNpc} ({tier.vendorLocation})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2
                        className={`font-display text-lg font-bold tracking-[0.02em] ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {tier.title}
                      </h2>
                      <span className={`font-readable text-[13px] tracking-[0.01em] break-words ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        {tier.subtitle}
                      </span>
                    </div>
                  </div>

                  {/* Right Side Summary Telemetry, Progress & Minimalist Chevron */}
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 min-w-0 max-w-full justify-between lg:justify-end">
                    <div
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono tabular-nums flex items-center gap-2 whitespace-nowrap ${
                        tierStats.readyTurnInCount > 0
                          ? isDarkMode
                            ? 'bg-amber-950/35 border-amber-500/40 text-amber-300'
                            : 'bg-amber-50 border-amber-300 text-amber-800'
                          : tierStats.totalOwnedTokens > 0
                          ? isDarkMode
                            ? 'bg-indigo-950/35 border-indigo-500/40 text-indigo-200'
                            : 'bg-indigo-50 border-indigo-200 text-indigo-800'
                          : isDarkMode
                          ? 'bg-slate-900/70 border-slate-800 text-slate-400'
                          : 'bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      <span>
                        <strong>{tierStats.totalOwnedTokens}</strong> Held
                      </span>
                      {tierStats.readyTurnInCount > 0 && (
                        <>
                          <span aria-hidden="true" className="opacity-50">·</span>
                          <span className={isDarkMode ? 'text-emerald-300 font-semibold' : 'text-emerald-700 font-semibold'}>
                            {tierStats.readyTurnInCount} Ready
                          </span>
                        </>
                      )}
                    </div>

                    <div className="w-44 shrink-0 text-right font-mono tabular-nums space-y-1">
                      <div className="text-xs font-bold whitespace-nowrap tabular-nums">
                        <span
                          className={`tabular-nums ${
                            tierStats.isCompletedTier
                              ? 'text-emerald-400'
                              : isDarkMode
                              ? 'text-slate-100'
                              : 'text-slate-900'
                          }`}
                        >
                          {tierStats.ownedPieces} / {tierStats.totalPieces}{' '}
                          {selectedRole === 'all' ? 'Pieces' : selectedRole}
                        </span>
                        <span
                          className={`ml-1.5 text-[11px] font-normal tabular-nums ${
                            isDarkMode ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          ({tierPercent}%)
                        </span>
                      </div>
                      <div
                        className={`w-full h-2 rounded-full overflow-hidden ${
                          isDarkMode ? 'bg-slate-900' : 'bg-slate-200'
                        }`}
                      >
                        <div
                          className={`h-full transition-all duration-200 ${
                            tierStats.isCompletedTier
                              ? 'bg-emerald-500'
                              : 'bg-gradient-to-r from-indigo-500 to-sky-400'
                          }`}
                          style={{ width: `${tierPercent}%` }}
                        />
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        !isCollapsed
                          ? isDarkMode
                            ? 'rotate-180 text-indigo-300'
                            : 'rotate-180 text-indigo-600'
                          : isDarkMode
                          ? 'text-slate-400'
                          : 'text-slate-500'
                      }`}
                    />
                  </div>
                </div>

                {!isCollapsed && (
                  <div className="divide-y divide-slate-800/70">
                    {tier.raidType === 'Normal & Savage' && (
                      <RaidTierRoleMatrix
                        tier={tier}
                        inventory={inventory}
                        ownershipIndex={ownershipIndex}
                        selectedRole={selectedRole}
                        onSelectItem={onSelectItem}
                        onHoverSlot={(slot, rect) => setHoveredSlotState({ slot, rect })}
                        onLeaveSlot={(slotId) =>
                          setHoveredSlotState((prev) =>
                            prev?.slot.id === slotId ? null : prev
                          )
                        }
                        isDarkMode={isDarkMode}
                      />
                    )}

                    {/* Sub-Toolbar for Normal vs Savage inside the Tier */}
                    <div
                      className={`px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 ${
                        isDarkMode ? 'bg-[#070A12]' : 'bg-slate-50/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
                          Tokens Held in Storage:{' '}
                          <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                            {tierStats.totalOwnedTokens}
                          </strong>
                        </span>
                        {tierStats.readyTurnInCount > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-amber-400 font-semibold">
                              {tierStats.readyTurnInCount} turn-in{tierStats.readyTurnInCount > 1 ? 's' : ''} ready to redeem
                            </span>
                          </>
                        )}
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className={`font-sans text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          Click any turn-in row to expand role pieces &amp; token math
                        </span>
                      </div>

                      {hasNormalAndSavage && (
                        <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-slate-900/90 border border-slate-800 max-w-full">
                          {(
                            [
                              { id: 'all', label: 'All Currencies' },
                              { id: 'normal', label: 'Normal Tokens' },
                              { id: 'savage', label: 'Savage Books' },
                            ] as const
                          ).map((opt) => (
                            <button
                              type="button"
                              key={opt.id}
                              onClick={() =>
                                setTierModeOverride((prev) => ({
                                  ...prev,
                                  [tier.id]: opt.id,
                                }))
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                activeSubMode === opt.id
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Flattened Raid Token Cards (2-Column Grid) */}
                    <div
                      className={`p-4 grid grid-cols-1 xl:grid-cols-2 gap-3 items-start ${
                        isDarkMode ? 'bg-[#070A12]/40' : 'bg-slate-50/40'
                      }`}
                    >
                      {visibleCurrencies.map((currency) => {
                        const owned = getOwnedCountForRaidCurrency(inventory, currency);
                        const locations = getItemLocations(inventory, currency.itemId, currency.name);
                        const cStats = getCurrencyRedemptionStats(
                          currency,
                          owned,
                          ownershipIndex,
                          selectedRole
                        );
                        const inspectable = buildInspectableCurrency(tier, currency, owned);
                        const hasAnyRedeemable = isCurrencyReadyToRedeem(currency, owned);

                        return (
                          <div
                            key={`${tier.id}-${currency.itemId}`}
                            className={`rounded-xl border overflow-hidden transition-colors ${
                              cStats.allTurnInsCompleted
                                ? isDarkMode
                                  ? 'bg-emerald-950/15 border-emerald-500/35'
                                  : 'bg-emerald-50/40 border-emerald-300'
                                : hasAnyRedeemable
                                ? isDarkMode
                                  ? 'bg-[#0B1122] border-indigo-500/45'
                                  : 'bg-indigo-50/35 border-indigo-300'
                                : isDarkMode
                                ? 'bg-[#0B101D] border-slate-800/90 hover:border-slate-700'
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {/* Token Identity Header: Icon, Name, Floor & Storage Pill */}
                            <div
                              onClick={() => {
                                setHoveredSlotState(null);
                                onSelectItem(inspectable.item, inspectable.slot);
                              }}
                              onMouseEnter={(e) => {
                                setHoveredSlotState({
                                  slot: inspectable.slot,
                                  rect: e.currentTarget.getBoundingClientRect(),
                                });
                              }}
                              onMouseLeave={() => {
                                setHoveredSlotState((prev) =>
                                  prev?.slot.id === inspectable.slot.id ? null : prev
                                );
                              }}
                              className={`${
                                viewDensity === 'detailed' ? 'px-3.5 py-2.5' : 'px-3 py-1.5'
                              } flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 cursor-pointer group transition-colors ${
                                isDarkMode ? 'hover:bg-slate-900/35' : 'hover:bg-slate-50'
                              }`}
                              title={`Click to inspect ${currency.name}`}
                            >
                              <div className="flex items-center gap-2 min-w-[160px] flex-1">
                                <FFXIVItemIcon
                                  icon={inspectable.item.icon}
                                  name={currency.name}
                                  itemId={currency.itemId}
                                  category="Raid Totem & Token"
                                  sizeClassName={viewDensity === 'detailed' ? 'w-8 h-8 shrink-0' : 'w-6 h-6 shrink-0'}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`font-bold text-xs break-words transition-colors ${
                                        isDarkMode
                                          ? 'text-slate-100 group-hover:text-indigo-300'
                                          : 'text-slate-900 group-hover:text-indigo-700'
                                      }`}
                                    >
                                      {currency.name}
                                    </span>
                                    <ExternalLink className="w-3 h-3 text-indigo-400/70 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                    <span
                                      className={
                                        currency.mode === 'savage'
                                          ? 'text-amber-300 font-medium'
                                          : currency.mode === 'alliance'
                                          ? 'text-sky-300 font-medium'
                                          : 'text-indigo-300 font-medium'
                                      }
                                    >
                                      {currency.sourceFloor}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Compact Storage Location Pills */}
                              <div className="flex flex-wrap items-center justify-end gap-1 min-w-0 max-w-full">
                                {locations.length === 0 ? (
                                  <span className="text-[10px] font-mono tabular-nums text-slate-500">
                                    0 in bags
                                  </span>
                                ) : (
                                  locations.map((loc, idx) => (
                                    <span
                                      key={idx}
                                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium border whitespace-nowrap ${getLocationBadgeStyle(
                                        loc.location,
                                        Boolean(loc.isRetainer),
                                        isDarkMode
                                      )}`}
                                    >
                                      {loc.label}:{' '}
                                      <strong className="font-mono tabular-nums">
                                        {loc.quantity}x
                                      </strong>
                                    </span>
                                  ))
                                )}
                              </div>
                            </div>

                            {/* Exchange Reward Rows with Inline Role-Piece Accordion */}
                            {currency.turnIns.map((turnIn) => {
                              const tp = getTurnInPieceProgress(
                                turnIn,
                                owned,
                                ownershipIndex,
                                selectedRole
                              );
                              const isDone = tp.isComplete;
                              const isDropOnly = turnIn.costPerTurnIn === 0;
                              const isReady =
                                !isDone && !isDropOnly && tp.redeemableNow > 0;
                              const unitLabel = getPieceUnitLabel(
                                turnIn,
                                tp.totalCount,
                                selectedRole
                              );
                              const hasInlinePieces = tp.pieces.length > 0;
                              const turnInKey = `${tier.id}:${currency.itemId}:${turnIn.id}`;
                              const isExpandedInline = Boolean(
                                expandedTurnInKeys[turnInKey]
                              );

                              return (
                                <div
                                  key={turnIn.id}
                                  className={`border-t ${
                                    isDarkMode ? 'border-slate-800/75' : 'border-slate-200/80'
                                  }`}
                                >
                                  <div
                                    role={hasInlinePieces ? 'button' : undefined}
                                    tabIndex={hasInlinePieces ? 0 : undefined}
                                    aria-expanded={
                                      hasInlinePieces ? isExpandedInline : undefined
                                    }
                                    onClick={() => {
                                      if (hasInlinePieces) {
                                        setHoveredSlotState(null);
                                        setExpandedTurnInKeys((prev) => ({
                                          ...prev,
                                          [turnInKey]: !prev[turnInKey],
                                        }));
                                      }
                                    }}
                                    onKeyDown={(e) => {
                                      if (
                                        hasInlinePieces &&
                                        (e.key === 'Enter' || e.key === ' ')
                                      ) {
                                        e.preventDefault();
                                        setHoveredSlotState(null);
                                        setExpandedTurnInKeys((prev) => ({
                                          ...prev,
                                          [turnInKey]: !prev[turnInKey],
                                        }));
                                      }
                                    }}
                                    className={`${
                                      viewDensity === 'detailed' ? 'px-3.5 py-2.5' : 'px-3 py-1.5'
                                    } flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 transition-colors ${
                                      isExpandedInline
                                        ? isDarkMode
                                          ? 'bg-indigo-950/40'
                                          : 'bg-indigo-50/80'
                                        : ''
                                    } ${
                                      hasInlinePieces
                                        ? isDarkMode
                                          ? 'cursor-pointer hover:bg-slate-900/55'
                                          : 'cursor-pointer hover:bg-slate-100/75'
                                        : ''
                                    }`}
                                  >
                                    <div className="min-w-[140px] flex-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                      <span
                                        className={`font-semibold break-words ${
                                          isDone
                                            ? isDarkMode
                                              ? 'text-emerald-300'
                                              : 'text-emerald-800'
                                            : isDarkMode
                                            ? 'text-slate-100'
                                            : 'text-slate-900'
                                        }`}
                                      >
                                        {turnIn.gearName}
                                      </span>
                                      {turnIn.rewardIlvl > 1 && (
                                        <span
                                          className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                                            isDarkMode
                                              ? 'bg-indigo-950/60 text-indigo-300 border-indigo-500/35'
                                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                          }`}
                                        >
                                          ilvl {turnIn.rewardIlvl}
                                        </span>
                                      )}
                                      <span
                                        className={`font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                                          isDone
                                            ? isDarkMode
                                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                                              : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                            : tp.ownedCount > 0
                                            ? isDarkMode
                                              ? 'bg-indigo-950/60 text-indigo-200 border-indigo-500/40'
                                              : 'bg-indigo-100 text-indigo-800 border-indigo-300'
                                            : isDarkMode
                                            ? 'bg-slate-900/80 text-slate-300 border-slate-700/80'
                                            : 'bg-slate-100 text-slate-700 border-slate-300'
                                        }`}
                                      >
                                        {tp.ownedCount} / {tp.totalCount} {unitLabel}
                                      </span>
                                    </div>

                                    {/* Right Controls: Live Deterministic Status Pill + Accordion Chevron */}
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      {isDone ? (
                                        <span
                                          className={`px-2 py-1 rounded-md text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap ${
                                            isDarkMode
                                              ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-300'
                                              : 'bg-emerald-100 border-emerald-300 text-emerald-800'
                                          }`}
                                        >
                                          <Check className="w-3 h-3 shrink-0" />
                                          <span>Owned</span>
                                        </span>
                                      ) : isReady ? (
                                        <span
                                          className={`px-2 py-1 rounded-md text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap font-mono tabular-nums ${
                                            isDarkMode
                                              ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                                              : 'bg-amber-50 border-amber-300 text-amber-800'
                                          }`}
                                        >
                                          <Zap className="w-3 h-3 shrink-0" />
                                          <span>
                                            {tp.totalCount > 1
                                              ? `Ready (${tp.redeemableNow}x)`
                                              : 'Ready to Redeem'}
                                          </span>
                                        </span>
                                      ) : isDropOnly ? (
                                        <span
                                          className={`px-2 py-1 rounded-md text-[11px] font-medium border whitespace-nowrap ${
                                            isDarkMode
                                              ? 'bg-slate-900/80 border-slate-800 text-slate-400'
                                              : 'bg-slate-100 border-slate-200 text-slate-600'
                                          }`}
                                        >
                                          Drop Only
                                        </span>
                                      ) : (
                                        <span
                                          className={`px-2 py-1 rounded-md text-[11px] font-medium border whitespace-nowrap ${
                                            isDarkMode
                                              ? 'bg-slate-900/80 border-slate-800 text-slate-400'
                                              : 'bg-slate-100 border-slate-200 text-slate-600'
                                          }`}
                                        >
                                          Missing
                                        </span>
                                      )}

                                      {hasInlinePieces && (
                                        <div
                                          className={`p-1 rounded-md transition-colors ${
                                            isExpandedInline
                                              ? 'text-indigo-400'
                                              : isDarkMode
                                              ? 'text-slate-400'
                                              : 'text-slate-500'
                                          }`}
                                          title={
                                            isExpandedInline
                                              ? 'Collapse role gear breakdown'
                                              : 'Expand role gear breakdown'
                                          }
                                        >
                                          <ChevronDown
                                            className={`w-4 h-4 transition-transform duration-200 ${
                                              isExpandedInline ? 'rotate-180' : ''
                                            }`}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Inline Role-Piece Accordion Tray */}
                                  {isExpandedInline && hasInlinePieces && (
                                    <div
                                      className={`px-3.5 pb-3 pt-2.5 border-t space-y-2 ${
                                        isDarkMode
                                          ? 'bg-[#070A13]/90 border-slate-800/80'
                                          : 'bg-slate-50/90 border-slate-200/80'
                                      }`}
                                    >
                                      {/* Compact Token Math Strip */}
                                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          {isDropOnly ? (
                                            <span
                                              className={`font-sans font-medium ${
                                                isDone
                                                  ? 'text-emerald-400'
                                                  : isDarkMode
                                                  ? 'text-slate-300'
                                                  : 'text-slate-700'
                                              }`}
                                            >
                                              {isDone
                                                ? 'Detected automatically in storage'
                                                : '4th Floor Savage Coffer / Direct Drop (0 books)'}
                                            </span>
                                          ) : isDone ? (
                                            <span className="text-emerald-400 font-sans font-medium">
                                              All {tp.totalCount} {unitLabel.toLowerCase()} owned ·{' '}
                                              {turnIn.costPerTurnIn} token
                                              {turnIn.costPerTurnIn === 1 ? '' : 's'} each
                                            </span>
                                          ) : (
                                            <>
                                              <span
                                                className={
                                                  owned >= tp.tokensNeededForMissing
                                                    ? 'text-emerald-400 font-semibold'
                                                    : owned >= turnIn.costPerTurnIn
                                                    ? 'text-amber-300 font-semibold'
                                                    : isDarkMode
                                                    ? 'text-slate-200'
                                                    : 'text-slate-800'
                                                }
                                              >
                                                {tp.missingCount} missing × {turnIn.costPerTurnIn} ={' '}
                                                {tp.tokensNeededForMissing} needed
                                              </span>
                                              <span aria-hidden="true" className="text-slate-500">
                                                ·
                                              </span>
                                              {owned >= tp.tokensNeededForMissing ? (
                                                <span className="text-emerald-400 font-sans font-medium">
                                                  Covered by {owned}x owned
                                                </span>
                                              ) : tp.redeemableNow > 0 ? (
                                                <span className="text-amber-300 font-sans font-medium">
                                                  {owned}x owned ({tp.redeemableNow}x ready · need{' '}
                                                  {tp.shortfallForAll} more)
                                                </span>
                                              ) : (
                                                <span className="text-slate-400 font-sans">
                                                  {owned}x owned · need{' '}
                                                  {Math.max(0, turnIn.costPerTurnIn - owned)} more for 1
                                                </span>
                                              )}
                                            </>
                                          )}
                                        </div>
                                        {turnIn.notes && (
                                          <span
                                            className={`font-sans text-[10px] ${
                                              isDarkMode ? 'text-slate-400' : 'text-slate-600'
                                            }`}
                                          >
                                            {turnIn.notes}
                                          </span>
                                        )}
                                      </div>

                                      {/* Exchangeable Pieces List / Grid */}
                                      <div
                                        className={
                                          viewDensity === 'grid'
                                            ? 'grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5'
                                            : 'space-y-1.5'
                                        }
                                      >
                                        {tp.pieces.map((ps) => {
                                          const { piece, isOwned, locations: pieceLocs } = ps;
                                          const canRedeemPiece =
                                            !isOwned &&
                                            !isDropOnly &&
                                            owned >= turnIn.costPerTurnIn;
                                          const pieceInspectable = buildInspectablePiece(
                                            tier,
                                            currency,
                                            turnIn,
                                            piece,
                                            pieceLocs
                                          );

                                          if (viewDensity === 'grid') {
                                            return (
                                              <button
                                                key={`${turnIn.id}-${piece.id}`}
                                                type="button"
                                                onClick={() => {
                                                  setHoveredSlotState(null);
                                                  onSelectItem(
                                                    pieceInspectable.item,
                                                    pieceInspectable.slot
                                                  );
                                                }}
                                                onMouseEnter={(e) => {
                                                  setHoveredSlotState({
                                                    slot: pieceInspectable.slot,
                                                    rect: e.currentTarget.getBoundingClientRect(),
                                                  });
                                                }}
                                                onMouseLeave={() => {
                                                  setHoveredSlotState((prev) =>
                                                    prev?.slot.id === pieceInspectable.slot.id
                                                      ? null
                                                      : prev
                                                  );
                                                }}
                                                className={`group relative aspect-square rounded-xl border p-1 transition-all cursor-pointer flex items-center justify-center ${
                                                  isOwned
                                                    ? isDarkMode
                                                      ? 'bg-emerald-950/20 border-emerald-500/45 hover:border-emerald-400'
                                                      : 'bg-emerald-50/80 border-emerald-300 hover:border-emerald-400'
                                                    : canRedeemPiece
                                                    ? isDarkMode
                                                      ? 'bg-amber-950/20 border-amber-500/45 hover:border-amber-400'
                                                      : 'bg-amber-50/70 border-amber-300 hover:border-amber-400'
                                                    : isDarkMode
                                                    ? 'bg-[#090D18] border-slate-800/90 hover:border-indigo-400/60'
                                                    : 'bg-white border-slate-200 hover:border-indigo-400'
                                                }`}
                                              >
                                                <FFXIVItemIcon
                                                  icon={piece.icon}
                                                  name={piece.name}
                                                  itemId={piece.id}
                                                  category={pieceInspectable.item.category}
                                                  sizeClassName="w-full h-full"
                                                />
                                                <span className="absolute top-0.5 left-0.5 px-1 rounded text-[8px] font-bold bg-black/80 text-slate-200 leading-tight pointer-events-none">
                                                  {piece.job || piece.role.slice(0, 3)}
                                                </span>
                                                <span
                                                  className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-black/60 pointer-events-none ${
                                                    isOwned
                                                      ? 'bg-emerald-400'
                                                      : canRedeemPiece
                                                      ? 'bg-amber-400'
                                                      : 'bg-slate-600'
                                                  }`}
                                                />
                                              </button>
                                            );
                                          }

                                          if (viewDensity === 'compact') {
                                            return (
                                              <div
                                                key={`${turnIn.id}-${piece.id}`}
                                                onClick={() => {
                                                  setHoveredSlotState(null);
                                                  onSelectItem(
                                                    pieceInspectable.item,
                                                    pieceInspectable.slot
                                                  );
                                                }}
                                                onMouseEnter={(e) => {
                                                  setHoveredSlotState({
                                                    slot: pieceInspectable.slot,
                                                    rect: e.currentTarget.getBoundingClientRect(),
                                                  });
                                                }}
                                                onMouseLeave={() => {
                                                  setHoveredSlotState((prev) =>
                                                    prev?.slot.id === pieceInspectable.slot.id
                                                      ? null
                                                      : prev
                                                  );
                                                }}
                                                className={`min-h-[34px] px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                                  isOwned
                                                    ? isDarkMode
                                                      ? 'bg-emerald-950/15 border-emerald-500/35'
                                                      : 'bg-emerald-50/70 border-emerald-200'
                                                    : canRedeemPiece
                                                    ? isDarkMode
                                                      ? 'bg-amber-950/10 border-amber-500/30 hover:border-amber-400/50'
                                                      : 'bg-amber-50/40 border-amber-200 hover:border-amber-300'
                                                    : isDarkMode
                                                    ? 'bg-[#090D18] border-slate-800/90 hover:border-slate-700'
                                                    : 'bg-white border-slate-200 hover:border-slate-300'
                                                }`}
                                              >
                                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                                  <FFXIVItemIcon
                                                    icon={piece.icon}
                                                    name={piece.name}
                                                    itemId={piece.id}
                                                    category={pieceInspectable.item.category}
                                                    sizeClassName="w-6 h-6 shrink-0"
                                                  />
                                                  <span
                                                    className={`text-xs font-semibold truncate min-w-0 ${
                                                      isOwned
                                                        ? isDarkMode
                                                          ? 'text-emerald-200'
                                                          : 'text-emerald-900'
                                                        : isDarkMode
                                                        ? 'text-slate-100'
                                                        : 'text-slate-900'
                                                    }`}
                                                    title={piece.name}
                                                  >
                                                    {piece.name}
                                                  </span>
                                                  <span
                                                    className={`hidden sm:inline-block text-[10px] font-semibold px-1.5 py-0.2 rounded border whitespace-nowrap shrink-0 ${getRoleBadgeStyle(
                                                      piece.role,
                                                      isDarkMode
                                                    )}`}
                                                  >
                                                    {piece.job
                                                      ? `${piece.job} · ${piece.role}`
                                                      : piece.role === 'All'
                                                      ? piece.slot
                                                      : `${piece.slot} · ${piece.role}`}
                                                  </span>
                                                  <span
                                                    className={`hidden md:inline text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
                                                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                                                    }`}
                                                  >
                                                    {turnIn.costPerTurnIn > 0
                                                      ? `${turnIn.costPerTurnIn}x`
                                                      : 'Drop'}
                                                  </span>
                                                </div>

                                                <div className="flex items-center gap-1 shrink-0">
                                                  {isOwned ? (
                                                    <>
                                                      {pieceLocs[0] && (
                                                        <span
                                                          className={`hidden sm:inline-block text-[10px] px-1.5 py-0.2 rounded font-medium border whitespace-nowrap ${getLocationBadgeStyle(
                                                            pieceLocs[0].location,
                                                            Boolean(pieceLocs[0].isRetainer),
                                                            isDarkMode
                                                          )}`}
                                                        >
                                                          {pieceLocs[0].label}
                                                          {pieceLocs.length > 1 ? ` +${pieceLocs.length - 1}` : ''}
                                                        </span>
                                                      )}
                                                      <span
                                                        className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border flex items-center gap-1 whitespace-nowrap ${
                                                          isDarkMode
                                                            ? 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40'
                                                            : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                                        }`}
                                                      >
                                                        <Check className="w-3 h-3" />
                                                        <span>Owned</span>
                                                      </span>
                                                    </>
                                                  ) : canRedeemPiece ? (
                                                    <span
                                                      className={`text-[10px] px-1.5 py-0.2 rounded font-semibold border flex items-center gap-1 whitespace-nowrap ${
                                                        isDarkMode
                                                          ? 'bg-amber-500/15 text-amber-300 border-amber-400/50'
                                                          : 'bg-amber-50 text-amber-800 border-amber-300'
                                                      }`}
                                                    >
                                                      <Zap className="w-3 h-3" />
                                                      <span>Ready</span>
                                                    </span>
                                                  ) : (
                                                    <span
                                                      className={`text-[10px] px-1.5 py-0.2 rounded font-medium border whitespace-nowrap ${
                                                        isDarkMode
                                                          ? 'bg-slate-900/80 text-slate-400 border-slate-800'
                                                          : 'bg-slate-100 text-slate-600 border-slate-200'
                                                      }`}
                                                    >
                                                      Missing
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          }

                                          return (
                                            <div
                                              key={`${turnIn.id}-${piece.id}`}
                                              className={`px-2.5 py-2 rounded-lg border flex flex-wrap items-center justify-between gap-x-2 gap-y-2 transition-colors ${
                                                isOwned
                                                  ? isDarkMode
                                                    ? 'bg-emerald-950/15 border-emerald-500/35'
                                                    : 'bg-emerald-50/70 border-emerald-200'
                                                  : canRedeemPiece
                                                  ? isDarkMode
                                                    ? 'bg-amber-950/10 border-amber-500/30 hover:border-amber-400/50'
                                                    : 'bg-amber-50/40 border-amber-200 hover:border-amber-300'
                                                  : isDarkMode
                                                  ? 'bg-[#090D18] border-slate-800/90 hover:border-slate-700'
                                                  : 'bg-white border-slate-200 hover:border-slate-300'
                                              }`}
                                            >
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setHoveredSlotState(null);
                                                  onSelectItem(
                                                    pieceInspectable.item,
                                                    pieceInspectable.slot
                                                  );
                                                }}
                                                onMouseEnter={(e) => {
                                                  setHoveredSlotState({
                                                    slot: pieceInspectable.slot,
                                                    rect: e.currentTarget.getBoundingClientRect(),
                                                  });
                                                }}
                                                onMouseLeave={() => {
                                                  setHoveredSlotState((prev) =>
                                                    prev?.slot.id === pieceInspectable.slot.id
                                                      ? null
                                                      : prev
                                                  );
                                                }}
                                                className="flex items-center gap-2 min-w-[160px] flex-1 text-left group cursor-pointer"
                                              >
                                                <FFXIVItemIcon
                                                  icon={piece.icon}
                                                  name={piece.name}
                                                  itemId={piece.id}
                                                  category={pieceInspectable.item.category}
                                                  sizeClassName="w-7 h-7 shrink-0"
                                                />
                                                <div className="min-w-0 flex-1">
                                                  <div
                                                    className={`text-xs font-semibold break-words transition-colors ${
                                                      isOwned
                                                        ? isDarkMode
                                                          ? 'text-emerald-200 group-hover:text-emerald-100'
                                                          : 'text-emerald-900'
                                                        : isDarkMode
                                                        ? 'text-slate-100 group-hover:text-indigo-300'
                                                        : 'text-slate-900 group-hover:text-indigo-700'
                                                    }`}
                                                  >
                                                    {piece.name}
                                                  </div>
                                                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                                    <span
                                                      className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${getRoleBadgeStyle(
                                                        piece.role,
                                                        isDarkMode
                                                      )}`}
                                                    >
                                                      {piece.job
                                                        ? `${piece.job} · ${piece.role}`
                                                        : piece.role === 'All'
                                                        ? piece.slot
                                                        : `${piece.slot} · ${piece.role}`}
                                                    </span>
                                                    <span
                                                      className={`text-[10px] font-mono tabular-nums ${
                                                        isDarkMode
                                                          ? 'text-slate-400'
                                                          : 'text-slate-600'
                                                      }`}
                                                    >
                                                      {turnIn.costPerTurnIn > 0
                                                        ? `${turnIn.costPerTurnIn}x token`
                                                        : 'Drop'}
                                                    </span>
                                                  </div>
                                                </div>
                                              </button>

                                              {/* Live Synced Storage Location Pills + Status */}
                                              <div className="flex flex-wrap items-center justify-end gap-1 min-w-0 max-w-full">
                                                {isOwned ? (
                                                  <>
                                                    {pieceLocs.map((loc, lIdx) => (
                                                      <span
                                                        key={lIdx}
                                                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium border whitespace-nowrap ${getLocationBadgeStyle(
                                                          loc.location,
                                                          Boolean(loc.isRetainer),
                                                          isDarkMode
                                                        )}`}
                                                      >
                                                        {loc.label}
                                                        {loc.quantity > 1
                                                          ? ` (${loc.quantity}x)`
                                                          : ''}
                                                      </span>
                                                    ))}
                                                    <span
                                                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1 whitespace-nowrap ${
                                                        isDarkMode
                                                          ? 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40'
                                                          : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                                      }`}
                                                    >
                                                      <Check className="w-3 h-3" />
                                                      <span>Owned</span>
                                                    </span>
                                                  </>
                                                ) : canRedeemPiece ? (
                                                  <span
                                                    className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border flex items-center gap-1 whitespace-nowrap ${
                                                      isDarkMode
                                                        ? 'bg-amber-500/15 text-amber-300 border-amber-400/50'
                                                        : 'bg-amber-50 text-amber-800 border-amber-300'
                                                    }`}
                                                  >
                                                    <Zap className="w-3 h-3" />
                                                    <span>Ready</span>
                                                  </span>
                                                ) : (
                                                  <span
                                                    className={`text-[10px] px-1.5 py-0.5 rounded font-medium border whitespace-nowrap ${
                                                      isDarkMode
                                                        ? 'bg-slate-900/80 text-slate-400 border-slate-800'
                                                        : 'bg-slate-100 text-slate-600 border-slate-200'
                                                    }`}
                                                  >
                                                    Missing
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div
          className={`p-12 text-center rounded-xl border space-y-2 ${
            isDarkMode
              ? 'bg-[#0B101B]/60 border-slate-800 text-slate-400'
              : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}
        >
          <Info className="w-8 h-8 mx-auto text-slate-500 opacity-60" />
          <h3 className={`font-bold text-sm ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
            No Raid Currencies Match This Filter
          </h3>
          <p className="text-xs max-w-md mx-auto">
            {showReadyOnly
              ? 'No raid turn-ins are currently redeemable under these filters. Turn off Show Ready Only to view all tiers.'
              : 'Try clearing your search query or adjusting the dropdown filters.'}
          </p>
        </div>
      )}

      {/* Interactive Tooltip */}
      {hoveredSlotState && (
        <ItemHoverTooltip
          slot={hoveredSlotState.slot}
          anchorRect={hoveredSlotState.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};

