import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  Coins,
  MapPin,
  CheckCircle2,
  Check,
  Circle,
  Filter,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
} from 'lucide-react';
import { FFXIVItem, GearItem, InventorySlot, ItemCategory } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { RoleGearSetMatrix } from './RoleGearSetMatrix';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { useViewDensity, ViewDensityMode } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { ThemedSelect } from './ThemedSelect';
import {
  CURRENCY_CHEAT_SHEET_DATA,
  CurrencyExchangeItem,
  CollectibleExpansion,
  CollectibleCategory,
  CollectibleRoleFilter,
  EXPANSION_FILTER_OPTIONS,
  COLLECTIBLE_CATEGORY_FILTERS,
  ROLE_FILTER_OPTIONS,
  getCollectibleRoleFilters,
} from '../data/currencyCheatSheetData';
import {
  buildPhysicalInventoryOwnershipIndex,
  buildSyncedUnlockLookup,
  detectCollectibleOwnership,
  normalizeCollectibleMatchName,
  CollectibleOwnershipResult,
} from '../utils/vendorCollectibleTracker';
import {
  CURRENCY_DEF_BY_KEY,
  CATEGORY_PRIMARY_WALLET_KEYS,
  SyncedCurrencyBalances,
  LiveCurrencyBalanceMap,
  buildInventoryTokenLookup,
  buildLiveCurrencyBalanceMap,
  evaluateCurrencyAffordability,
  resolveCurrencyIconForItem,
  resolveCategoryCurrencyIcon,
  CurrencyAffordabilityResult,
} from '../utils/currencyTracker';

interface EncyclopediaViewProps {
  inventory?: InventorySlot[];
  equippedItems?: GearItem[];
  syncedCurrencies?: SyncedCurrencyBalances;
  syncedUnlocks?: SyncedCharacterUnlocks;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  isDarkMode: boolean;
}

const ROWS_PER_PAGE = 25;

const mapCollectibleCategoryToItemCategory = (cat: CollectibleCategory): ItemCategory => {
  switch (cat) {
    case 'Armor':
    case 'Accessory':
    case 'Weapon':
    case 'Chocobo Barding':
    case 'Framing Kit':
      return 'Gear & Glamour';
    case 'Orchestrion Roll':
      return 'Music & Orchestrion';
    case 'Crafting':
    case 'Upgrade Reagent':
      return 'Crafting Material';
    case 'Materia':
      return 'Materia & Catalyst';
    case 'Consumable':
      return 'Food & Tincture';
    case 'Recipe Book':
      return 'Custom Delivery & Quest';
    default:
      return 'Miscellany & Salvage';
  }
};

const CurrencyIconGlyph = React.memo<{
  src: string;
  alt: string;
  title?: string;
  sizeClassName?: string;
}>(({ src, alt, title, sizeClassName = 'w-3.5 h-3.5' }) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return <Coins className={`${sizeClassName} text-amber-400 shrink-0`} aria-hidden="true" />;
  }

  return (
    <img
      src={src}
      alt={alt}
      title={title || alt}
      onError={() => setHasError(true)}
      className={`${sizeClassName} object-contain shrink-0 select-none`}
      loading="lazy"
      decoding="async"
    />
  );
});
CurrencyIconGlyph.displayName = 'CurrencyIconGlyph';

interface CurrencyExchangeRowProps {
  item: CurrencyExchangeItem;
  ownership: CollectibleOwnershipResult;
  affordability: CurrencyAffordabilityResult;
  resolvedIconUrl: string;
  resolvedIconName: string;
  resolvedIconItemId?: number;
  currencyIconUrl: string;
  mappedItemCategory: ItemCategory;
  viewDensity: ViewDensityMode;
  onInspect: (item: CurrencyExchangeItem, ownership: CollectibleOwnershipResult) => void;
  onHoverItem: (
    item: CurrencyExchangeItem,
    ownership: CollectibleOwnershipResult,
    resolvedIconUrl: string,
    resolvedIconItemId: number | undefined,
    rect: DOMRect
  ) => void;
  onLeaveItem: () => void;
}

const CurrencyExchangeRow = React.memo<CurrencyExchangeRowProps>(({
  item,
  ownership,
  affordability,
  resolvedIconUrl,
  resolvedIconName,
  resolvedIconItemId,
  currencyIconUrl,
  mappedItemCategory,
  viewDensity,
  onInspect,
  onHoverItem,
  onLeaveItem,
}) => {
  const balanceVal = affordability.balance ?? 0;
  const deficitVal = affordability.deficit;

  if (viewDensity === 'compact') {
    return (
      <div
        onClick={() => onInspect(item, ownership)}
        onMouseEnter={(e) =>
          onHoverItem(
            item,
            ownership,
            resolvedIconUrl,
            resolvedIconItemId,
            e.currentTarget.getBoundingClientRect()
          )
        }
        onMouseLeave={onLeaveItem}
        className={`min-h-[34px] px-3 py-1.5 flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer ${
          ownership.isOwned
            ? 'bg-emerald-950/12 hover:bg-emerald-950/22'
            : affordability.canAfford && !item.isRepeatable
            ? 'bg-cyan-950/10 hover:bg-cyan-950/20'
            : 'hover:bg-[#101727]/60'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-6 h-6 shrink-0 flex items-center justify-center">
            <FFXIVItemIcon
              icon={resolvedIconUrl}
              name={resolvedIconName}
              itemId={resolvedIconItemId}
              category={mappedItemCategory}
              collectibleCategory={item.category}
              sizeClassName="w-6 h-6"
            />
          </div>

          <span
            className={`font-semibold truncate min-w-0 ${
              ownership.isOwned ? 'text-emerald-200' : 'text-slate-100'
            }`}
            title={item.name}
          >
            {item.name}
          </span>

          <span className="hidden sm:inline-block text-[10px] font-medium px-1.5 py-0.2 rounded bg-[#07090E] text-slate-300 border border-cyan-950/70 whitespace-nowrap shrink-0">
            {item.slotLabel || item.category}
          </span>

          <span
            className="hidden lg:inline-block flex-1 min-w-0 text-[11px] text-slate-400 truncate"
            title={`${item.vendorName} — ${item.zone} (${item.coordinates})`}
          >
            {item.vendorName} · {item.zone}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 font-mono tabular-nums text-[11px] whitespace-nowrap">
            <CurrencyIconGlyph
              src={currencyIconUrl}
              alt={item.currencyName}
              title={item.currencyName}
              sizeClassName="w-3.5 h-3.5"
            />
            <span
              className={`font-bold ${
                affordability.canAfford && !ownership.isOwned ? 'text-cyan-300' : 'text-amber-300'
              }`}
            >
              {item.costQuantity.toLocaleString()}
            </span>
          </div>

          {ownership.isOwned ? (
            <span
              title={
                ownership.source === 'unlocked'
                  ? 'Unlocked on character'
                  : `Auto-detected in ${ownership.locationLabel || 'Storage'}`
              }
              className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold border bg-emerald-500/15 text-emerald-300 border-emerald-500/40 whitespace-nowrap"
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>Owned</span>
            </span>
          ) : affordability.canAfford ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold border bg-cyan-500/15 text-cyan-200 border-cyan-400/50 whitespace-nowrap">
              <Check className="w-2.5 h-2.5 text-cyan-300 shrink-0" />
              <span>Afford</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold border bg-[#07090E] text-amber-300/90 border-amber-500/35 whitespace-nowrap font-mono tabular-nums">
              -{deficitVal.toLocaleString()}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 xl:grid-cols-[152px_minmax(0,1.5fr)_minmax(100px,auto)_minmax(150px,1fr)_96px_76px] gap-2.5 xl:gap-3 items-start xl:items-center px-4 py-2.5 transition-colors ${
        ownership.isOwned
          ? 'bg-emerald-950/12 hover:bg-emerald-950/20'
          : affordability.canAfford && !item.isRepeatable
          ? 'bg-cyan-950/10 hover:bg-cyan-950/20'
          : 'hover:bg-[#101727]/60'
      }`}
    >
      {/* Deterministic Status Cell: Owned (with Location/Unlocked) / Can Afford / Need X More */}
      <div className="flex flex-col items-start gap-1 min-w-0">
        {ownership.isOwned ? (
          <span
            title={
              ownership.source === 'unlocked'
                ? 'Unlocked on character (auto-synced via Dalamud)'
                : `Auto-detected in ${ownership.locationLabel || 'Storage'}`
            }
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-emerald-500/15 text-emerald-300 border-emerald-500/40 whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Owned</span>
          </span>
        ) : affordability.canAfford ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-cyan-500/15 text-cyan-200 border-cyan-400/50 whitespace-nowrap">
            <Check className="w-3 h-3 text-cyan-300 shrink-0" />
            <span>Can Afford</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-[#07090E] text-amber-300/90 border-amber-500/35 whitespace-nowrap font-mono tabular-nums">
            <Circle className="w-3 h-3 text-slate-500 shrink-0" />
            <span>Need {deficitVal.toLocaleString()} More</span>
          </span>
        )}

        {ownership.isOwned ? (
          <span className="text-[10px] font-mono text-emerald-400/90 break-words">
            {ownership.source === 'unlocked' ? 'Unlocked' : ownership.locationLabel || 'Storage'}
            {item.isRepeatable && ownership.ownedCount > 0 ? ` · ×${ownership.ownedCount}` : ''}
          </span>
        ) : (
          <span className="text-[10px] font-mono tabular-nums text-slate-400">
            Held: {balanceVal.toLocaleString()}
          </span>
        )}
      </div>

      {/* Collectible Name + Icon + Metadata */}
      <div className="flex items-start xl:items-center gap-3 min-w-0">
        <FFXIVItemIcon
          icon={resolvedIconUrl}
          name={resolvedIconName}
          itemId={resolvedIconItemId}
          category={mappedItemCategory}
          collectibleCategory={item.category}
          sizeClassName="w-9 h-9 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onInspect(item, ownership)}
              className={`text-left text-xs font-bold leading-snug break-words transition-colors cursor-pointer ${
                ownership.isOwned
                  ? 'text-emerald-200 hover:text-emerald-100'
                  : 'text-slate-100 hover:text-cyan-300'
              }`}
              title={item.name}
            >
              {item.name}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400 mt-0.5">
            {item.roleOrTag && <span className="text-cyan-300/90">{item.roleOrTag}</span>}
            {item.roleOrTag && <span className="text-slate-600">·</span>}
            <span>{item.expansion}</span>
            {item.notes && (
              <>
                <span className="text-slate-600">·</span>
                <span className="text-slate-500 break-words" title={item.notes}>
                  {item.notes}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Slot / Category */}
      <div className="flex items-center min-w-0">
        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#07090E] text-slate-300 border border-cyan-950/70 break-words">
          {item.slotLabel || item.category}
        </span>
      </div>

      {/* Vendor & Location */}
      <div className="min-w-0 text-[11px] text-slate-300">
        <div className="flex items-start gap-1 break-words" title={`${item.vendorName} — ${item.zone} (${item.coordinates})`}>
          <MapPin className="w-3 h-3 text-cyan-400 shrink-0 mt-0.5" />
          <span className="font-medium text-slate-200 break-words">{item.vendorName}</span>
        </div>
        <div className="text-slate-400 pl-4 break-words">
          {item.zone} <span className="font-mono text-slate-500">({item.coordinates})</span>
        </div>
      </div>

      {/* Currency Cost */}
      <div className="flex items-center xl:justify-end gap-1.5 font-mono tabular-nums text-xs whitespace-nowrap">
        <CurrencyIconGlyph
          src={currencyIconUrl}
          alt={item.currencyName}
          title={item.currencyName}
          sizeClassName="w-3.5 h-3.5"
        />
        <span
          title={`${item.costQuantity.toLocaleString()} ${item.currencyName}`}
          className={`font-bold ${affordability.canAfford && !ownership.isOwned ? 'text-cyan-300' : 'text-amber-300'}`}
        >
          {item.costQuantity.toLocaleString()}
        </span>
      </div>

      {/* Details Action */}
      <div className="flex items-center xl:justify-end shrink-0">
        <button
          type="button"
          onClick={() => onInspect(item, ownership)}
          className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-300 hover:text-cyan-300 hover:bg-slate-800/60 border border-transparent hover:border-cyan-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Details
        </button>
      </div>
    </div>
  );
});
CurrencyExchangeRow.displayName = 'CurrencyExchangeRow';

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({
  inventory = [],
  equippedItems = [],
  syncedCurrencies = {},
  syncedUnlocks,
  onSelectItem,
  isDarkMode,
}) => {
  const { viewDensity } = useViewDensity();
  const rowsPerPage = viewDensity === 'grid' ? 50 : ROWS_PER_PAGE;
  const [selectedVendorExpansion, setSelectedVendorExpansion] = useState<'All' | CollectibleExpansion>('All');
  const [selectedVendorRole, setSelectedVendorRole] = useState<CollectibleRoleFilter>('All Roles');
  const [selectedVendorCategory, setSelectedVendorCategory] = useState<'All' | CollectibleCategory>('All');
  const [selectedCurrencyCat, setSelectedCurrencyCat] = useState<string>('all');
  const [vendorSearchQuery, setVendorSearchQuery] = useState<string>('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>('');
  const [missingOnly, setMissingOnly] = useState<boolean>(false);
  const [expandedCurrencyIds, setExpandedCurrencyIds] = useState<Record<string, boolean>>({});
  const [sectionPages, setSectionPages] = useState<Record<string, number>>({});
  const [resolvedCatalogIcons, setResolvedCatalogIcons] = useState<
    Record<string, { id?: number; icon: string }>
  >({});
  const [resolvedTokenIcons, setResolvedTokenIcons] = useState<Record<number, string>>({});
  const resolvedCatalogIconsRef = useRef(resolvedCatalogIcons);
  resolvedCatalogIconsRef.current = resolvedCatalogIcons;
  const catalogLookupAttemptedRef = useRef<Set<string>>(new Set());
  const tokenIconAttemptedRef = useRef<Set<number>>(new Set());
  const isMountedRef = useRef<boolean>(true);
  const [hoveredSlotState, setHoveredSlotState] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(vendorSearchQuery);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [vendorSearchQuery]);

  useEffect(() => {
    setSectionPages({});
  }, [
    debouncedSearchQuery,
    selectedVendorExpansion,
    selectedCurrencyCat,
    selectedVendorRole,
    selectedVendorCategory,
    missingOnly,
  ]);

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

  const buildCurrencyItemModel = useCallback(
    (
      curr: CurrencyExchangeItem,
      ownership?: CollectibleOwnershipResult,
      resolvedIconUrl?: string,
      resolvedIconItemId?: number
    ): FFXIVItem => {
      const validExpansion: FFXIVItem['utility']['expansion'] =
        curr.expansion === 'PvP & Gold Saucer' ? 'A Realm Reborn' : curr.expansion;
      const isSingleUnlock = !curr.isRepeatable;
      const lookupName = (ownership?.matchedItemName || curr.representativeItemName || curr.name).toLowerCase();
      const batchIcon = resolvedCatalogIconsRef.current[lookupName];
      const resolvedId =
        resolvedIconItemId ||
        ownership?.matchedItemId ||
        batchIcon?.id ||
        (curr.representativeItemId && curr.representativeItemId < 500000 ? curr.representativeItemId : undefined) ||
        curr.id;

      return {
        id: resolvedId,
        name: curr.name,
        icon: resolvedIconUrl || ownership?.matchedIconUrl || batchIcon?.icon || '',
        itemLevel: curr.itemLevel || 1,
        rarity:
          curr.category === 'Weapon' ||
          curr.category === 'Armor' ||
          curr.category === 'Accessory'
            ? 'rare'
            : 'uncommon',
        category: mapCollectibleCategoryToItemCategory(curr.category),
        description: curr.description,
        stackSize: isSingleUnlock ? 1 : 999,
        canBeHQ: curr.category === 'Crafting' || curr.category === 'Consumable',
        utility: {
          expansion: validExpansion,
          patchVersion: curr.expansion === 'Dawntrail' ? '7.x' : undefined,
          verdict:
            curr.category === 'Armor' ||
            curr.category === 'Accessory' ||
            curr.category === 'Weapon'
              ? 'raid_exchange'
              : curr.isRepeatable
                ? 'high_value_craft'
                : 'collectible',
          verdictLabel: `${curr.costQuantity.toLocaleString()} ${curr.currencyUnit}`,
          verdictReason: `Sold by ${curr.vendorName} in ${curr.zone} (${curr.coordinates}).`,
          sourceOrigin: `${curr.vendorName} · ${curr.zone} (${curr.coordinates})`,
          marketBoard: {
            isTradable: Boolean(
              curr.isRepeatable &&
                (curr.category === 'Crafting' || curr.category === 'Materia' || curr.category === 'Consumable')
            ),
            marketEstimateGil: 0,
            vendorSellPrice: 0,
            isLiveUniversalis: false,
          },
        },
      };
    },
    []
  );

  const handleInspectCurrencyItem = useCallback(
    (curr: CurrencyExchangeItem, ownership?: CollectibleOwnershipResult) => {
      onSelectItem(buildCurrencyItemModel(curr, ownership));
    },
    [buildCurrencyItemModel, onSelectItem]
  );

  const handleHoverCurrencyItem = useCallback(
    (
      curr: CurrencyExchangeItem,
      ownership: CollectibleOwnershipResult,
      resolvedIconUrl: string,
      resolvedIconItemId: number | undefined,
      rect: DOMRect
    ) => {
      const ffxivItem = buildCurrencyItemModel(curr, ownership, resolvedIconUrl, resolvedIconItemId);
      const syntheticSlot: InventorySlot = {
        id: `currency-hover-${curr.id}`,
        location: 'inventory_1',
        itemId: ffxivItem.id,
        item: ffxivItem,
        quantity: ownership.ownedCount || 0,
        isHQ: false,
        purposeNote: `${curr.costQuantity.toLocaleString()} ${curr.currencyName} · ${curr.vendorName} (${curr.zone})`,
        lastUpdated: new Date().toISOString(),
      };
      setHoveredSlotState({ slot: syntheticSlot, rect });
    },
    [buildCurrencyItemModel]
  );

  const handleLeaveCurrencyItem = useCallback(() => {
    setHoveredSlotState(null);
  }, []);

  const inventoryTokenLookup = useMemo(() => buildInventoryTokenLookup(inventory), [inventory]);
  const liveBalanceMap = useMemo(
    () => buildLiveCurrencyBalanceMap(syncedCurrencies, inventoryTokenLookup),
    [syncedCurrencies, inventoryTokenLookup]
  );
  const inventoryIconById = useMemo(() => {
    const map: Record<number, string> = {};
    for (const slot of inventory) {
      if (slot?.itemId > 0 && slot.item?.icon && !map[slot.itemId]) {
        map[slot.itemId] = slot.item.icon;
      }
    }
    return map;
  }, [inventory]);
  const mergedTokenIcons = useMemo(
    () => ({ ...resolvedTokenIcons, ...inventoryIconById }),
    [resolvedTokenIcons, inventoryIconById]
  );
  const syncedUnlockLookup = useMemo(
    () => buildSyncedUnlockLookup(syncedUnlocks),
    [syncedUnlocks]
  );

  // Precompute O(1) physical storage + equipped + unlocked ownership sets once per inventory/unlock update
  const physicalOwnershipIndex = useMemo(
    () => buildPhysicalInventoryOwnershipIndex(inventory, equippedItems),
    [inventory, equippedItems]
  );

  const ownedLookupSets = useMemo(() => {
    const ownedItemIds = new Set<number>(physicalOwnershipIndex.ownedIds);
    const ownedItemNames = new Set<string>(physicalOwnershipIndex.ownedNames);

    syncedUnlockLookup.byId.forEach((id) => ownedItemIds.add(id));
    syncedUnlockLookup.byName.forEach((name) => ownedItemNames.add(name));

    return { ownedItemIds, ownedItemNames };
  }, [physicalOwnershipIndex, syncedUnlockLookup]);

  // Exclude any Gil entries strictly (Currency Exchange covers tokens & in-game currencies only)
  const currencyOnlyCatalog = useMemo(
    () =>
      CURRENCY_CHEAT_SHEET_DATA.map((cat) => ({
        ...cat,
        exchanges: cat.exchanges.filter(
          (ex) => ex.currencyUnit.trim().toLowerCase() !== 'gil' && ex.currencyName.trim().toLowerCase() !== 'gil'
        ),
      })),
    []
  );

  // Compute O(1) ownership map across all 775 catalog items only when inventory/unlocks change
  const ownershipByCategory = useMemo(() => {
    const byCategory = new Map<string, Map<number, CollectibleOwnershipResult>>();

    for (const cat of currencyOnlyCatalog) {
      const catMap = new Map<number, CollectibleOwnershipResult>();

      for (const ex of cat.exchanges) {
        if (ex.detectPrefixes && ex.detectPrefixes.length > 0) {
          catMap.set(
            ex.id,
            detectCollectibleOwnership(
              ex,
              inventory,
              syncedUnlockLookup,
              equippedItems,
              physicalOwnershipIndex
            )
          );
          continue;
        }

        const cleanTarget = normalizeCollectibleMatchName(ex.name);
        const repLower = normalizeCollectibleMatchName(ex.representativeItemName);
        const hasNameHit =
          (cleanTarget ? ownedLookupSets.ownedItemNames.has(cleanTarget) : false) ||
          (repLower ? ownedLookupSets.ownedItemNames.has(repLower) : false) ||
          Boolean(
            ex.detectNames?.some((dn) => {
              const norm = normalizeCollectibleMatchName(dn);
              return norm ? ownedLookupSets.ownedItemNames.has(norm) : false;
            })
          );

        const explicitRepId =
          ex.representativeItemId && ex.representativeItemId > 0 && ex.representativeItemId < 500000
            ? ex.representativeItemId
            : undefined;
        const hasIdHit =
          Boolean(ex.detectItemIds?.some((id) => id > 0 && ownedLookupSets.ownedItemIds.has(id))) ||
          (explicitRepId ? ownedLookupSets.ownedItemIds.has(explicitRepId) : false) ||
          (ex.id > 0 && ex.id < 500000 && ownedLookupSets.ownedItemIds.has(ex.id));

        if (!hasNameHit && !hasIdHit) {
          catMap.set(ex.id, {
            isOwned: false,
            source: 'none',
            ownedCount: 0,
            remainingCostQuantity: ex.costQuantity,
          });
        } else {
          catMap.set(
            ex.id,
            detectCollectibleOwnership(
              ex,
              inventory,
              syncedUnlockLookup,
              equippedItems,
              physicalOwnershipIndex
            )
          );
        }
      }

      byCategory.set(cat.id, catMap);
    }

    return byCategory;
  }, [
    currencyOnlyCatalog,
    physicalOwnershipIndex,
    ownedLookupSets,
    syncedUnlockLookup,
    inventory,
    equippedItems,
  ]);

  // Available currency options for the active expansion
  const availableCurrencyCategories = useMemo(() => {
    return currencyOnlyCatalog.filter((cat) =>
      cat.exchanges.some(
        (ex) =>
          !ex.isRepeatable &&
          (selectedVendorExpansion === 'All' || ex.expansion === selectedVendorExpansion)
      )
    );
  }, [currencyOnlyCatalog, selectedVendorExpansion]);

  const handleSelectExpansionFilter = (exp: 'All' | CollectibleExpansion) => {
    setSelectedVendorExpansion(exp);
    if (selectedCurrencyCat !== 'all') {
      const stillHasItems = currencyOnlyCatalog.some(
        (cat) =>
          cat.id === selectedCurrencyCat &&
          cat.exchanges.some(
            (ex) => !ex.isRepeatable && (exp === 'All' || ex.expansion === exp)
          )
      );
      if (!stillHasItems) {
        setSelectedCurrencyCat('all');
      }
    }
  };

  // Vendor Catalog Sections with Buyout Progress & Checklist Filtering
  const vendorCatalogSections = useMemo(() => {
    const normalizedSearch = debouncedSearchQuery.trim().toLowerCase();

    return currencyOnlyCatalog
      .filter((cat) => selectedCurrencyCat === 'all' || cat.id === selectedCurrencyCat)
      .map((cat) => {
        const ownershipByItemId =
          ownershipByCategory.get(cat.id) || new Map<number, CollectibleOwnershipResult>();

        const finiteScope = cat.exchanges.filter(
          (ex) =>
            !ex.isRepeatable &&
            (selectedVendorExpansion === 'All' || ex.expansion === selectedVendorExpansion) &&
            (selectedVendorRole === 'All Roles' ||
              getCollectibleRoleFilters(ex).includes(selectedVendorRole)) &&
            (selectedVendorCategory === 'All' || ex.category === selectedVendorCategory)
        );

        let ownedFiniteCount = 0;
        let remainingBuyoutCost = 0;

        finiteScope.forEach((ex) => {
          const own = ownershipByItemId.get(ex.id);
          if (own?.isOwned) {
            ownedFiniteCount++;
          } else {
            remainingBuyoutCost += Number(ex.costQuantity) || 0;
          }
        });

        const visibleRows = cat.exchanges.filter((ex) => {
          if (ex.isRepeatable) return false;
          if (selectedVendorExpansion !== 'All' && ex.expansion !== selectedVendorExpansion) return false;
          if (
            selectedVendorRole !== 'All Roles' &&
            !getCollectibleRoleFilters(ex).includes(selectedVendorRole)
          ) {
            return false;
          }
          if (selectedVendorCategory !== 'All' && ex.category !== selectedVendorCategory) return false;

          const own = ownershipByItemId.get(ex.id);
          if (missingOnly && own?.isOwned) return false;

          if (normalizedSearch) {
            const haystack = [
              ex.name,
              ex.category,
              ex.slotLabel || '',
              ex.roleOrTag || '',
              ex.vendorName,
              ex.zone,
              ex.expansion,
              ex.description,
              ex.notes || '',
            ]
              .join(' ')
              .toLowerCase();
            if (!haystack.includes(normalizedSearch)) return false;
          }

          return true;
        });

        const totalFiniteCount = finiteScope.length;
        const buyoutPct =
          totalFiniteCount > 0 ? Math.round((ownedFiniteCount / totalFiniteCount) * 100) : 0;

        return {
          category: cat,
          totalFiniteCount,
          ownedFiniteCount,
          remainingBuyoutCost,
          buyoutPct,
          visibleRows,
          ownershipByItemId,
        };
      })
      .filter((section) => section.visibleRows.length > 0);
  }, [
    currencyOnlyCatalog,
    ownershipByCategory,
    selectedCurrencyCat,
    selectedVendorExpansion,
    selectedVendorRole,
    selectedVendorCategory,
    missingOnly,
    debouncedSearchQuery,
  ]);

  // Batch-resolve collectible & physical token icons only for the currently visible 25-row page in expanded sections
  useEffect(() => {
    const namesToResolve: string[] = [];
    const knownIds: Record<string, number> = {};
    const queuedLower = new Set<string>();
    const tokenIdsToResolve: number[] = [];
    const queuedTokenIds = new Set<number>();

    const queueName = (rawName: string, knownId?: number) => {
      const clean = rawName.trim();
      const lower = clean.toLowerCase();
      if (
        clean.length < 2 ||
        queuedLower.has(lower) ||
        resolvedCatalogIcons[lower] ||
        catalogLookupAttemptedRef.current.has(lower)
      ) {
        return;
      }
      queuedLower.add(lower);
      catalogLookupAttemptedRef.current.add(lower);
      namesToResolve.push(clean);
      if (knownId && knownId > 0 && knownId < 500000) {
        knownIds[clean] = knownId;
        knownIds[lower] = knownId;
      }
    };

    vendorCatalogSections.forEach((section) => {
      if (!expandedCurrencyIds[section.category.id]) return;

      const totalPages = Math.max(1, Math.ceil(section.visibleRows.length / rowsPerPage));
      const currentPage = Math.min(sectionPages[section.category.id] || 1, totalPages);
      const startIndex = (currentPage - 1) * rowsPerPage;
      const pageRows = section.visibleRows.slice(startIndex, startIndex + rowsPerPage);

      pageRows.forEach((item) => {
        const ownership = section.ownershipByItemId.get(item.id);
        if (!ownership?.matchedIconUrl) {
          const targetName = ownership?.matchedItemName || item.representativeItemName || item.name;
          const targetId =
            ownership?.matchedItemId ||
            item.representativeItemId ||
            (item.id < 500000 ? item.id : undefined);
          queueName(targetName, targetId);
        }

        const tokenId = item.currencyTokenId;
        if (
          tokenId &&
          tokenId > 0 &&
          !mergedTokenIcons[tokenId] &&
          !queuedTokenIds.has(tokenId) &&
          !tokenIconAttemptedRef.current.has(tokenId)
        ) {
          queuedTokenIds.add(tokenId);
          tokenIconAttemptedRef.current.add(tokenId);
          tokenIdsToResolve.push(tokenId);
        }
      });
    });

    if (namesToResolve.length > 0) {
      const CHUNK_SIZE = 40;
      (async () => {
        for (let i = 0; i < namesToResolve.length; i += CHUNK_SIZE) {
          const chunk = namesToResolve.slice(i, i + CHUNK_SIZE);
          const chunkKnownIds: Record<string, number> = {};
          chunk.forEach((n) => {
            const lower = n.toLowerCase();
            if (knownIds[n]) chunkKnownIds[n] = knownIds[n];
            if (knownIds[lower]) chunkKnownIds[lower] = knownIds[lower];
          });

          try {
            const res = await fetch('/api/items/resolve-names', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ names: chunk, knownIds: chunkKnownIds }),
            });
            if (!res.ok) continue;
            const data = await res.json();
            if (!isMountedRef.current || !data?.items || typeof data.items !== 'object') continue;

            const entries = Object.entries(
              data.items as Record<string, { id?: number; name?: string; icon?: string }>
            );
            if (entries.length === 0) continue;

            setResolvedCatalogIcons((prev) => {
              const next = { ...prev };
              entries.forEach(([lowerKey, val]) => {
                if (val?.icon) {
                  next[lowerKey] = { id: val.id, icon: val.icon };
                }
              });
              return next;
            });
          } catch {
            // FFXIVItemIcon handles single-item fallback gracefully if batch call fails
          }
        }
      })();
    }

    if (tokenIdsToResolve.length > 0) {
      const TOKEN_CHUNK_SIZE = 60;
      (async () => {
        for (let i = 0; i < tokenIdsToResolve.length; i += TOKEN_CHUNK_SIZE) {
          const chunk = tokenIdsToResolve.slice(i, i + TOKEN_CHUNK_SIZE);
          try {
            const res = await fetch('/api/items/resolve', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: chunk }),
            });
            if (!res.ok) continue;
            const data = await res.json();
            if (!isMountedRef.current || !data?.items || typeof data.items !== 'object') continue;

            const resolvedEntries: Array<[number, string]> = [];
            for (const [idKey, val] of Object.entries(
              data.items as Record<string, { id?: number; icon?: string }>
            )) {
              const numId = Number(idKey);
              if (!isNaN(numId) && val?.icon) {
                resolvedEntries.push([numId, val.icon]);
              }
            }
            if (resolvedEntries.length > 0) {
              setResolvedTokenIcons((prev) => {
                const next = { ...prev };
                for (const [id, icon] of resolvedEntries) {
                  next[id] = icon;
                }
                return next;
              });
            }
          } catch {
            // Default totem icon fallback remains active
          }
        }
      })();
    }
  }, [vendorCatalogSections, expandedCurrencyIds, sectionPages, rowsPerPage, resolvedCatalogIcons, mergedTokenIcons]);

  // Global finite collectible stats for the active filter scope
  const globalCatalogStats = useMemo(() => {
    let totalFinite = 0;
    let ownedFinite = 0;
    let affordableFinite = 0;
    currencyOnlyCatalog
      .filter((cat) => selectedCurrencyCat === 'all' || cat.id === selectedCurrencyCat)
      .forEach((cat) => {
        const ownershipMap = ownershipByCategory.get(cat.id);
        cat.exchanges.forEach((ex) => {
          if (ex.isRepeatable) return;
          if (selectedVendorExpansion !== 'All' && ex.expansion !== selectedVendorExpansion) return;
          if (
            selectedVendorRole !== 'All Roles' &&
            !getCollectibleRoleFilters(ex).includes(selectedVendorRole)
          ) {
            return;
          }
          if (selectedVendorCategory !== 'All' && ex.category !== selectedVendorCategory) return;
          totalFinite++;
          if (ownershipMap?.get(ex.id)?.isOwned) {
            ownedFinite++;
          } else if (
            evaluateCurrencyAffordability(ex, syncedCurrencies, inventoryTokenLookup, liveBalanceMap)
              .canAfford
          ) {
            affordableFinite++;
          }
        });
      });
    return {
      totalFinite,
      ownedFinite,
      affordableFinite,
    };
  }, [
    currencyOnlyCatalog,
    ownershipByCategory,
    selectedCurrencyCat,
    selectedVendorExpansion,
    selectedVendorRole,
    selectedVendorCategory,
    syncedCurrencies,
    inventoryTokenLookup,
    liveBalanceMap,
  ]);

  const ownedGlobalPct =
    globalCatalogStats.totalFinite > 0
      ? Math.round((globalCatalogStats.ownedFinite / globalCatalogStats.totalFinite) * 100)
      : 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Unified Header & Filter Container */}
      <section
        className={`p-5 sm:px-6 sm:py-5 rounded-2xl border shadow-[0_4px_24px_rgba(0,0,0,0.5)] transition-all ${
          isDarkMode
            ? 'bg-[#0d1018] bg-gradient-to-r from-amber-950/45 via-[#111520] to-[#0d1018] border-amber-500/35'
            : 'bg-gradient-to-r from-amber-50 via-yellow-50 to-white border-amber-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <div className={`text-xs font-semibold tracking-wide ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
              Deterministic Vendor Exchanges · Tomestones, Scrips, Hunt &amp; Society
            </div>
            <h1 className={`font-display text-xl font-bold tracking-[0.02em] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Currency Exchange
            </h1>
            <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'} mt-0.5 max-w-2xl`}>
              Vendor purchases for Tomestones, MGP, Wolf Marks, Trophy Crystals, Hunt Nuts, Scrips, and Allied Society currencies.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0 font-mono tabular-nums">
            <div className={`rounded-xl border px-3 py-2 ${isDarkMode ? 'border-slate-800/90 bg-[#070A12]' : 'border-amber-200 bg-white'}`}>
              <div className="text-[11px] font-sans text-slate-400">Collectibles Owned</div>
              <div className={`text-sm font-bold mt-0.5 ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                {globalCatalogStats.ownedFinite} / {globalCatalogStats.totalFinite}{' '}
                <span className="text-xs font-normal text-amber-400/90">({ownedGlobalPct}%)</span>
              </div>
            </div>
            <div className={`rounded-xl border px-3 py-2 ${isDarkMode ? 'border-slate-800/90 bg-[#070A12]' : 'border-amber-200 bg-white'}`}>
              <div className="text-[11px] font-sans text-slate-400">Can Afford Now</div>
              <div className={`text-sm font-bold mt-0.5 ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                {globalCatalogStats.affordableFinite}
              </div>
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div
          className={`mt-4 pt-4 border-t flex flex-wrap items-center gap-x-2 gap-y-2 ${
            isDarkMode ? 'border-slate-800/80' : 'border-amber-200/70'
          }`}
        >
          <div className="relative flex-1 min-w-[200px] max-w-full">
            <Search className="w-3.5 h-3.5 text-amber-400/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={vendorSearchQuery}
              onChange={(e) => setVendorSearchQuery(e.target.value)}
              placeholder="Search items, vendors, zones..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-[#070A12] border border-slate-800 focus:border-amber-400/70 text-slate-200 placeholder-slate-500 outline-none"
            />
          </div>

          <ThemedSelect
            ariaLabel="Filter by Expansion"
            accentColor="amber"
            value={selectedVendorExpansion}
            onChange={(val) => handleSelectExpansionFilter(val as 'All' | CollectibleExpansion)}
            triggerClassName="px-2.5 font-semibold"
            options={[
              { value: 'All', label: 'All Expansions' },
              ...EXPANSION_FILTER_OPTIONS.map((exp) => ({ value: exp, label: exp })),
            ]}
          />

          <ThemedSelect
            ariaLabel="Filter by Currency"
            accentColor="amber"
            value={selectedCurrencyCat}
            onChange={setSelectedCurrencyCat}
            className="sm:max-w-[200px]"
            triggerClassName="px-2.5 font-semibold"
            options={[
              { value: 'all', label: 'All Currencies' },
              ...availableCurrencyCategories.map((cat) => ({
                value: cat.id,
                label: cat.shortName,
              })),
            ]}
          />

          <ThemedSelect
            ariaLabel="Filter by Role"
            accentColor="amber"
            value={selectedVendorRole}
            onChange={(val) => setSelectedVendorRole(val as CollectibleRoleFilter)}
            triggerClassName="px-2.5 font-semibold"
            options={ROLE_FILTER_OPTIONS.map((roleOpt) => ({
              value: roleOpt,
              label: roleOpt,
            }))}
          />

          <ThemedSelect
            ariaLabel="Filter by Type"
            accentColor="amber"
            value={selectedVendorCategory}
            onChange={(val) => setSelectedVendorCategory(val as 'All' | CollectibleCategory)}
            triggerClassName="px-2.5 font-semibold"
            options={COLLECTIBLE_CATEGORY_FILTERS.map((catFilter) => ({
              value: catFilter,
              label: catFilter === 'All' ? 'All Types' : catFilter,
            }))}
          />

          <button
            type="button"
            onClick={() => setMissingOnly((prev) => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              missingOnly
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                : 'bg-[#070A12] text-slate-400 hover:text-slate-200 border-slate-800'
            }`}
          >
            <Filter className="w-3 h-3" />
            <span>Missing Only</span>
          </button>

          {vendorCatalogSections.length > 0 && (() => {
            const areAllExpanded = vendorCatalogSections.every((s) =>
              Boolean(expandedCurrencyIds[s.category.id])
            );
            return (
              <button
                type="button"
                onClick={() => {
                  if (areAllExpanded) {
                    setExpandedCurrencyIds({});
                  } else {
                    const next: Record<string, boolean> = {};
                    vendorCatalogSections.forEach((s) => {
                      next[s.category.id] = true;
                    });
                    setExpandedCurrencyIds(next);
                  }
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 bg-[#070A12] text-slate-300 hover:text-amber-200 border-slate-800 hover:border-amber-500/50 cursor-pointer"
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-amber-400" />
                <span>{areAllExpanded ? 'Collapse All' : 'Expand All'}</span>
              </button>
            );
          })()}

          <ViewDensitySwitcher isDarkMode={isDarkMode} accent="orange" />
        </div>
      </section>

      {/* Vendor Currency Sections (Collapsed by Default) */}
      {vendorCatalogSections.length > 0 ? (
        <div className="space-y-4">
          {vendorCatalogSections.map((section) => {
            const {
              category: cat,
              totalFiniteCount,
              ownedFiniteCount,
              remainingBuyoutCost,
              buyoutPct,
              visibleRows,
              ownershipByItemId,
            } = section;
            const isVendorComplete = totalFiniteCount > 0 && ownedFiniteCount === totalFiniteCount;
            const isExpanded = Boolean(expandedCurrencyIds[cat.id]);
            const categoryIconMeta = resolveCategoryCurrencyIcon(cat.id);
            const walletKeys = CATEGORY_PRIMARY_WALLET_KEYS[cat.id] || [];

            const renderSectionHeldInline = () => {
              if (cat.id === 'allied_societies') {
                const nonZeroAllied = walletKeys
                  .map((k) => {
                    const def = CURRENCY_DEF_BY_KEY.get(k);
                    const val = liveBalanceMap.walletBalances[k] ?? 0;
                    return def && val > 0 ? { def, val } : null;
                  })
                  .filter((x): x is { def: NonNullable<typeof x>['def']; val: number } => Boolean(x));

                if (nonZeroAllied.length === 0) {
                  return (
                    <span className="text-slate-300">
                      Held: <strong className="text-slate-400">0</strong>
                    </span>
                  );
                }

                return (
                  <span className="inline-flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5 text-slate-300">
                    <span>Held:</span>
                    {nonZeroAllied.map(({ def, val }) => (
                      <span
                        key={def.key}
                        title={`${def.label}: ${val.toLocaleString()}`}
                        className="inline-flex items-center gap-1"
                      >
                        <CurrencyIconGlyph src={def.icon} alt={def.shortLabel} title={def.label} sizeClassName="w-3.5 h-3.5" />
                        <strong className="text-cyan-300">{val.toLocaleString()}</strong>
                      </span>
                    ))}
                  </span>
                );
              }

              if (walletKeys.length === 1) {
                const walletKey = walletKeys[0];
                const def = CURRENCY_DEF_BY_KEY.get(walletKey);
                const val = liveBalanceMap.walletBalances[walletKey] ?? 0;
                return (
                  <span className="text-slate-300" title={def ? `${def.label}: ${val.toLocaleString()}` : undefined}>
                    Held: <strong className={val > 0 ? 'text-cyan-300' : 'text-slate-400'}>{val.toLocaleString()}</strong>
                  </span>
                );
              }

              if (walletKeys.length > 1) {
                return (
                  <span className="inline-flex flex-wrap items-center justify-end gap-x-2.5 gap-y-0.5 text-slate-300">
                    <span>Held:</span>
                    {walletKeys.map((k) => {
                      const def = CURRENCY_DEF_BY_KEY.get(k);
                      if (!def) return null;
                      const val = liveBalanceMap.walletBalances[k] ?? 0;
                      return (
                        <span
                          key={k}
                          title={`${def.label}: ${val.toLocaleString()}`}
                          className="inline-flex items-center gap-1"
                        >
                          <CurrencyIconGlyph src={def.icon} alt={def.shortLabel} title={def.label} sizeClassName="w-3.5 h-3.5" />
                          <strong className={val > 0 ? 'text-cyan-300' : 'text-slate-400'}>
                            {val.toLocaleString()}
                          </strong>
                        </span>
                      );
                    })}
                  </span>
                );
              }

              return null;
            };

            return (
              <div
                key={cat.id}
                className={`rounded-2xl border shadow-md overflow-hidden transition-colors ${
                  isVendorComplete
                    ? 'bg-[#0A1112] border-emerald-500/40 hover:border-emerald-400/60'
                    : 'bg-[#0A0E1A] border-slate-800 hover:border-amber-500/40'
                }`}
              >
                {/* Full-Row Clickable Vendor Header & Buyout Progress */}
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() =>
                    setExpandedCurrencyIds((prev) => ({
                      ...prev,
                      [cat.id]: !prev[cat.id],
                    }))
                  }
                  className={`w-full text-left p-5 space-y-3 hover:bg-slate-900/45 cursor-pointer transition-colors ${
                    isExpanded ? 'border-b border-slate-800/90' : ''
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <CurrencyIconGlyph
                        src={categoryIconMeta.iconUrl}
                        alt={cat.shortName}
                        title={cat.name}
                        sizeClassName="w-7 h-7 mt-1 shrink-0"
                      />
                      <div className="space-y-0.5 min-w-0 flex-1">
                        {cat.capInfo && (
                          <div className="text-xs font-medium text-amber-400/90 truncate">
                            {cat.capInfo}
                          </div>
                        )}
                        <h3 className="font-display text-base sm:text-lg font-bold tracking-[0.02em] text-white">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-slate-400 break-words">
                          {cat.shortDesc}
                        </p>
                      </div>
                    </div>

                    {/* Buyout Summary Figures & Minimalist Chevron Indicator */}
                    <div className="flex items-center justify-between lg:justify-end gap-3.5 min-w-0 max-w-full">
                      {totalFiniteCount > 0 && (
                        <div className="text-left lg:text-right min-w-0">
                          <div className="text-xs font-mono tabular-nums">
                            <span className={isVendorComplete ? 'text-emerald-400 font-bold' : 'text-slate-100 font-bold'}>
                              {ownedFiniteCount} / {totalFiniteCount}
                            </span>{' '}
                            <span className="text-slate-400 font-sans">Collectibles Owned</span>
                            <span className="text-slate-500 ml-1.5">({buyoutPct}%)</span>
                          </div>
                          <div className="text-[11px] font-mono tabular-nums mt-0.5 flex flex-wrap items-center lg:justify-end gap-x-1.5">
                            {renderSectionHeldInline()}
                            <span className="text-slate-600">·</span>
                            {remainingBuyoutCost > 0 ? (
                              <span className="text-amber-300">
                                Remaining Buyout:{' '}
                                <strong>{remainingBuyoutCost.toLocaleString()}</strong>
                              </span>
                            ) : (
                              <span className="text-emerald-400 font-semibold">
                                Vendor Buyout Complete
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-cyan-300' : 'text-slate-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Vendor Buyout Progress Bar */}
                  {totalFiniteCount > 0 && (
                    <div className="w-full h-1.5 bg-[#07090E] rounded-full overflow-hidden border border-cyan-950/80">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isVendorComplete
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-cyan-500 to-amber-400'
                        }`}
                        style={{ width: `${buyoutPct}%` }}
                      />
                    </div>
                  )}
                </button>

                {isExpanded && (
                  <>
                    {(cat.id === 'tomestones_mnemonics' || cat.id === 'tomestones_mathematics') && (
                      <RoleGearSetMatrix
                        tierId={cat.id === 'tomestones_mnemonics' ? 'bygone_brass' : 'historia'}
                        inventory={inventory}
                        equippedItems={equippedItems}
                        onSelectItem={onSelectItem}
                        onHoverSlot={(slot, rect) => setHoveredSlotState({ slot, rect })}
                        onLeaveSlot={(slotId) =>
                          setHoveredSlotState((prev) => (prev?.slot.id === slotId ? null : prev))
                        }
                        isDarkMode={isDarkMode}
                        accent="cyan"
                      />
                    )}

                    {/* Desktop Table Header (Detailed mode only) */}
                    {viewDensity === 'detailed' && (
                      <div className="hidden xl:grid xl:grid-cols-[152px_minmax(0,1.5fr)_minmax(100px,auto)_minmax(150px,1fr)_96px_76px] gap-3 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-[#07090E]/80 border-b border-cyan-950/60">
                        <span>Status / Balance</span>
                        <span>Item</span>
                        <span>Slot / Type</span>
                        <span>Vendor &amp; Location</span>
                        <span className="text-right">Cost</span>
                        <span className="text-right">Details</span>
                      </div>
                    )}

                    {/* Memoized Deterministic Checklist Rows / Grid */}
                    {(() => {
                      const totalRows = visibleRows.length;
                      const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
                      const currentPage = Math.min(sectionPages[cat.id] || 1, totalPages);
                      const pageStart = (currentPage - 1) * rowsPerPage;
                      const pageEnd = Math.min(pageStart + rowsPerPage, totalRows);
                      const paginatedRows = visibleRows.slice(pageStart, pageEnd);

                      return (
                        <>
                          {viewDensity === 'grid' ? (
                            <div className="p-3 grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5">
                              {paginatedRows.map((item) => {
                                const ownership = ownershipByItemId.get(item.id) || {
                                  isOwned: false,
                                  source: 'none' as const,
                                  ownedCount: 0,
                                };
                                const affordability = evaluateCurrencyAffordability(
                                  item,
                                  syncedCurrencies,
                                  inventoryTokenLookup,
                                  liveBalanceMap
                                );
                                const resolvedIconName =
                                  ownership.matchedItemName || item.representativeItemName || item.name;
                                const batchIcon = resolvedCatalogIcons[resolvedIconName.toLowerCase()];
                                const resolvedIconUrl =
                                  ownership.matchedIconUrl || batchIcon?.icon || '';
                                const resolvedIconItemId =
                                  ownership.matchedItemId ||
                                  batchIcon?.id ||
                                  (item.representativeItemId && item.representativeItemId < 500000
                                    ? item.representativeItemId
                                    : undefined);

                                return (
                                  <button
                                    key={`${cat.id}-${item.id}`}
                                    type="button"
                                    onClick={() => {
                                      setHoveredSlotState(null);
                                      handleInspectCurrencyItem(item, ownership);
                                    }}
                                    onMouseEnter={(e) =>
                                      handleHoverCurrencyItem(
                                        item,
                                        ownership,
                                        resolvedIconUrl,
                                        resolvedIconItemId,
                                        e.currentTarget.getBoundingClientRect()
                                      )
                                    }
                                    onMouseLeave={handleLeaveCurrencyItem}
                                    className={`group relative aspect-square rounded-xl border p-1 transition-all cursor-pointer flex items-center justify-center ${
                                      ownership.isOwned
                                        ? 'bg-emerald-950/20 border-emerald-500/45 hover:border-emerald-400'
                                        : affordability.canAfford && !item.isRepeatable
                                        ? 'bg-cyan-950/20 border-cyan-500/50 hover:border-cyan-400'
                                        : 'bg-[#07090E] border-slate-800/80 hover:border-amber-400/60'
                                    }`}
                                  >
                                    <FFXIVItemIcon
                                      icon={resolvedIconUrl}
                                      name={resolvedIconName}
                                      itemId={resolvedIconItemId}
                                      category={mapCollectibleCategoryToItemCategory(item.category)}
                                      collectibleCategory={item.category}
                                      sizeClassName="w-full h-full"
                                    />
                                    <span
                                      className={`absolute top-0.5 left-0.5 w-2 h-2 rounded-full border border-black/60 pointer-events-none ${
                                        ownership.isOwned
                                          ? 'bg-emerald-400'
                                          : affordability.canAfford
                                          ? 'bg-cyan-400'
                                          : 'bg-amber-400/80'
                                      }`}
                                    />
                                    <span className="absolute bottom-0.5 right-0.5 px-1 rounded text-[8.5px] font-mono font-bold bg-black/80 text-amber-200 leading-tight pointer-events-none">
                                      {item.costQuantity}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="divide-y divide-cyan-950/50">
                              {paginatedRows.map((item) => {
                                const ownership = ownershipByItemId.get(item.id) || {
                                  isOwned: false,
                                  source: 'none' as const,
                                  ownedCount: 0,
                                };
                                const affordability = evaluateCurrencyAffordability(
                                  item,
                                  syncedCurrencies,
                                  inventoryTokenLookup,
                                  liveBalanceMap
                                );
                                const rowKey = `${cat.id}-${item.id}`;

                                const resolvedIconName =
                                  ownership.matchedItemName || item.representativeItemName || item.name;
                                const batchIcon = resolvedCatalogIcons[resolvedIconName.toLowerCase()];
                                const resolvedIconUrl =
                                  ownership.matchedIconUrl || batchIcon?.icon || '';
                                const resolvedIconItemId =
                                  ownership.matchedItemId ||
                                  batchIcon?.id ||
                                  (item.representativeItemId && item.representativeItemId < 500000
                                    ? item.representativeItemId
                                    : undefined);
                                const currencyIconMeta = resolveCurrencyIconForItem(item, mergedTokenIcons);

                                return (
                                  <CurrencyExchangeRow
                                    key={rowKey}
                                    item={item}
                                    ownership={ownership}
                                    affordability={affordability}
                                    resolvedIconUrl={resolvedIconUrl}
                                    resolvedIconName={resolvedIconName}
                                    resolvedIconItemId={resolvedIconItemId}
                                    currencyIconUrl={currencyIconMeta.iconUrl}
                                    mappedItemCategory={mapCollectibleCategoryToItemCategory(item.category)}
                                    viewDensity={viewDensity}
                                    onInspect={handleInspectCurrencyItem}
                                    onHoverItem={handleHoverCurrencyItem}
                                    onLeaveItem={handleLeaveCurrencyItem}
                                  />
                                );
                              })}
                            </div>
                          )}

                          {totalRows > rowsPerPage && (
                            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#07090E]/90 border-t border-cyan-950/70 text-xs">
                              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                                Showing <strong className="text-slate-200">{pageStart + 1}</strong>–
                                <strong className="text-slate-200">{pageEnd}</strong> of{' '}
                                <strong className="text-slate-200">{totalRows}</strong>
                              </span>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={currentPage <= 1}
                                  onClick={() =>
                                    setSectionPages((prev) => ({
                                      ...prev,
                                      [cat.id]: Math.max(1, currentPage - 1),
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-cyan-950/80 bg-[#0B101B] text-slate-300 hover:text-cyan-200 hover:border-cyan-500/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                  <span>Prev</span>
                                </button>

                                <span className="px-2 text-[11px] font-mono tabular-nums text-slate-300">
                                  Page <strong className="text-cyan-300">{currentPage}</strong> of{' '}
                                  <strong className="text-slate-200">{totalPages}</strong>
                                </span>

                                <button
                                  type="button"
                                  disabled={currentPage >= totalPages}
                                  onClick={() =>
                                    setSectionPages((prev) => ({
                                      ...prev,
                                      [cat.id]: Math.min(totalPages, currentPage + 1),
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-cyan-950/80 bg-[#0B101B] text-slate-300 hover:text-cyan-200 hover:border-cyan-500/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                                >
                                  <span>Next</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-10 rounded-2xl bg-[#0B101B]/85 border border-cyan-950/80 text-center space-y-3 shadow-md">
          <div className="w-11 h-11 rounded-full bg-cyan-950/70 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="font-sans text-sm font-semibold tracking-normal text-slate-100">
            {missingOnly && !debouncedSearchQuery.trim()
              ? 'All Matching Collectibles Owned'
              : 'No Collectibles Match Current Filters'}
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {missingOnly && !debouncedSearchQuery.trim()
              ? 'Every finite collectible in the selected expansion, role, and category is marked owned.'
              : 'Try clearing your search query or switching expansion, currency, role, or category filters.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedVendorExpansion('All');
              setSelectedVendorRole('All Roles');
              setSelectedVendorCategory('All');
              setSelectedCurrencyCat('all');
              setVendorSearchQuery('');
              setDebouncedSearchQuery('');
              setMissingOnly(false);
              setSectionPages({});
            }}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/40 transition-colors cursor-pointer"
          >
            Reset Catalog Filters
          </button>
        </div>
      )}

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
