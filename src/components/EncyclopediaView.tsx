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
  TrendingUp,
  RefreshCw,
  Store,
  Info,
} from 'lucide-react';
import { FFXIVItem, GearItem, InventorySlot, ItemCategory } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { buildIconLoadOrder, failedItemIconUrls } from '../utils/iconUrlResolver';
import { RoleGearSetMatrix } from './RoleGearSetMatrix';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { useViewDensity, ViewDensityMode } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { ThemedSelect } from './ThemedSelect';
import { PageHeader } from './PageHeader';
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
  getExchangeItemNature,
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
import {
  MarketPriceScope,
  UNIVERSALIS_NA_REGION,
  UniversalisPriceEntry,
  fetchUniversalisBatchPrices,
  getAllFreshCachedPrices,
  getEffectiveMarketPriceInfo,
  inferDataCenterForWorld,
  resolveValidWorldName,
} from '../services/universalisService';

type CurrencySectionMarketScope = 'home' | 'dc' | 'region';

function resolveRegionForDataCenter(dcName: string): { target: string; label: string } {
  const dcLower = dcName.trim().toLowerCase();
  if (dcLower === 'chaos' || dcLower === 'light') {
    return { target: 'Europe', label: 'Europe' };
  }
  if (dcLower === 'materia') {
    return { target: 'Oceania', label: 'Oceania' };
  }
  if (dcLower === 'elemental' || dcLower === 'gaia' || dcLower === 'mana' || dcLower === 'meteor') {
    return { target: 'Japan', label: 'Japan' };
  }
  return { target: UNIVERSALIS_NA_REGION, label: 'North America' };
}

interface EncyclopediaViewProps {
  inventory?: InventorySlot[];
  equippedItems?: GearItem[];
  syncedCurrencies?: SyncedCurrencyBalances;
  syncedUnlocks?: SyncedCharacterUnlocks;
  worldName?: string;
  datacenter?: string;
  marketScope?: MarketPriceScope;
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
  const [urlQueue, setUrlQueue] = useState<string[]>(() =>
    src ? buildIconLoadOrder(src, failedItemIconUrls) : []
  );

  useEffect(() => {
    setUrlQueue(src ? buildIconLoadOrder(src, failedItemIconUrls) : []);
  }, [src]);

  const activeUrl = urlQueue[0] || null;

  if (!activeUrl) {
    return <Coins className={`${sizeClassName} text-amber-400 shrink-0`} aria-hidden="true" />;
  }

  return (
    <img
      src={activeUrl}
      alt={alt}
      title={title || alt}
      onError={() => {
        failedItemIconUrls.add(activeUrl);
        setUrlQueue((prev) => prev.slice(1).filter((u) => !failedItemIconUrls.has(u)));
      }}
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
            ? 'bg-emerald-950/15 hover:bg-emerald-950/25'
            : affordability.canAfford && !item.isRepeatable
            ? 'bg-cyan-950/12 hover:bg-cyan-950/22'
            : 'hover:bg-slate-900/60'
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

          <span className="hidden sm:inline-block text-[10px] font-medium px-1.5 py-0.2 rounded bg-[#070A12] text-slate-300 border border-slate-800 whitespace-nowrap shrink-0">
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
            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold border bg-[#070A12] text-amber-300/90 border-slate-800 whitespace-nowrap font-mono tabular-nums">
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
          ? 'bg-emerald-950/15 hover:bg-emerald-950/22'
          : affordability.canAfford && !item.isRepeatable
          ? 'bg-cyan-950/12 hover:bg-cyan-950/22'
          : 'hover:bg-slate-900/60'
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
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-[#070A12] text-amber-300/90 border-slate-800 whitespace-nowrap font-mono tabular-nums">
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
            {item.roleOrTag && <span className="text-sky-300/90">{item.roleOrTag}</span>}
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
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#070A12] text-slate-300 border border-slate-800 break-words">
          {item.slotLabel || item.category}
        </span>
      </div>

      {/* Vendor & Location */}
      <div className="min-w-0 text-[11px] text-slate-300">
        <div className="flex items-start gap-1 break-words" title={`${item.vendorName} — ${item.zone} (${item.coordinates})`}>
          <MapPin className="w-3 h-3 text-cyan-400/80 shrink-0 mt-0.5" />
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
          className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent hover:border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
  worldName = '',
  datacenter = '',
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
  const [mbMarketScope, setMbMarketScope] = useState<CurrencySectionMarketScope>('home');
  const [marketBoardPricesByScope, setMarketBoardPricesByScope] = useState<
    Record<string, Record<number, UniversalisPriceEntry>>
  >({});
  const [loadingMbCategories, setLoadingMbCategories] = useState<Record<string, boolean>>({});
  const mbFetchedCategoriesRef = useRef<Map<string, string>>(new Map());
  const resolvedCatalogIconsRef = useRef(resolvedCatalogIcons);
  resolvedCatalogIconsRef.current = resolvedCatalogIcons;
  const catalogLookupAttemptedRef = useRef<Set<string>>(new Set());
  const tokenIconAttemptedRef = useRef<Set<number>>(new Set());
  const isMountedRef = useRef<boolean>(true);
  const [hoveredSlotState, setHoveredSlotState] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  const resolvedHomeWorld = useMemo(
    () => resolveValidWorldName(worldName) || '',
    [worldName]
  );
  const resolvedDataCenter = useMemo(
    () =>
      inferDataCenterForWorld(resolvedHomeWorld) ||
      (datacenter || '').trim() ||
      'Primal',
    [datacenter, resolvedHomeWorld]
  );
  const resolvedRegion = useMemo(
    () => resolveRegionForDataCenter(resolvedDataCenter),
    [resolvedDataCenter]
  );
  const universalisTargetScope = useMemo(() => {
    if (mbMarketScope === 'home' && resolvedHomeWorld) {
      return resolvedHomeWorld;
    }
    if (mbMarketScope === 'dc' && resolvedDataCenter) {
      return resolvedDataCenter;
    }
    return resolvedRegion.target;
  }, [mbMarketScope, resolvedHomeWorld, resolvedDataCenter, resolvedRegion.target]);

  const isHomeWorldScopeActive = mbMarketScope === 'home' && Boolean(resolvedHomeWorld);

  const mbScopeOptions = useMemo(() => {
    const opts = [];
    if (resolvedHomeWorld) {
      opts.push({
        value: 'home',
        label: `Home World: ${resolvedHomeWorld}`,
        subLabel: 'Sellable',
      });
    } else {
      opts.push({
        value: 'home',
        label: 'Home World (Sync Character)',
        subLabel: 'Unavailable',
        disabled: true,
      });
    }
    opts.push({
      value: 'dc',
      label: `Data Center: ${resolvedDataCenter}`,
      subLabel: 'Reference',
    });
    opts.push({
      value: 'region',
      label: `Region: ${resolvedRegion.label}`,
      subLabel: 'Reference',
    });
    return opts;
  }, [resolvedHomeWorld, resolvedDataCenter, resolvedRegion.label]);

  const marketBoardPrices = useMemo(() => {
    const cachedForScope = getAllFreshCachedPrices(universalisTargetScope);
    const stateForScope = marketBoardPricesByScope[universalisTargetScope] || {};
    return { ...cachedForScope, ...stateForScope };
  }, [marketBoardPricesByScope, universalisTargetScope]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const prevEncHomeWorldRef = useRef<string>(resolvedHomeWorld);
  useEffect(() => {
    if (prevEncHomeWorldRef.current !== resolvedHomeWorld) {
      prevEncHomeWorldRef.current = resolvedHomeWorld;
      setMbMarketScope('home');
    }
  }, [resolvedHomeWorld]);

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
          ((getExchangeItemNature(ex) === 'collectible' && !ex.isRepeatable) ||
            getExchangeItemNature(ex) === 'marketboard') &&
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
            (ex) =>
              ((getExchangeItemNature(ex) === 'collectible' && !ex.isRepeatable) ||
                getExchangeItemNature(ex) === 'marketboard') &&
              (exp === 'All' || ex.expansion === exp)
          )
      );
      if (!stillHasItems) {
        setSelectedCurrencyCat('all');
      }
    }
  };

  // Vendor Catalog Sections with Two-Section Separation (Collectibles + Eligible Market Board Sales)
  const vendorCatalogSections = useMemo(() => {
    const normalizedSearch = debouncedSearchQuery.trim().toLowerCase();

    return currencyOnlyCatalog
      .filter((cat) => selectedCurrencyCat === 'all' || cat.id === selectedCurrencyCat)
      .map((cat) => {
        const ownershipByItemId =
          ownershipByCategory.get(cat.id) || new Map<number, CollectibleOwnershipResult>();

        const finiteScope = cat.exchanges.filter(
          (ex) =>
            getExchangeItemNature(ex) === 'collectible' &&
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

        const matchesSearch = (ex: CurrencyExchangeItem): boolean => {
          if (!normalizedSearch) return true;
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
          return haystack.includes(normalizedSearch);
        };

        // Section 1: Collectibles (missing items prioritized first)
        const visibleCollectiblesRaw = cat.exchanges.filter((ex) => {
          if (getExchangeItemNature(ex) !== 'collectible' || ex.isRepeatable) return false;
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

          return matchesSearch(ex);
        });

        const visibleRows = [...visibleCollectiblesRaw].sort((a, b) => {
          const aOwned = Boolean(ownershipByItemId.get(a.id)?.isOwned);
          const bOwned = Boolean(ownershipByItemId.get(b.id)?.isOwned);
          if (aOwned !== bOwned) return aOwned ? 1 : -1;
          return 0;
        });

        // Section 2: Eligible for Market Board Sale (shown whenever Role is All Roles / Misc and Category allows Crafting/Materia or All)
        const roleAllowsMarketItems =
          selectedVendorRole === 'All Roles' ||
          selectedVendorRole === 'DoH / DoL' ||
          selectedVendorRole === 'Mounts / Minions / Misc';
        const catAllowsMarketItems =
          selectedVendorCategory === 'All' ||
          selectedVendorCategory === 'Crafting' ||
          selectedVendorCategory === 'Materia';

        const marketBoardRows =
          roleAllowsMarketItems && catAllowsMarketItems
            ? cat.exchanges.filter((ex) => {
                if (getExchangeItemNature(ex) !== 'marketboard') return false;
                if (selectedVendorExpansion !== 'All' && ex.expansion !== selectedVendorExpansion) {
                  return false;
                }
                if (selectedVendorCategory !== 'All' && ex.category !== selectedVendorCategory) {
                  return false;
                }
                return matchesSearch(ex);
              })
            : [];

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
          marketBoardRows,
          ownershipByItemId,
        };
      })
      .filter((section) => section.visibleRows.length > 0 || section.marketBoardRows.length > 0);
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

  const refreshMarketBoardCategory = useCallback(
    async (catId: string, mbRows: CurrencyExchangeItem[], forceRefresh: boolean = false) => {
      const mbIds = Array.from(
        new Set(
          mbRows
            .map((r) => r.representativeItemId || r.id)
            .filter((id) => Number.isInteger(id) && id > 0 && id < 500000)
        )
      );
      if (mbIds.length === 0) return;
      const targetScope = universalisTargetScope;
      if (!forceRefresh && mbFetchedCategoriesRef.current.get(catId) === targetScope) {
        return;
      }
      mbFetchedCategoriesRef.current.set(catId, targetScope);
      setLoadingMbCategories((prev) => ({ ...prev, [catId]: true }));
      try {
        const fetched = await fetchUniversalisBatchPrices(mbIds, targetScope, {
          forceRefresh,
          listingsCount: 3,
          entriesCount: 40,
          requireSalesHistory: true,
        });
        if (!isMountedRef.current) return;
        setMarketBoardPricesByScope((prev) => ({
          ...prev,
          [targetScope]: {
            ...(prev[targetScope] || {}),
            ...fetched,
          },
        }));
      } catch {
        // Silent failure: table displays dash placeholders cleanly
      } finally {
        if (isMountedRef.current) {
          setLoadingMbCategories((prev) => ({ ...prev, [catId]: false }));
        }
      }
    },
    [universalisTargetScope]
  );

  // Auto-fetch Universalis live prices + recent sales count for expanded currency sections with MB items
  useEffect(() => {
    vendorCatalogSections.forEach((section) => {
      if (!expandedCurrencyIds[section.category.id]) return;
      if (section.marketBoardRows.length === 0) return;
      void refreshMarketBoardCategory(section.category.id, section.marketBoardRows, false);
    });
  }, [vendorCatalogSections, expandedCurrencyIds, refreshMarketBoardCategory]);

  // Batch-resolve collectible & Market Board icons for visible rows in expanded sections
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

      [...pageRows, ...section.marketBoardRows].forEach((item) => {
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

  // Global finite collectible stats for the active filter scope (strictly scoped to collectibles)
  const globalCatalogStats = useMemo(() => {
    let totalFinite = 0;
    let ownedFinite = 0;
    let affordableFinite = 0;
    currencyOnlyCatalog
      .filter((cat) => selectedCurrencyCat === 'all' || cat.id === selectedCurrencyCat)
      .forEach((cat) => {
        const ownershipMap = ownershipByCategory.get(cat.id);
        cat.exchanges.forEach((ex) => {
          if (getExchangeItemNature(ex) !== 'collectible' || ex.isRepeatable) return;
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
      <PageHeader
        eyebrow="Deterministic Vendor Exchanges"
        title="Currency Exchange"
        accent="cyan"
        isDarkMode={isDarkMode}
        stats={[
          {
            label: 'Collectibles Owned',
            value: `${globalCatalogStats.ownedFinite} / ${globalCatalogStats.totalFinite}`,
            subValue: `(${ownedGlobalPct}%)`,
          },
          {
            label: 'Can Afford Now',
            value: globalCatalogStats.affordableFinite,
            valueClassName: `text-sm font-bold mt-0.5 whitespace-nowrap tabular-nums ${
              globalCatalogStats.affordableFinite > 0
                ? isDarkMode
                  ? 'text-cyan-300'
                  : 'text-cyan-700'
                : isDarkMode
                ? 'text-slate-100'
                : 'text-slate-900'
            }`,
          },
        ]}
      >
        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={vendorSearchQuery}
              onChange={(e) => setVendorSearchQuery(e.target.value)}
              placeholder="Search items, vendors, zones..."
              className={`w-full h-9 pl-9 pr-3 text-xs rounded-xl border outline-none transition-colors ${
                isDarkMode
                  ? 'bg-[#070A12] border-slate-800 text-slate-100 placeholder-slate-500 focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/25'
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-cyan-500'
              }`}
            />
          </div>

          <ThemedSelect
            ariaLabel="Filter by Expansion"
            accentColor="blue"
            value={selectedVendorExpansion}
            onChange={(val) => handleSelectExpansionFilter(val as 'All' | CollectibleExpansion)}
            triggerClassName="h-9 font-semibold"
            options={[
              { value: 'All', label: 'All Expansions' },
              ...EXPANSION_FILTER_OPTIONS.map((exp) => ({ value: exp, label: exp })),
            ]}
          />

          <ThemedSelect
            ariaLabel="Filter by Currency"
            accentColor="blue"
            value={selectedCurrencyCat}
            onChange={setSelectedCurrencyCat}
            className="sm:max-w-[200px]"
            triggerClassName="h-9 font-semibold"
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
            accentColor="blue"
            value={selectedVendorRole}
            onChange={(val) => setSelectedVendorRole(val as CollectibleRoleFilter)}
            triggerClassName="h-9 font-semibold"
            options={ROLE_FILTER_OPTIONS.map((roleOpt) => ({
              value: roleOpt,
              label: roleOpt,
            }))}
          />

          <ThemedSelect
            ariaLabel="Filter by Type"
            accentColor="blue"
            value={selectedVendorCategory}
            onChange={(val) => setSelectedVendorCategory(val as 'All' | CollectibleCategory)}
            triggerClassName="h-9 font-semibold"
            options={COLLECTIBLE_CATEGORY_FILTERS.map((catFilter) => ({
              value: catFilter,
              label: catFilter === 'All' ? 'All Types' : catFilter,
            }))}
          />

          <button
            type="button"
            onClick={() => setMissingOnly((prev) => !prev)}
            className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              missingOnly
                ? isDarkMode
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                  : 'bg-cyan-100 text-cyan-900 border-cyan-400'
                : isDarkMode
                ? 'bg-[#070A12] text-slate-300 hover:text-white border-slate-800 hover:border-cyan-500/35'
                : 'bg-white text-slate-700 hover:text-slate-900 border-slate-300'
            }`}
          >
            <Filter className={`w-3 h-3 ${missingOnly ? 'text-cyan-300' : ''}`} />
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
                className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#070A12] text-slate-300 hover:text-cyan-200 border-slate-800 hover:border-cyan-500/45'
                    : 'bg-white text-slate-700 hover:text-slate-900 border-slate-300'
                }`}
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-cyan-400" />
                <span>{areAllExpanded ? 'Collapse All' : 'Expand All'}</span>
              </button>
            );
          })()}

          <ViewDensitySwitcher isDarkMode={isDarkMode} accent="cyan" />
        </div>
      </PageHeader>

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
              marketBoardRows,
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
                className={`rounded-2xl border overflow-hidden transition-colors ${
                  isDarkMode
                    ? isVendorComplete
                      ? 'bg-[#0B101B] border-emerald-500/35'
                      : isExpanded
                      ? 'bg-[#0B101B] border-cyan-500/40'
                      : 'bg-[#0B101B]/95 border-slate-800/90 hover:border-cyan-500/35'
                    : 'bg-white border-slate-200'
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
                  className={`w-full px-5 py-4 flex flex-col gap-3 text-left transition-colors cursor-pointer ${
                    isDarkMode
                      ? `hover:bg-[#0E1422] ${isExpanded ? 'border-b border-slate-800/80' : ''}`
                      : `hover:bg-slate-50 ${isExpanded ? 'border-b border-slate-200' : ''}`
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
                          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-sky-400/90 truncate">
                            {cat.capInfo}
                          </div>
                        )}
                        <h3 className={`text-base font-bold leading-snug ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          {cat.name}
                        </h3>
                        <p className="text-xs text-slate-400 break-words">
                          {cat.shortDesc}
                        </p>
                      </div>
                    </div>

                    {/* Buyout Summary Figures & Minimalist Chevron Indicator */}
                    <div className="flex items-center justify-between lg:justify-end gap-3.5 min-w-0 max-w-full">
                      {totalFiniteCount > 0 ? (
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
                      ) : (
                        <div className="text-left lg:text-right min-w-0">
                          <div className="text-[11px] font-mono tabular-nums flex flex-wrap items-center lg:justify-end gap-x-1.5">
                            {renderSectionHeldInline()}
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
                    <div className="w-full h-1.5 bg-[#070A12] rounded-full overflow-hidden border border-slate-800">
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

                    {/* Section 1: Missing Collectibles (Completionist Priority) */}
                    {visibleRows.length > 0 && (() => {
                      const totalRows = visibleRows.length;
                      const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
                      const currentPage = Math.min(sectionPages[cat.id] || 1, totalPages);
                      const pageStart = (currentPage - 1) * rowsPerPage;
                      const pageEnd = Math.min(pageStart + rowsPerPage, totalRows);
                      const paginatedRows = visibleRows.slice(pageStart, pageEnd);
                      const missingVisibleCount = visibleRows.filter(
                        (r) => !ownershipByItemId.get(r.id)?.isOwned
                      ).length;

                      return (
                        <div>
                          <div className="px-4 py-2.5 bg-[#0E1422] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-cyan-300">
                                Section 1 · Missing Collectibles (Completionist Priority)
                              </span>
                            </div>
                            <span className="text-[11px] font-mono text-slate-400">
                              <strong className={missingVisibleCount > 0 ? 'text-amber-300' : 'text-emerald-400'}>
                                {missingVisibleCount}
                              </strong>{' '}
                              Missing · {totalRows} In Filter
                            </span>
                          </div>

                          {/* Desktop Table Header (Detailed mode only) */}
                          {viewDensity === 'detailed' && (
                            <div className="hidden xl:grid xl:grid-cols-[152px_minmax(0,1.5fr)_minmax(100px,auto)_minmax(150px,1fr)_96px_76px] gap-3 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-[#070A12]/90 border-b border-slate-800/80">
                              <span>Status / Balance</span>
                              <span>Item</span>
                              <span>Slot / Type</span>
                              <span>Vendor &amp; Location</span>
                              <span className="text-right">Cost</span>
                              <span className="text-right">Details</span>
                            </div>
                          )}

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
                                    className={`group relative aspect-square rounded-lg border p-1 transition-all cursor-pointer flex items-center justify-center ${
                                      ownership.isOwned
                                        ? 'bg-emerald-950/20 border-emerald-500/45 hover:border-emerald-400'
                                        : affordability.canAfford && !item.isRepeatable
                                        ? 'bg-cyan-950/20 border-cyan-500/50 hover:border-cyan-400'
                                        : 'bg-[#070A12] border-slate-800 hover:border-slate-600'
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
                            <div className="divide-y divide-slate-800/75">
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
                            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#070A12]/90 border-t border-slate-800 text-xs">
                              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                                Showing <strong className="text-slate-100">{pageStart + 1}</strong>–
                                <strong className="text-slate-100">{pageEnd}</strong> of{' '}
                                <strong className="text-slate-100">{totalRows}</strong>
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
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-800 bg-[#0E1422] text-slate-300 hover:text-white hover:border-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                  <span>Prev</span>
                                </button>

                                <span className="px-2 text-[11px] font-mono tabular-nums text-slate-300">
                                  Page <strong className="text-cyan-300">{currentPage}</strong> of{' '}
                                  <strong className="text-slate-100">{totalPages}</strong>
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
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-800 bg-[#0E1422] text-slate-300 hover:text-white hover:border-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                                >
                                  <span>Next</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Section 2: Eligible for Market Board Sale (Live Universalis Profit Ranking) */}
                    {marketBoardRows.length > 0 && (() => {
                      const isMbLoading = Boolean(loadingMbCategories[cat.id]);

                      const rankedMbRows = marketBoardRows
                        .map((mbItem) => {
                          const targetId = mbItem.representativeItemId || mbItem.id;
                          const priceEntry = marketBoardPrices[targetId];
                          const marketInfo = getEffectiveMarketPriceInfo(
                            priceEntry,
                            false,
                            resolvedHomeWorld
                          );
                          const sellsFor = marketInfo.price || 0;
                          const salesCount = priceEntry?.recentSalesCount;
                          const saleVelocity = priceEntry?.saleVelocity;
                          const affordability = evaluateCurrencyAffordability(
                            mbItem,
                            syncedCurrencies,
                            inventoryTokenLookup,
                            liveBalanceMap
                          );
                          const heldBalance = affordability.balance ?? 0;
                          const affordableQty =
                            mbItem.costQuantity > 0 && heldBalance > 0
                              ? Math.floor(heldBalance / mbItem.costQuantity)
                              : 0;
                          const effectiveQty = affordableQty > 0 ? affordableQty : 1;
                          const totalGil = sellsFor * effectiveQty;
                          const gilPerCurrency =
                            mbItem.costQuantity > 0 && sellsFor > 0
                              ? Math.round((sellsFor / mbItem.costQuantity) * 10) / 10
                              : 0;

                          return {
                            item: mbItem,
                            targetId,
                            sellsFor,
                            sellWorld: isHomeWorldScopeActive
                              ? resolvedHomeWorld
                              : marketInfo.worldName,
                            salesCount,
                            saleVelocity,
                            heldBalance,
                            affordableQty,
                            effectiveQty,
                            totalGil,
                            gilPerCurrency,
                            ownership: ownershipByItemId.get(mbItem.id) || {
                              isOwned: false,
                              source: 'none' as const,
                              ownedCount: 0,
                            },
                          };
                        })
                        .sort((a, b) => {
                          if (b.totalGil !== a.totalGil) return b.totalGil - a.totalGil;
                          if (b.gilPerCurrency !== a.gilPerCurrency) {
                            return b.gilPerCurrency - a.gilPerCurrency;
                          }
                          return (b.salesCount || 0) - (a.salesCount || 0);
                        });

                      return (
                        <div className={visibleRows.length > 0 ? 'border-t border-slate-800/80' : ''}>
                          <div className="px-4 py-2.5 bg-[#0c1614] border-b border-emerald-500/25 flex flex-wrap items-center justify-between gap-2.5">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-300">
                                Section 2 · Eligible for Market Board Sale — Live Universalis Profit Ranking
                              </span>
                              {isHomeWorldScopeActive ? (
                                <span
                                  className="inline-flex items-center gap-1 text-[10.5px] font-medium px-2 py-0.5 rounded-md bg-emerald-950/65 text-emerald-300 border border-emerald-500/30 whitespace-nowrap"
                                  title={`Profit rankings reflect actual retainer Market Board listings on ${resolvedHomeWorld}, where your character can list items for sale.`}
                                >
                                  <Store className="w-3 h-3 shrink-0 text-emerald-400" />
                                  <span>Selling on {resolvedHomeWorld}</span>
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center gap-1 text-[10.5px] font-medium px-2 py-0.5 rounded-md bg-amber-950/55 text-amber-300 border border-amber-500/35 whitespace-nowrap cursor-help"
                                  title={`Cross-world prices are for reference and buying only. FFXIV retainers can only list items for sale on ${resolvedHomeWorld || 'your Home World'}.`}
                                >
                                  <Info className="w-3 h-3 shrink-0 text-amber-400" />
                                  <span>Cross-world reference only</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <ThemedSelect
                                id={`mb-scope-select-${cat.id}`}
                                ariaLabel="Market Board Price Scope"
                                value={
                                  isHomeWorldScopeActive
                                    ? 'home'
                                    : mbMarketScope === 'dc'
                                    ? 'dc'
                                    : 'region'
                                }
                                onChange={(val) =>
                                  setMbMarketScope(val as CurrencySectionMarketScope)
                                }
                                options={mbScopeOptions}
                                accentColor={isHomeWorldScopeActive ? 'emerald' : 'amber'}
                                triggerClassName="!py-1 !px-2.5 !text-[11px] min-w-[185px]"
                                isDarkMode={isDarkMode}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  void refreshMarketBoardCategory(cat.id, marketBoardRows, true)
                                }
                                disabled={isMbLoading}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#070A12] hover:bg-emerald-950/50 text-slate-300 hover:text-emerald-200 border border-slate-800 hover:border-emerald-500/45 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                title={`Refresh live ${universalisTargetScope} Market Board prices`}
                              >
                                <RefreshCw className={`w-3 h-3 ${isMbLoading ? 'animate-spin text-emerald-400' : ''}`} />
                                <span>{isMbLoading ? 'Updating...' : 'Refresh'}</span>
                              </button>
                            </div>
                          </div>

                          {!isHomeWorldScopeActive && (
                            <div className="px-4 py-1.5 bg-amber-950/20 border-b border-amber-500/20 text-[11px] text-amber-200/85 flex items-center gap-1.5">
                              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span>
                                Showing{' '}
                                {mbMarketScope === 'dc'
                                  ? `${resolvedDataCenter} Data Center`
                                  : `${resolvedRegion.label} Region`}{' '}
                                listings for reference/buying only — retainers can only sell on{' '}
                                <strong className="text-amber-200">
                                  {resolvedHomeWorld || 'your Home World'}
                                </strong>
                                .
                              </span>
                            </div>
                          )}

                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-[#070A12]/90 border-b border-slate-800/80">
                                  <th className="py-2 px-4">Item</th>
                                  <th className="py-2 px-3 text-right whitespace-nowrap">Sales</th>
                                  <th className="py-2 px-3 text-right whitespace-nowrap">Price</th>
                                  <th className="py-2 px-3 text-right whitespace-nowrap">Qty</th>
                                  <th className="py-2 px-3 text-right whitespace-nowrap">Sells for</th>
                                  <th className="py-2 px-4 text-right whitespace-nowrap">Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/75 text-xs">
                                {rankedMbRows.map((row) => {
                                  const { item } = row;
                                  const resolvedIconName =
                                    row.ownership.matchedItemName || item.representativeItemName || item.name;
                                  const batchIcon = resolvedCatalogIcons[resolvedIconName.toLowerCase()];
                                  const resolvedIconUrl =
                                    row.ownership.matchedIconUrl || batchIcon?.icon || '';
                                  const resolvedIconItemId =
                                    row.ownership.matchedItemId ||
                                    batchIcon?.id ||
                                    (item.representativeItemId && item.representativeItemId < 500000
                                      ? item.representativeItemId
                                      : undefined);
                                  const currencyIconMeta = resolveCurrencyIconForItem(item, mergedTokenIcons);

                                  return (
                                    <tr
                                      key={`${cat.id}-mb-${item.id}`}
                                      onClick={() => handleInspectCurrencyItem(item, row.ownership)}
                                      onMouseEnter={(e) =>
                                        handleHoverCurrencyItem(
                                          item,
                                          row.ownership,
                                          resolvedIconUrl,
                                          resolvedIconItemId,
                                          e.currentTarget.getBoundingClientRect()
                                        )
                                      }
                                      onMouseLeave={handleLeaveCurrencyItem}
                                      className="hover:bg-emerald-950/15 transition-colors cursor-pointer"
                                    >
                                      <td className="py-2.5 px-4 min-w-[220px]">
                                        <div className="flex items-center gap-2.5">
                                          <FFXIVItemIcon
                                            icon={resolvedIconUrl}
                                            name={resolvedIconName}
                                            itemId={resolvedIconItemId}
                                            category={mapCollectibleCategoryToItemCategory(item.category)}
                                            collectibleCategory={item.category}
                                            sizeClassName="w-8 h-8 shrink-0"
                                          />
                                          <div className="min-w-0">
                                            <div className="font-semibold text-slate-100 hover:text-emerald-300 transition-colors truncate">
                                              {item.name}
                                            </div>
                                            <div className="text-[10.5px] text-slate-400 truncate">
                                              {item.vendorName} · {item.zone}
                                              {row.gilPerCurrency > 0 && (
                                                <span className="text-emerald-400/85 font-mono ml-1.5">
                                                  ({row.gilPerCurrency.toLocaleString()} Gil/{item.currencyUnit})
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </td>

                                      <td
                                        className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap"
                                        title={
                                          typeof row.salesCount === 'number'
                                            ? `Recent sales on ${universalisTargetScope}: ${row.salesCount}${typeof row.saleVelocity === 'number' && row.saleVelocity > 0 ? ` (~${row.saleVelocity.toFixed(1)}/day)` : ''}`
                                            : undefined
                                        }
                                      >
                                        {typeof row.salesCount === 'number' ? (
                                          <div>
                                            <span className="text-slate-200 font-semibold">
                                              {row.salesCount >= 40 ? '40+' : row.salesCount}
                                            </span>
                                            {typeof row.saleVelocity === 'number' && row.saleVelocity > 0 && (
                                              <div className="text-[10px] text-slate-500">
                                                {row.saleVelocity >= 10
                                                  ? `${Math.round(row.saleVelocity)}/day`
                                                  : `${row.saleVelocity.toFixed(1)}/day`}
                                              </div>
                                            )}
                                          </div>
                                        ) : isMbLoading ? (
                                          <span className="text-slate-500">...</span>
                                        ) : (
                                          <span className="text-slate-500">—</span>
                                        )}
                                      </td>

                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                        <span className="inline-flex items-center justify-end gap-1 text-amber-300 font-semibold">
                                          <CurrencyIconGlyph
                                            src={currencyIconMeta.iconUrl}
                                            alt={item.currencyName}
                                            title={item.currencyName}
                                            sizeClassName="w-3.5 h-3.5"
                                          />
                                          <span>{item.costQuantity.toLocaleString()}</span>
                                        </span>
                                      </td>

                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                        {row.affordableQty > 0 ? (
                                          <span
                                            className="text-cyan-300 font-bold"
                                            title={`Can buy ${row.affordableQty} with held ${row.heldBalance.toLocaleString()} ${item.currencyUnit}`}
                                          >
                                            {row.affordableQty.toLocaleString()}x
                                          </span>
                                        ) : (
                                          <span
                                            className="text-slate-500"
                                            title="Showing 1x unit profit estimate (0 held)"
                                          >
                                            1x
                                          </span>
                                        )}
                                      </td>

                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                                        {row.sellsFor > 0 ? (
                                          <div
                                            title={
                                              isHomeWorldScopeActive
                                                ? `Lowest active Market Board listing on ${resolvedHomeWorld}`
                                                : `Cross-world listing on ${row.sellWorld || universalisTargetScope} — reference/buying price only (selling requires ${resolvedHomeWorld || 'your Home World'})`
                                            }
                                          >
                                            <span className="text-slate-100 font-semibold">
                                              {row.sellsFor.toLocaleString()} Gil
                                            </span>
                                            {row.sellWorld && (
                                              <div
                                                className={`text-[10px] ${
                                                  isHomeWorldScopeActive
                                                    ? 'text-emerald-400/75'
                                                    : row.sellWorld.toLowerCase() === resolvedHomeWorld.toLowerCase()
                                                    ? 'text-emerald-400/75'
                                                    : 'text-amber-300/75'
                                                }`}
                                              >
                                                {row.sellWorld}
                                              </div>
                                            )}
                                          </div>
                                        ) : isMbLoading ? (
                                          <span className="text-slate-500">Loading...</span>
                                        ) : (
                                          <span className="text-slate-500">—</span>
                                        )}
                                      </td>

                                      <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                                        {row.totalGil > 0 ? (
                                          <span className="text-emerald-400 font-bold text-[13px]">
                                            {row.totalGil.toLocaleString()} Gil
                                          </span>
                                        ) : isMbLoading ? (
                                          <span className="text-slate-500">...</span>
                                        ) : (
                                          <span className="text-slate-500">—</span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800/90 bg-[#0B101B]/95 p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-[#070A12] border border-slate-800 flex items-center justify-center mx-auto text-cyan-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-100">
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
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#070A12] hover:bg-slate-900 text-cyan-300 border border-slate-800 hover:border-cyan-500/45 transition-colors cursor-pointer"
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
