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
import { useCardGridViewMode } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { ThemedSelect } from './ThemedSelect';
import { PageHeader } from './PageHeader';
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
import { getItemLocations } from '../utils/locationHelper';
import { RaidTierRoleMatrix } from './RaidTierRoleMatrix';
import {
  BeveledCardTone,
  BeveledIconSocket,
  CornerBracketCap,
} from './BeveledItemCard';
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

const getRoleInlineTextClass = (role: string, isDarkMode: boolean): string => {
  switch (role) {
    case 'Fending':
      return isDarkMode ? 'text-sky-400 font-semibold' : 'text-sky-700 font-semibold';
    case 'Healing':
      return isDarkMode ? 'text-emerald-400 font-semibold' : 'text-emerald-700 font-semibold';
    case 'Maiming':
    case 'Striking':
    case 'Scouting':
    case 'Slaying':
      return isDarkMode ? 'text-rose-400 font-semibold' : 'text-rose-700 font-semibold';
    case 'Aiming':
      return isDarkMode ? 'text-amber-400 font-semibold' : 'text-amber-700 font-semibold';
    case 'Casting':
      return isDarkMode ? 'text-purple-400 font-semibold' : 'text-purple-700 font-semibold';
    default:
      return isDarkMode ? 'text-teal-300 font-semibold' : 'text-teal-700 font-semibold';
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
  const { viewMode: cardGridMode, setViewMode: setCardGridMode } = useCardGridViewMode();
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
                costCurrency: currency.name,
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
                costCurrency: currency.name,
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

    const isLegacyPiece = Boolean(piece.unobtainable || turnIn.unobtainable);
    const pieceRetiredPatch = piece.retiredPatch || turnIn.retiredPatch;

    const baseItem: FFXIVItem = dbItem
      ? {
          ...dbItem,
          icon: piece.icon || dbItem.icon,
          ...(isLegacyPiece ? { unobtainable: true, retiredPatch: pieceRetiredPatch } : {}),
          utility: {
            ...dbItem.utility,
            ...(isLegacyPiece ? { unobtainable: true, retiredPatch: pieceRetiredPatch } : {}),
          },
        }
      : {
          id: piece.id,
          name: piece.name,
          icon: piece.icon,
          itemLevel: piece.ilvl || 1,
          rarity: 'rare',
          category: categoryLabel,
          uiCategory: piece.slot,
          classJobCategory: piece.job ? `${piece.job} (${piece.role})` : piece.role,
          ...(isLegacyPiece ? { unobtainable: true, retiredPatch: pieceRetiredPatch } : {}),
          description: isLegacyPiece
            ? `Retired in Patch ${pieceRetiredPatch || 'Legacy'}. Originally obtained by trading ${turnIn.costPerTurnIn}x ${currency.name} (${currency.sourceFloor}); consolidated to Augmented Poetics gear.`
            : turnIn.costPerTurnIn > 0
            ? `Obtained by trading ${turnIn.costPerTurnIn}x ${currency.name} at ${tier.vendorNpc} in ${tier.vendorLocation}.`
            : `4th-floor Savage coffer / drop from ${tier.title} (${currency.sourceFloor}).`,
          stackSize: piece.slot === 'Upgrade' ? 999 : 1,
          canBeHQ: false,
          utility: {
            expansion: tier.expansion,
            patchVersion: tier.patchRange,
            verdict: 'raid_exchange',
            verdictLabel: isLegacyPiece ? `${tier.title} (Legacy)` : `${tier.title} Reward`,
            verdictReason: isLegacyPiece
              ? `No longer obtainable (Retired in Patch ${pieceRetiredPatch || 'Legacy'}). Originally ${turnIn.costPerTurnIn}x ${currency.name}.`
              : turnIn.costPerTurnIn > 0
              ? `Costs ${turnIn.costPerTurnIn}x ${currency.name} (${currency.sourceFloor}) at ${tier.vendorNpc}.`
              : `Direct 4th-floor Savage drop from ${currency.sourceFloor}.`,
            sourceOrigin: `${tier.title} (${currency.sourceFloor})`,
            isUntradable: true,
            ...(isLegacyPiece ? { unobtainable: true, retiredPatch: pieceRetiredPatch } : {}),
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
  const { readyCurrenciesBanner, leftoverCurrenciesBanner } = useMemo(() => {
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

    return {
      readyCurrenciesBanner: ready,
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

  const handleToggleShowReadyOnly = () => {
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
  };

  const raidPiecesPct =
    globalSummary.totalPieces > 0
      ? Math.round((globalSummary.totalOwnedPieces / globalSummary.totalPieces) * 100)
      : 0;

  return (
    <div className="w-full max-w-[1720px] mx-auto space-y-6 animate-fade-in">
      {/* Unified Header & Filter Container */}
      <PageHeader
        eyebrow="Expansion Raid Exchange Ledger"
        title="Raid Gear & Tokens"
        accent="sky"
        isDarkMode={isDarkMode}
        stats={[
          {
            label: 'Tokens in Storage',
            value: globalSummary.totalTokensHeld,
            subValue: `(${globalSummary.totalCurrencyTypesHeld} types)`,
          },
          {
            label: 'Ready Turn-Ins',
            value: globalSummary.totalReadyTurnIns,
            valueClassName: `text-sm font-bold mt-0.5 whitespace-nowrap ${
              globalSummary.totalReadyTurnIns > 0
                ? isDarkMode
                  ? 'text-emerald-400'
                  : 'text-emerald-700'
                : isDarkMode
                ? 'text-slate-100'
                : 'text-slate-900'
            }`,
            onClick: handleToggleShowReadyOnly,
            isActive: showReadyOnly,
            title: showReadyOnly
              ? 'Showing only ready turn-ins — click to show all tiers'
              : 'Click to filter to ready turn-ins only',
          },
          {
            label: selectedRole === 'all' ? 'Raid Pieces Owned' : `${selectedRole} Owned`,
            value: `${globalSummary.totalOwnedPieces} / ${globalSummary.totalPieces}`,
            subValue: `(${raidPiecesPct}%)`,
          },
        ]}
      >
        {/* Single Compact Horizontal Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tier, token, job, or piece..."
              className={`w-full h-9 pl-8 pr-7 text-xs rounded-xl border outline-none transition-all ${
                isDarkMode
                  ? 'bg-[#0E1824] border-[rgba(148,197,233,0.22)] text-slate-100 placeholder-slate-400/80 focus:border-sky-400/70 focus:ring-1 focus:ring-sky-400/30'
                  : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-sky-500'
              }`}
            />
            <Search className="w-3.5 h-3.5 text-sky-400/80 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Raid Type Dropdown */}
          <ThemedSelect
            ariaLabel="Filter by Raid Type"
            accentColor="teal"
            value={viewMode}
            onChange={(val) => setViewMode(val as RaidViewMode)}
            triggerClassName="h-9 font-semibold"
            options={[
              {
                value: 'all',
                label: 'All Raid Types',
                subLabel: String(expansionTiers.length),
              },
              { value: 'normal', label: 'Normal Raid Tokens' },
              { value: 'savage', label: 'Savage Books & Manifestos' },
              { value: 'alliance', label: 'Alliance Coins' },
            ]}
          />

          {/* Expansion Dropdown */}
          <ThemedSelect
            ariaLabel="Filter by Expansion"
            accentColor="teal"
            value={selectedExpansion}
            onChange={(val) => setSelectedExpansion(val as 'All' | ExpansionName)}
            triggerClassName="h-9 font-semibold"
            options={[
              { value: 'All', label: 'All Expansions' },
              ...RAID_EXPANSIONS.map((exp) => ({ value: exp, label: exp })),
            ]}
          />

          {/* Role Dropdown */}
          <ThemedSelect
            ariaLabel="Filter by Role"
            accentColor="teal"
            value={selectedRole}
            onChange={(val) => setSelectedRole(val as RaidRoleFilter)}
            triggerClassName="h-9 font-semibold"
            options={RAID_ROLE_FILTERS.map((roleOpt) => ({
              value: roleOpt.id,
              label: roleOpt.id === 'all' ? 'All Roles' : roleOpt.label,
            }))}
          />

          {/* Show Ready Only Toggle */}
          <button
            type="button"
            aria-pressed={showReadyOnly}
            onClick={handleToggleShowReadyOnly}
            className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              showReadyOnly
                ? isDarkMode
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                  : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                : isDarkMode
                ? 'bg-[#0E1824] text-slate-300 hover:text-emerald-200 border-[rgba(148,197,233,0.22)] hover:border-emerald-400/50'
                : 'bg-white text-slate-700 hover:text-slate-900 border-slate-300 hover:border-emerald-500'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{showReadyOnly ? 'Showing Ready Only' : 'Show Ready Only'}</span>
          </button>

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
                className={`h-9 flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0E1824] text-slate-300 hover:text-teal-200 border-[rgba(148,197,233,0.22)] hover:border-teal-400/50'
                    : 'bg-white text-slate-700 hover:text-teal-700 border-slate-300 hover:border-teal-400'
                }`}
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-teal-400" />
                <span>{shouldCollapse ? 'Collapse All' : 'Expand All'}</span>
              </button>
            );
          })()}

          <ViewDensitySwitcher
            isDarkMode={isDarkMode}
            accent="cyan"
            modes={['grid', 'detailed']}
            value={cardGridMode}
            onChange={(mode) => setCardGridMode(mode === 'grid' ? 'grid' : 'detailed')}
          />
        </div>
      </PageHeader>

      {/* Collapsible Completed Leftovers Drawer (only rendered when leftover tokens exist) */}
      {leftoverCurrenciesBanner.length > 0 && (
        <div
          className={`rounded-xl border overflow-hidden transition-colors ${
            isDarkMode
              ? 'bg-[#132232] border-teal-400/25'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-[13px]">
              <PackageCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className={isDarkMode ? 'text-slate-200 font-medium' : 'text-slate-800 font-medium'}>
                <span className="tabular-nums text-emerald-400 font-bold">
                  {leftoverCurrenciesBanner.length}
                </span>{' '}
                Completed Turn-In Leftover{leftoverCurrenciesBanner.length === 1 ? '' : 's'} Safe to Discard
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowLeftoversDrawer((v) => !v)}
              aria-expanded={showLeftoversDrawer}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                showLeftoversDrawer
                  ? isDarkMode
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-emerald-100 border-emerald-400 text-emerald-900'
                  : isDarkMode
                  ? 'bg-[#0E1824] border-teal-400/25 text-emerald-300 hover:border-emerald-400/50'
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
          </div>

          {/* Collapsible Completed Leftovers (Safe to Discard) Drawer */}
          {showLeftoversDrawer && leftoverCurrenciesBanner.length > 0 && (
            <div
              className={`px-4 py-3 border-t space-y-2.5 ${
                isDarkMode
                  ? 'bg-[#0E1824]/85 border-teal-400/20'
                  : 'bg-emerald-50/50 border-emerald-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className={isDarkMode ? 'text-emerald-400 font-semibold' : 'text-emerald-900 font-semibold'}>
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
                          ? 'bg-[#132232] border-emerald-400/35 hover:border-emerald-400 text-emerald-200'
                          : 'bg-white border-emerald-300 hover:border-emerald-500 text-emerald-900'
                      }`}
                    >
                      <FFXIVItemIcon
                        flush
                        icon={inspectable.item.icon}
                        name={currency.name}
                        itemId={currency.itemId}
                        category="Raid Totem & Token"
                        sizeClassName="w-6 h-6"
                        roundedClassName="rounded-md"
                        showHQBadge={false}
                      />
                      <span className="font-semibold">{currency.name}</span>
                      <span className="tabular-nums text-amber-400 font-bold">
                        {owned}x
                      </span>
                      <span className="text-xs text-slate-400">
                        · {locations.map((l) => l.label).join(' · ')}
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
        <div className="space-y-5">
          {displayedTiers.map((tier) => {
            const tierStats = tierStatsMap[tier.id];
            const isCollapsed = !expandedTiers[tier.id];
            const hasNormalAndSavage =
              tier.currencies.some((c) => c.mode === 'normal') &&
              tier.currencies.some((c) => c.mode === 'savage');

            const isDawntrailTier = tier.expansion === 'Dawntrail';
            const tierOuterColor = isDarkMode
              ? isDawntrailTier
                ? '#D4AF37'
                : '#3898AC'
              : isDawntrailTier
              ? '#D97706'
              : '#0284C7';
            const tierInnerColor = isDarkMode
              ? isDawntrailTier
                ? 'rgba(212, 175, 55, 0.45)'
                : 'rgba(56, 189, 248, 0.32)'
              : isDawntrailTier
              ? 'rgba(217, 119, 6, 0.35)'
              : 'rgba(2, 132, 199, 0.3)';
            const tierCutoutColor = isDarkMode ? '#0E1824' : '#F8FAFC';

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
                : tierStats.isCompletedTier
                ? 100
                : 0;

            return (
              <section
                id={`raid-tier-${tier.id}`}
                key={tier.id}
                className={`relative transition-colors ${
                  isDarkMode
                    ? isDawntrailTier
                      ? 'bg-[#132232] bg-gradient-to-br from-amber-500/[0.08] via-[#132232] to-[#0E1824]'
                      : 'bg-[#132232] bg-gradient-to-br from-teal-500/[0.06] via-[#132232] to-[#0E1824]'
                    : 'bg-white'
                }`}
                style={{
                  boxShadow: isDarkMode
                    ? isDawntrailTier
                      ? '0 0 22px rgba(212, 175, 55, 0.14), 0 8px 24px rgba(7, 15, 24, 0.48)'
                      : '0 0 18px rgba(45, 212, 191, 0.09), 0 8px 24px rgba(7, 15, 24, 0.42)'
                    : '0 2px 10px rgba(15, 23, 42, 0.08)',
                }}
              >
                {/* Stepped-Corner Double-Line Ornamental Frame Overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20"
                >
                  <div
                    className="absolute top-0 left-[20px] right-[20px] h-[1.5px]"
                    style={{ backgroundColor: tierOuterColor }}
                  />
                  <div
                    className="absolute top-[3.25px] left-[20px] right-[20px] h-[1px]"
                    style={{ backgroundColor: tierInnerColor }}
                  />
                  <div
                    className="absolute bottom-0 left-[20px] right-[20px] h-[1.5px]"
                    style={{ backgroundColor: tierOuterColor }}
                  />
                  <div
                    className="absolute bottom-[3.25px] left-[20px] right-[20px] h-[1px]"
                    style={{ backgroundColor: tierInnerColor }}
                  />
                  <div
                    className="absolute left-0 top-[20px] bottom-[20px] w-[1.5px]"
                    style={{ backgroundColor: tierOuterColor }}
                  />
                  <div
                    className="absolute left-[3.25px] top-[20px] bottom-[20px] w-[1px]"
                    style={{ backgroundColor: tierInnerColor }}
                  />
                  <div
                    className="absolute right-0 top-[20px] bottom-[20px] w-[1.5px]"
                    style={{ backgroundColor: tierOuterColor }}
                  />
                  <div
                    className="absolute right-[3.25px] top-[20px] bottom-[20px] w-[1px]"
                    style={{ backgroundColor: tierInnerColor }}
                  />
                  <CornerBracketCap
                    className="top-0 left-0"
                    outerColor={tierOuterColor}
                    innerColor={tierInnerColor}
                    cutoutColor={tierCutoutColor}
                  />
                  <CornerBracketCap
                    className="top-0 right-0 scale-x-[-1]"
                    outerColor={tierOuterColor}
                    innerColor={tierInnerColor}
                    cutoutColor={tierCutoutColor}
                  />
                  <CornerBracketCap
                    className="bottom-0 left-0 scale-y-[-1]"
                    outerColor={tierOuterColor}
                    innerColor={tierInnerColor}
                    cutoutColor={tierCutoutColor}
                  />
                  <CornerBracketCap
                    className="bottom-0 right-0 scale-[-1]"
                    outerColor={tierOuterColor}
                    innerColor={tierInnerColor}
                    cutoutColor={tierCutoutColor}
                  />
                </div>

                {/* Inner Frame Content Wrapper (clears 3.25px inner hairline) */}
                <div className="relative z-10 p-[3px]">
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
                    className={`w-full text-left px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60 ${
                      isDarkMode ? 'hover:bg-[#172838]/75' : 'hover:bg-slate-50/80'
                    } ${
                      !isCollapsed
                        ? isDarkMode
                          ? isDawntrailTier
                            ? 'border-b border-[#D4AF37]/25'
                            : 'border-b border-teal-400/20'
                          : 'border-b border-slate-200'
                        : ''
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div
                        className={`font-readable flex flex-wrap items-center gap-2 text-[13px] tracking-[0.01em] ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        <span
                          className={`font-sans text-[13px] tracking-normal font-semibold ${
                            isDarkMode
                              ? isDawntrailTier
                                ? 'text-amber-300'
                                : 'text-teal-300'
                              : isDawntrailTier
                              ? 'text-amber-700'
                              : 'text-teal-700'
                          }`}
                        >
                          {tier.expansion}
                        </span>
                        <span aria-hidden="true" className="text-slate-500">·</span>
                        <span>Patch {tier.patchRange}</span>
                        <span aria-hidden="true" className="text-slate-500">·</span>
                        <span>{tier.raidType}</span>
                        <span aria-hidden="true" className="text-slate-500">·</span>
                        <span className={isDarkMode ? 'text-sky-400 font-semibold' : 'text-sky-700 font-semibold'}>
                          {tier.ilvlRange}
                        </span>
                        <span aria-hidden="true" className="text-slate-500">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isDawntrailTier ? 'text-[#D4AF37]' : 'text-teal-400'
                            }`}
                          />
                          {tier.vendorNpc} ({tier.vendorLocation})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h2
                          className={`font-sans text-xl font-bold tracking-[0.015em] ${
                            isDarkMode ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {tier.title}
                        </h2>
                        <span
                          className={`font-readable text-sm tracking-[0.01em] break-words ${
                            isDarkMode ? 'text-slate-300' : 'text-slate-700'
                          }`}
                        >
                          {tier.subtitle}
                        </span>
                      </div>
                    </div>

                    {/* Right Side Summary Telemetry, Progress & Minimalist Chevron */}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 min-w-0 max-w-full justify-between lg:justify-end">
                      <div className="flex items-center gap-2 text-[13px] tabular-nums whitespace-nowrap">
                        <span
                          className={
                            tierStats.totalOwnedTokens > 0
                              ? isDarkMode
                                ? 'text-sky-400 font-semibold'
                                : 'text-sky-700 font-semibold'
                              : isDarkMode
                              ? 'text-slate-400 font-medium'
                              : 'text-slate-600 font-medium'
                          }
                        >
                          {tierStats.totalOwnedTokens} Held
                        </span>
                        {tierStats.readyTurnInCount > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-500">·</span>
                            <span
                              className={
                                isDarkMode
                                  ? 'text-emerald-400 font-semibold'
                                  : 'text-emerald-700 font-semibold'
                              }
                            >
                              {tierStats.readyTurnInCount} Ready
                            </span>
                          </>
                        )}
                      </div>

                      <div className="w-48 shrink-0 text-right tabular-nums space-y-1.5">
                        <div className="text-[13px] font-bold whitespace-nowrap tabular-nums">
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
                            className={`ml-1.5 text-xs font-medium tabular-nums ${
                              isDarkMode ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            ({tierPercent}%)
                          </span>
                        </div>
                        <div
                          className={`w-full h-2 rounded-full overflow-hidden ${
                            isDarkMode ? 'bg-[#0E1824]' : 'bg-slate-200'
                          }`}
                        >
                          <div
                            className={`h-full transition-all duration-200 ${
                              tierStats.isCompletedTier
                                ? 'bg-emerald-500'
                                : isDawntrailTier
                                ? 'bg-gradient-to-r from-[#D4AF37] to-amber-300'
                                : 'bg-gradient-to-r from-teal-500 to-sky-400'
                            }`}
                            style={{ width: `${tierPercent}%` }}
                          />
                        </div>
                      </div>

                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          !isCollapsed
                            ? isDarkMode
                              ? isDawntrailTier
                                ? 'rotate-180 text-amber-300'
                                : 'rotate-180 text-teal-300'
                              : 'rotate-180 text-teal-600'
                            : isDarkMode
                            ? 'text-slate-400'
                            : 'text-slate-500'
                        }`}
                      />
                    </div>
                  </div>

                  {!isCollapsed && (
                    <div className={isDarkMode ? 'divide-y divide-teal-400/15' : 'divide-y divide-slate-200'}>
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
                        className={`px-5 py-3 flex flex-wrap items-center justify-between gap-3 ${
                          isDarkMode ? 'bg-[#0E1824]/85' : 'bg-slate-50/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-[13px] tabular-nums">
                          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
                            Tokens Held in Storage:{' '}
                            <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-900'}>
                              {tierStats.totalOwnedTokens}
                            </strong>
                          </span>
                          {tierStats.readyTurnInCount > 0 && (
                            <>
                              <span aria-hidden="true" className="text-slate-500">·</span>
                              <span className="text-emerald-400 font-semibold">
                                {tierStats.readyTurnInCount} turn-in{tierStats.readyTurnInCount > 1 ? 's' : ''} ready to redeem
                              </span>
                            </>
                          )}
                          <span aria-hidden="true" className="text-slate-500">·</span>
                          <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            Click any turn-in row to expand role pieces &amp; token math
                          </span>
                        </div>

                        {hasNormalAndSavage && (
                          <div
                            className={`flex flex-wrap items-center gap-1 p-0.5 rounded-lg border max-w-full ${
                              isDarkMode
                                ? 'bg-[#132232] border-teal-400/25'
                                : 'bg-slate-200/75 border-slate-300'
                            }`}
                          >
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
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  activeSubMode === opt.id
                                    ? opt.id === 'savage'
                                      ? 'bg-[#D4AF37]/25 text-amber-200 border border-[#D4AF37]/50'
                                      : 'bg-teal-500/25 text-teal-100 border border-teal-400/45'
                                    : isDarkMode
                                    ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                                    : 'text-slate-700 hover:text-slate-900 border border-transparent'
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
                        className={`p-4 sm:p-5 grid grid-cols-1 xl:grid-cols-2 gap-4 items-start ${
                          isDarkMode ? 'bg-[#0E1824]/60' : 'bg-slate-50/40'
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
                          const tokenSocketTone: BeveledCardTone = cStats.allTurnInsCompleted
                            ? 'emerald'
                            : currency.mode === 'savage' || isDawntrailTier
                            ? 'gold'
                            : 'cyan';

                          return (
                            <div
                              key={`${tier.id}-${currency.itemId}`}
                              className={`rounded-xl border overflow-hidden transition-colors ${
                                cStats.allTurnInsCompleted
                                  ? isDarkMode
                                    ? 'bg-[#132232] border-emerald-400/45 shadow-[0_0_16px_rgba(16,185,129,0.08)]'
                                    : 'bg-emerald-50/40 border-emerald-300'
                                  : hasAnyRedeemable
                                  ? isDarkMode
                                    ? 'bg-[#132232] border-[#D4AF37]/55 shadow-[0_0_18px_rgba(212,175,55,0.1)]'
                                    : 'bg-amber-50/35 border-amber-300'
                                  : isDarkMode
                                  ? 'bg-[#132232] border-teal-400/20 hover:border-teal-400/40'
                                  : 'bg-white border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {/* Token Identity Header: 56x56px Edge-to-Edge Socket, Name, Floor & Unboxed Storage Locations */}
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
                                  cardGridMode === 'detailed' ? 'px-4 py-3.5' : 'px-3.5 py-2.5'
                                } flex flex-wrap items-center justify-between gap-x-3.5 gap-y-2 cursor-pointer group transition-colors ${
                                  isDarkMode ? 'hover:bg-[#172838]/80' : 'hover:bg-slate-50'
                                }`}
                                title={`Click to inspect ${currency.name}`}
                              >
                                <div className="flex items-center gap-3.5 min-w-[200px] flex-1">
                                  <BeveledIconSocket
                                    tone={tokenSocketTone}
                                    isDarkMode={isDarkMode}
                                    sizeClassName={cardGridMode === 'detailed' ? 'w-14 h-14' : 'w-11 h-11'}
                                  >
                                    <FFXIVItemIcon
                                      flush
                                      icon={inspectable.item.icon}
                                      name={currency.name}
                                      itemId={currency.itemId}
                                      category="Raid Totem & Token"
                                      sizeClassName="w-full h-full"
                                      roundedClassName="rounded-none"
                                      showHQBadge={false}
                                    />
                                  </BeveledIconSocket>
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`font-bold text-[15px] leading-snug break-words transition-colors ${
                                          isDarkMode
                                            ? 'text-slate-100 group-hover:text-sky-300'
                                            : 'text-slate-900 group-hover:text-sky-700'
                                        }`}
                                      >
                                        {currency.name}
                                      </span>
                                      <ExternalLink className="w-3.5 h-3.5 text-sky-400/75 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-2 text-[13px] leading-snug">
                                      <span
                                        className={
                                          currency.mode === 'savage'
                                            ? isDarkMode
                                              ? 'text-amber-300 font-medium'
                                              : 'text-amber-700 font-medium'
                                            : currency.mode === 'alliance'
                                            ? isDarkMode
                                              ? 'text-sky-400 font-medium'
                                              : 'text-sky-700 font-medium'
                                            : isDarkMode
                                            ? 'text-teal-300 font-medium'
                                            : 'text-teal-700 font-medium'
                                        }
                                      >
                                        {currency.sourceFloor}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Unboxed Inline Storage Locations */}
                                <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5 min-w-0 max-w-full text-[13px] tabular-nums">
                                  {locations.length === 0 ? (
                                    <span className="text-slate-400 font-medium">
                                      0 in bags
                                    </span>
                                  ) : (
                                    locations.map((loc, idx) => (
                                      <React.Fragment key={idx}>
                                        {idx > 0 && (
                                          <span aria-hidden="true" className="text-slate-500">·</span>
                                        )}
                                        <span
                                          className={`whitespace-nowrap font-medium ${
                                            loc.isRetainer
                                              ? isDarkMode
                                                ? 'text-amber-400'
                                                : 'text-amber-700'
                                              : isDarkMode
                                              ? 'text-sky-400'
                                              : 'text-sky-700'
                                          }`}
                                        >
                                          {loc.label}: <span className="font-semibold">{loc.quantity}x</span>
                                        </span>
                                      </React.Fragment>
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
                                      isDarkMode ? 'border-teal-400/15' : 'border-slate-200/80'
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
                                        cardGridMode === 'detailed' ? 'px-4 py-3' : 'px-3.5 py-2'
                                      } flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 transition-colors ${
                                        isExpandedInline
                                          ? isDarkMode
                                            ? 'bg-[#172838]'
                                            : 'bg-sky-50/80'
                                          : ''
                                      } ${
                                        hasInlinePieces
                                          ? isDarkMode
                                            ? 'cursor-pointer hover:bg-[#172838]/75'
                                            : 'cursor-pointer hover:bg-slate-100/75'
                                          : ''
                                      }`}
                                    >
                                      <div className="min-w-[160px] flex-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] leading-snug">
                                        <span
                                          className={`text-[14px] font-semibold break-words ${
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
                                          <>
                                            <span aria-hidden="true" className="text-slate-500">·</span>
                                            <span
                                              className={`tabular-nums font-semibold whitespace-nowrap ${
                                                isDarkMode ? 'text-sky-400' : 'text-sky-700'
                                              }`}
                                            >
                                              ilvl {turnIn.rewardIlvl}
                                            </span>
                                          </>
                                        )}
                                        <span aria-hidden="true" className="text-slate-500">·</span>
                                        <span
                                          className={`tabular-nums font-medium whitespace-nowrap ${
                                            tp.isLegacyOnly
                                              ? isDarkMode
                                                ? 'text-rose-400'
                                                : 'text-rose-700'
                                              : isDone
                                              ? isDarkMode
                                                ? 'text-emerald-400 font-semibold'
                                                : 'text-emerald-700 font-semibold'
                                              : tp.ownedCount > 0
                                              ? isDarkMode
                                                ? 'text-teal-300'
                                                : 'text-teal-700'
                                              : isDarkMode
                                              ? 'text-slate-400'
                                              : 'text-slate-600'
                                          }`}
                                        >
                                          {tp.isLegacyOnly
                                            ? (tp.ownedLegacyCount || 0) > 0
                                              ? `${tp.ownedLegacyCount} owned · Legacy${
                                                  tp.retiredPatch ? ` (${tp.retiredPatch})` : ''
                                                }`
                                              : `Legacy${
                                                  tp.retiredPatch ? ` (Patch ${tp.retiredPatch})` : ''
                                                }`
                                            : `${tp.ownedCount} / ${tp.totalCount} ${unitLabel}`}
                                        </span>
                                      </div>

                                      {/* Right Controls: Unboxed Colored Inline Status + Accordion Chevron */}
                                      <div className="flex items-center gap-2 shrink-0 text-[13px]">
                                        {tp.isLegacyOnly ? (
                                          <span
                                            className={`font-semibold flex items-center gap-1 whitespace-nowrap ${
                                              (tp.ownedLegacyCount || 0) > 0
                                                ? isDarkMode
                                                  ? 'text-emerald-400'
                                                  : 'text-emerald-700'
                                                : isDarkMode
                                                ? 'text-rose-400/90'
                                                : 'text-rose-700'
                                            }`}
                                            title={
                                              tp.retiredPatch
                                                ? `Retired in Patch ${tp.retiredPatch} — excluded from completion total`
                                                : 'Retired / Unobtainable — excluded from completion total'
                                            }
                                          >
                                            {(tp.ownedLegacyCount || 0) > 0 && (
                                              <Check className="w-3.5 h-3.5 shrink-0" />
                                            )}
                                            <span>
                                              {(tp.ownedLegacyCount || 0) > 0 ? 'Owned · Legacy' : 'Retired'}
                                            </span>
                                          </span>
                                        ) : isDone ? (
                                          <span
                                            className={`font-semibold flex items-center gap-1 whitespace-nowrap ${
                                              isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                                            }`}
                                          >
                                            <Check className="w-3.5 h-3.5 shrink-0" />
                                            <span>Owned</span>
                                          </span>
                                        ) : isReady ? (
                                          <span
                                            className={`font-semibold flex items-center gap-1 whitespace-nowrap tabular-nums ${
                                              isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                                            }`}
                                          >
                                            <Zap className="w-3.5 h-3.5 shrink-0" />
                                            <span>
                                              {tp.totalCount > 1
                                                ? `Ready (${tp.redeemableNow}x)`
                                                : 'Ready to Redeem'}
                                            </span>
                                          </span>
                                        ) : isDropOnly ? (
                                          <span
                                            className={`font-medium whitespace-nowrap ${
                                              isDarkMode ? 'text-slate-400' : 'text-slate-600'
                                            }`}
                                          >
                                            Drop Only
                                          </span>
                                        ) : (
                                          <span
                                            className={`font-medium whitespace-nowrap ${
                                              isDarkMode ? 'text-slate-400' : 'text-slate-600'
                                            }`}
                                          >
                                            Missing
                                          </span>
                                        )}

                                        {hasInlinePieces && (
                                          <div
                                            className={`p-0.5 transition-colors ${
                                              isExpandedInline
                                                ? 'text-teal-300'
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
                                        className={`px-4 pb-3.5 pt-3 border-t space-y-2.5 ${
                                          isDarkMode
                                            ? 'bg-[#0E1824]/90 border-teal-400/15'
                                            : 'bg-slate-50/90 border-slate-200/80'
                                        }`}
                                      >
                                        {/* Compact Token Math Strip */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            {isDropOnly ? (
                                              <span
                                                className={`font-medium ${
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
                                            ) : tp.isLegacyOnly ? (
                                              <span className="text-rose-400 font-medium">
                                                Retired in Patch {tp.retiredPatch || 'Legacy'} — consolidated to Augmented Poetics gear
                                                {(tp.ownedLegacyCount || 0) > 0
                                                  ? ` (${tp.ownedLegacyCount} owned in storage)`
                                                  : ''}
                                              </span>
                                            ) : isDone ? (
                                              <span className="text-emerald-400 font-medium">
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
                                                  <span className="text-emerald-400 font-medium">
                                                    Covered by {owned}x owned
                                                  </span>
                                                ) : tp.redeemableNow > 0 ? (
                                                  <span className="text-emerald-400 font-medium">
                                                    {owned}x owned ({tp.redeemableNow}x ready · need{' '}
                                                    {tp.shortfallForAll} more)
                                                  </span>
                                                ) : (
                                                  <span className="text-slate-400">
                                                    {owned}x owned · need{' '}
                                                    {Math.max(0, turnIn.costPerTurnIn - owned)} more for 1
                                                  </span>
                                                )}
                                              </>
                                            )}
                                          </div>
                                          {turnIn.notes && (
                                            <span
                                              className={`text-[11px] ${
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
                                            cardGridMode === 'grid'
                                              ? 'grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(62px,1fr))] gap-2'
                                              : 'space-y-2'
                                          }
                                        >
                                          {tp.pieces.map((ps) => {
                                            const { piece, isOwned, locations: pieceLocs, isUnobtainable } = ps;
                                            const canRedeemPiece =
                                              !isOwned &&
                                              !isDropOnly &&
                                              !isUnobtainable &&
                                              owned >= turnIn.costPerTurnIn;
                                            const pieceInspectable = buildInspectablePiece(
                                              tier,
                                              currency,
                                              turnIn,
                                              piece,
                                              pieceLocs
                                            );
                                            const pieceSocketTone: BeveledCardTone = isOwned
                                              ? 'emerald'
                                              : canRedeemPiece
                                              ? 'gold'
                                              : isDawntrailTier || currency.mode === 'savage'
                                              ? 'gold'
                                              : 'cyan';

                                            if (cardGridMode === 'grid') {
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
                                                  className={`group relative aspect-square rounded-xl border-2 overflow-hidden transition-all cursor-pointer flex items-center justify-center ${
                                                    isOwned
                                                      ? 'border-emerald-400/75 shadow-[0_0_10px_rgba(16,185,129,0.22)]'
                                                      : canRedeemPiece
                                                      ? 'border-[#D4AF37]/80 shadow-[0_0_10px_rgba(212,175,55,0.22)]'
                                                      : isDarkMode
                                                      ? 'border-teal-400/35 hover:border-sky-400'
                                                      : 'border-slate-300 hover:border-sky-500'
                                                  }`}
                                                >
                                                  <FFXIVItemIcon
                                                    flush
                                                    icon={piece.icon}
                                                    name={piece.name}
                                                    itemId={piece.id}
                                                    category={pieceInspectable.item.category}
                                                    sizeClassName="w-full h-full"
                                                    roundedClassName="rounded-none"
                                                    showHQBadge={false}
                                                  />
                                                  <span className="absolute top-0.5 left-0.5 px-1 rounded text-[9px] font-bold bg-[#0E1824]/85 text-slate-100 leading-tight pointer-events-none">
                                                    {piece.job || piece.role.slice(0, 3)}
                                                  </span>
                                                  <span
                                                    className={`absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-[#0E1824] pointer-events-none ${
                                                      isOwned
                                                        ? 'bg-emerald-400'
                                                        : canRedeemPiece
                                                        ? 'bg-[#D4AF37]'
                                                        : 'bg-slate-500'
                                                    }`}
                                                  />
                                                </button>
                                              );
                                            }

                                            return (
                                              <div
                                                key={`${turnIn.id}-${piece.id}`}
                                                className={`px-3 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-x-3 gap-y-2 transition-colors ${
                                                  isOwned
                                                    ? isDarkMode
                                                      ? 'bg-[#132232] border-emerald-400/40'
                                                      : 'bg-emerald-50/70 border-emerald-200'
                                                    : canRedeemPiece
                                                    ? isDarkMode
                                                      ? 'bg-[#132232] border-[#D4AF37]/45 hover:border-[#D4AF37]/75'
                                                      : 'bg-amber-50/40 border-amber-200 hover:border-amber-300'
                                                    : isDarkMode
                                                    ? 'bg-[#132232] border-teal-400/20 hover:border-teal-400/40'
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
                                                  className="flex items-center gap-3 min-w-[180px] flex-1 text-left group cursor-pointer"
                                                >
                                                  <BeveledIconSocket
                                                    tone={pieceSocketTone}
                                                    isDarkMode={isDarkMode}
                                                    sizeClassName="w-10 h-10"
                                                  >
                                                    <FFXIVItemIcon
                                                      flush
                                                      icon={piece.icon}
                                                      name={piece.name}
                                                      itemId={piece.id}
                                                      category={pieceInspectable.item.category}
                                                      sizeClassName="w-full h-full"
                                                      roundedClassName="rounded-none"
                                                      showHQBadge={false}
                                                    />
                                                  </BeveledIconSocket>
                                                  <div className="min-w-0 flex-1 space-y-0.5">
                                                    <div
                                                      className={`text-[13px] font-semibold break-words transition-colors ${
                                                        isOwned
                                                          ? isDarkMode
                                                            ? 'text-emerald-200 group-hover:text-emerald-100'
                                                            : 'text-emerald-900'
                                                          : isDarkMode
                                                          ? 'text-slate-100 group-hover:text-sky-300'
                                                          : 'text-slate-900 group-hover:text-sky-700'
                                                      }`}
                                                    >
                                                      {piece.name}
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-x-2 text-xs">
                                                      <span className={getRoleInlineTextClass(piece.role, isDarkMode)}>
                                                        {piece.job
                                                          ? `${piece.job} · ${piece.role}`
                                                          : piece.role === 'All'
                                                          ? piece.slot
                                                          : `${piece.slot} · ${piece.role}`}
                                                      </span>
                                                      <span aria-hidden="true" className="text-slate-500">·</span>
                                                      <span
                                                        className={`tabular-nums ${
                                                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                                                        }`}
                                                      >
                                                        {turnIn.costPerTurnIn > 0
                                                          ? `${turnIn.costPerTurnIn}x token`
                                                          : 'Drop'}
                                                      </span>
                                                    </div>
                                                  </div>
                                                </button>

                                                {/* Unboxed Live Synced Storage Locations + Status */}
                                                <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5 min-w-0 max-w-full text-xs">
                                                  {isOwned ? (
                                                    <>
                                                      {pieceLocs.map((loc, lIdx) => (
                                                        <React.Fragment key={lIdx}>
                                                          {lIdx > 0 && (
                                                            <span aria-hidden="true" className="text-slate-500">·</span>
                                                          )}
                                                          <span
                                                            className={`whitespace-nowrap font-medium ${
                                                              loc.isRetainer
                                                                ? isDarkMode
                                                                  ? 'text-amber-400'
                                                                  : 'text-amber-700'
                                                                : isDarkMode
                                                                ? 'text-sky-400'
                                                                : 'text-sky-700'
                                                            }`}
                                                          >
                                                            {loc.label}
                                                            {loc.quantity > 1
                                                              ? ` (${loc.quantity}x)`
                                                              : ''}
                                                          </span>
                                                        </React.Fragment>
                                                      ))}
                                                      {pieceLocs.length > 0 && (
                                                        <span aria-hidden="true" className="text-slate-500">·</span>
                                                      )}
                                                      <span
                                                        className={`font-semibold flex items-center gap-1 whitespace-nowrap ${
                                                          isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                                                        }`}
                                                      >
                                                        <Check className="w-3.5 h-3.5" />
                                                        <span>{isUnobtainable ? 'Owned · Legacy' : 'Owned'}</span>
                                                      </span>
                                                    </>
                                                  ) : canRedeemPiece ? (
                                                    <span
                                                      className={`font-semibold flex items-center gap-1 whitespace-nowrap ${
                                                        isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                                                      }`}
                                                    >
                                                      <Zap className="w-3.5 h-3.5" />
                                                      <span>Ready</span>
                                                    </span>
                                                  ) : isUnobtainable ? (
                                                    <span
                                                      className={`font-medium whitespace-nowrap ${
                                                        isDarkMode ? 'text-rose-400/90' : 'text-rose-700'
                                                      }`}
                                                    >
                                                      Retired
                                                    </span>
                                                  ) : (
                                                    <span
                                                      className={`font-medium whitespace-nowrap ${
                                                        isDarkMode ? 'text-slate-400' : 'text-slate-600'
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
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div
          className={`p-12 text-center rounded-xl border space-y-2 ${
            isDarkMode
              ? 'bg-[#132232] border-teal-400/25 text-slate-400'
              : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}
        >
          <Info className="w-8 h-8 mx-auto text-teal-400 opacity-75" />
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

