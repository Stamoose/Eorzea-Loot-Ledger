import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Coins,
  MapPin,
  Hammer,
  Award,
  BookOpen,
  TrendingUp,
  Store,
  Compass,
  AlertCircle,
  Clock,
  Shield,
  Layers,
  Globe,
  Swords,
  Shirt,
  ArrowLeft,
  ArrowUpRight,
  Package,
  CheckCircle2,
  ChevronRight,
  Search,
  Copy,
  Check,
} from 'lucide-react';
import {
  CofferContentsResult,
  CofferRewardItem,
  CraftingUtility,
  FFXIVItem,
  GearUpgradePathResult,
  InventorySlot,
  StorageLocation,
  VendorPurchaseUtility,
  VerdictType,
} from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import {
  BeveledCardTone,
  CornerBracketCap,
  getBeveledIconSocketStyle,
  resolveItemBeveledTone,
} from './BeveledItemCard';
import { deriveAuthenticRarity } from './ItemHoverTooltip';
import { buildIconLoadOrder, failedItemIconUrls } from '../utils/iconUrlResolver';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { classifyFFXIVItem, getNpcSellPrice, getQuestUnlockInfo, getRetiredItemInfo, getTradeInTriageRecommendation, hasCachedNpcSellPriceEntry, isCurrencyItemByName, isEquippableUpgradeBaseItem, isExplicitlyNonUniqueItem, isRedundantActionHint, isVendorUnsellableItem, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { lookupRelicChainStage } from '../utils/relicWeaponData';
import { apiFetchWithTimeout, METADATA_FETCH_TIMEOUT_MS } from '../services/apiConfig';
import { cleanRetainerDisplayName, getItemLocations } from '../utils/locationHelper';
import {
  FFXIVExpansionCode,
  getVendorZoneExpansion,
  groupSortedVendors,
  mergeAndSortVendors,
  splitVendorLocationParts,
} from '../utils/vendorSortHelper';
import {
  cacheItemTradability,
  cofferRewardToFFXIVItem,
  enrichItemSynchronously,
  fetchCofferContentsCached,
  fetchGearUpgradePathCached,
  fetchItemNpcSellPrice,
  fetchItemRecipesCached,
  fetchItemTradabilityAndMetadata,
  fetchItemVendorsCached,
  fetchRelicLinkedItemsCached,
  getCachedCofferContents,
  getCachedGearUpgradePath,
  getCachedItemIconAndIdByName,
  getCachedItemMetadata,
  getCachedItemRecipes,
  getCachedItemTradability,
  getCachedItemVendors,
  getCachedRelicLinkedItems,
  isGenericPlaceholderIcon,
  resolveItemIconAndIdByName,
  resolveItemIconByIdDirect,
  resolveItemSynchronous,
} from '../services/ffxivApiService';
import {
  MarketPriceScope,
  UNIVERSALIS_NA_REGION,
  inferDataCenterForWorld,
  computeOutlierFilteredSaleAverage,
  fetchUniversalisMarketDetail,
  getCachedUniversalisMarketDetail,
  getCachedUniversalisPrice,
  getEffectiveMarketPriceInfo,
  normalizeUniversalisItemId,
  resolveValidWorldName,
} from '../services/universalisService';
import { ItemUsageIndicator, isValidMeldableMateria } from './ItemUsageIndicator';
import {
  getMateriaStatProfile,
  getGearStatProfile,
  getConsumableBuffProfile,
} from '../utils/ffxivStatCalculator';
import { isSoulCrystalItem } from '../utils/actualGearStats';
import { resolveMateriaInfo } from '../utils/materiaHelper';
import { getSynthesizedCraftingSources, ItemHoverTooltip } from './ItemHoverTooltip';
import type { AppTabId } from './SideNav';
import {
  getItemAccentModalGlowPreset,
  getTabModalGlowPreset,
} from '../utils/modalThemeGlow';
import { CURRENCY_WALLET_DEFINITIONS } from '../utils/currencyTracker';
import { FieldActionIcon } from './FieldActionIcon';
import type { InspectedFieldActionTarget } from './FieldActionDetailModal';
import { getLostActionsForFragment } from '../utils/fieldOperationsData';

function resolveWalletCurrencyIcon(label: string): string | null {
  const clean = (label || '').trim().toLowerCase();
  if (!clean) return null;
  if (clean.includes('poetic')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'poetics')?.icon || null;
  if (clean.includes('mnemonic')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'mnemonics')?.icon || null;
  if (clean.includes('mathematic')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'mathematics')?.icon || null;
  if (clean.includes('bicolor') || clean.includes('gemstone')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'bicolor_gemstones')?.icon || null;
  if (clean.includes('sack of nuts') || clean.includes('sacks of nuts') || clean === 'nuts') return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'sacks_of_nuts')?.icon || null;
  if (clean.includes('centurio')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'centurio_seals')?.icon || null;
  if (clean.includes('allied seal')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'allied_seals')?.icon || null;
  if (clean.includes('wolf mark')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'wolf_marks')?.icon || null;
  if (clean.includes('trophy crystal')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'trophy_crystals')?.icon || null;
  if (clean === 'mgp' || clean.includes('gold saucer')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'mgp')?.icon || null;
  if (clean.includes('orange') && clean.includes('crafter')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'orange_crafter_scrips')?.icon || null;
  if (clean.includes('purple') && clean.includes('crafter')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'purple_crafter_scrips')?.icon || null;
  if (clean.includes('orange') && clean.includes('gatherer')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'orange_gatherer_scrips')?.icon || null;
  if (clean.includes('purple') && clean.includes('gatherer')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'purple_gatherer_scrips')?.icon || null;
  if (clean.includes('bozjan cluster')) return CURRENCY_WALLET_DEFINITIONS.find((d) => d.key === 'bozjan_cluster')?.icon || null;
  const matched = CURRENCY_WALLET_DEFINITIONS.find((d) => {
    const labelBase = d.label.replace(/\s*\([^)]*\)/g, '').toLowerCase();
    return clean.includes(d.shortLabel.toLowerCase()) || clean.includes(labelBase);
  });
  return matched ? matched.icon : null;
}

const TradeInCurrencyIcon: React.FC<{ currencyName: string; fallbackIcon?: string }> = React.memo(({ currencyName, fallbackIcon }) => {
  const walletIcon = resolveWalletCurrencyIcon(currencyName);
  const cachedIcon = !walletIcon ? getCachedItemIconAndIdByName(currencyName)?.iconUrl || null : null;
  const initialRaw = walletIcon || cachedIcon || fallbackIcon || null;
  const [urlQueue, setUrlQueue] = useState<string[]>(() =>
    initialRaw ? buildIconLoadOrder(initialRaw, failedItemIconUrls) : []
  );

  useEffect(() => {
    const direct =
      resolveWalletCurrencyIcon(currencyName) ||
      getCachedItemIconAndIdByName(currencyName)?.iconUrl ||
      fallbackIcon ||
      null;
    setUrlQueue(direct ? buildIconLoadOrder(direct, failedItemIconUrls) : []);
    if (direct || !currencyName || /^(?:exchange tokens?|currency)$/i.test(currencyName.trim())) return;

    let cancelled = false;
    resolveItemIconAndIdByName(currencyName)
      .then((res) => {
        if (!cancelled && res?.iconUrl) {
          setUrlQueue(buildIconLoadOrder(res.iconUrl, failedItemIconUrls));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [currencyName, fallbackIcon]);

  const activeUrl = urlQueue[0] || null;

  if (!activeUrl) {
    return <Coins className="w-3.5 h-3.5 text-[#E5C358] shrink-0" aria-hidden="true" />;
  }

  return (
    <img
      src={activeUrl}
      alt={currencyName}
      title={currencyName}
      onError={() => {
        failedItemIconUrls.add(activeUrl);
        setUrlQueue((prev) => prev.slice(1).filter((u) => !failedItemIconUrls.has(u)));
      }}
      className="w-4 h-4 object-contain shrink-0 rounded-[2px] select-none"
      loading="lazy"
      decoding="async"
    />
  );
});
TradeInCurrencyIcon.displayName = 'TradeInCurrencyIcon';

type InspectorMarketScope = 'home' | 'dc' | 'all_na';

interface ItemUtilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: FFXIVItem | null;
  inventorySlot?: InventorySlot | null;
  inventory?: InventorySlot[];
  onUpdateInventorySlot?: (updatedSlot: InventorySlot) => void;
  currentWorld: string;
  currentDataCenter?: string;
  marketScope?: MarketPriceScope;
  activeSectionTab?: AppTabId;
  useItemAccentGlow?: boolean;
  onInspectFieldAction?: (target: InspectedFieldActionTarget) => void;
  isTopMost?: boolean;
  modalZIndexClass?: string;
  isDarkMode: boolean;
}

const STORAGE_LOCATIONS: { id: StorageLocation; label: string }[] = [
  { id: 'inventory_1', label: 'Inventory Bag 1' },
  { id: 'inventory_2', label: 'Inventory Bag 2' },
  { id: 'inventory_3', label: 'Inventory Bag 3' },
  { id: 'inventory_4', label: 'Inventory Bag 4' },
  { id: 'saddlebag', label: 'Chocobo Saddlebag' },
  { id: 'retainer_1', label: 'Retainer 1' },
  { id: 'retainer_2', label: 'Retainer 2' },
  { id: 'retainer_3', label: 'Retainer 3' },
  { id: 'retainer_4', label: 'Retainer 4' },
  { id: 'retainer_5', label: 'Retainer 5' },
  { id: 'retainer_6', label: 'Retainer 6' },
  { id: 'retainer_7', label: 'Retainer 7' },
  { id: 'retainer_8', label: 'Retainer 8' },
  { id: 'retainer_9', label: 'Retainer 9' },
  { id: 'retainer_10', label: 'Retainer 10' },
  { id: 'armory_chest', label: 'Armory Chest' },
  { id: 'equipped', label: 'Equipped Gear' },
  { id: 'glamour_dresser', label: 'Glamour Dresser' },
  { id: 'armoire', label: 'Armoire' },
  { id: 'fc_chest', label: 'Free Company Chest' },
];

function formatShortExpansion(expansion?: string): string {
  switch (expansion) {
    case 'A Realm Reborn':
      return 'ARR';
    case 'Heavensward':
      return 'HW';
    case 'Stormblood':
      return 'SB';
    case 'Shadowbringers':
      return 'ShB';
    case 'Endwalker':
      return 'EW';
    case 'Dawntrail':
      return 'DT';
    default:
      return expansion || '';
  }
}

function formatRelativeSaleTime(timestamp?: number): string {
  if (!timestamp || !Number.isFinite(timestamp) || timestamp <= 0) return '—';
  const tsMs = timestamp > 1e12 ? timestamp : timestamp * 1000;
  const diffSec = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
  if (diffSec < 60) return diffSec < 10 ? 'just now' : `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
}

function formatCompactGil(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 10_000) return `${Math.round(value / 1_000)}k`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return Math.round(value).toLocaleString();
}

interface InitialItemModalSnapshot {
  effectiveItem: FFXIVItem | null;
  isUnlockItem: boolean;
  initialTradability: boolean | null;
  needsMetadataLookup: boolean;
  initialRecipes: CraftingUtility[] | null;
  initialMarketData: any | null;
  needsInitialMarketFetch: boolean;
}

function computeInitialItemModalState(
  item: FFXIVItem | null,
  inventorySlot: InventorySlot | null | undefined,
  activeMarketTarget: string,
  isDarkMode: boolean
): InitialItemModalSnapshot {
  if (!item) {
    return {
      effectiveItem: null,
      isUnlockItem: false,
      initialTradability: null,
      needsMetadataLookup: false,
      initialRecipes: [],
      initialMarketData: null,
      needsInitialMarketFetch: false,
    };
  }

  const isOwnedSlot = Boolean(
    inventorySlot && (inventorySlot.quantity > 0 || inventorySlot.location === 'equipped')
  );
  const isUnlockItem =
    !isOwnedSlot &&
    Boolean(
      getQuestUnlockInfo(item.name, {
        uiCategory: item.uiCategory,
        description: item.description,
        id: item.id,
      })
    );
  if (isUnlockItem) {
    return {
      effectiveItem: item,
      isUnlockItem: true,
      initialTradability: false,
      needsMetadataLookup: false,
      initialRecipes: [],
      initialMarketData: null,
      needsInitialMarketFetch: false,
    };
  }

  const effectiveItem = enrichItemSynchronously(item, Boolean(inventorySlot?.isHQ));

  const initialCls = classifyFFXIVItem(
    effectiveItem.name,
    effectiveItem.uiCategory || effectiveItem.category,
    effectiveItem.itemLevel,
    effectiveItem.equipLevel,
    effectiveItem.utility?.marketBoard?.isTradable,
    inventorySlot?.isHQ || false,
    isDarkMode,
    effectiveItem.utility?.patchVersion,
    effectiveItem.description,
    effectiveItem.equipSlotCategory
  );
  const baseMarketId = normalizeUniversalisItemId(effectiveItem.id);
  const cachedMb =
    baseMarketId > 0
      ? getCachedUniversalisPrice(baseMarketId, activeMarketTarget) ||
        getCachedUniversalisPrice(baseMarketId, UNIVERSALIS_NA_REGION)
      : null;
  const initialMarketData =
    baseMarketId > 0
      ? getCachedUniversalisMarketDetail(baseMarketId, activeMarketTarget)
      : null;
  const cachedDbTradable = getCachedItemTradability(effectiveItem.id, effectiveItem.name);

  let initialTradability: boolean | null = null;
  if (
    initialCls.isUntradable ||
    effectiveItem.utility?.isUntradable === true ||
    effectiveItem.utility?.marketBoard?.isTradable === false ||
    cachedMb?.isTradable === false ||
    cachedDbTradable === false ||
    initialMarketData?.unavailableReason === 'not_on_market' ||
    initialMarketData?.isTradable === false
  ) {
    initialTradability = false;
  } else if (
    effectiveItem.utility?.marketBoard?.isLiveUniversalis === true ||
    cachedMb?.isTradable === true ||
    cachedDbTradable === true ||
    Boolean(initialMarketData && !initialMarketData.error)
  ) {
    initialTradability = true;
  }

  const needsNameLookup = Boolean(
    effectiveItem.id && effectiveItem.id > 0 && (!effectiveItem.name || effectiveItem.name.startsWith('Item #'))
  );
  const needsIconOrIdLookup = Boolean(
    (!effectiveItem.id ||
      effectiveItem.id <= 0 ||
      !effectiveItem.icon ||
      isGenericPlaceholderIcon(effectiveItem.icon)) &&
      effectiveItem.name &&
      !effectiveItem.name.startsWith('Item #')
  );
  const needsTradabilityLookup = Boolean(
    effectiveItem.id && effectiveItem.id > 0 && cachedDbTradable === null && initialTradability === null
  );
  const hasVerifiedGearStats = Boolean(
    effectiveItem.actualStats?.source ||
      (Array.isArray(effectiveItem.actualStats?.primaryStats) &&
        effectiveItem.actualStats.primaryStats.length > 0) ||
      (Array.isArray(effectiveItem.actualStats?.secondaryStats) &&
        effectiveItem.actualStats.secondaryStats.length > 0)
  );
  const needsStatsFetch = Boolean(
    effectiveItem.id > 0 &&
      !hasVerifiedGearStats &&
      !getCachedItemMetadata(effectiveItem.id)?.actualStats &&
      (initialCls.authenticCategory === 'Gear & Glamour' ||
        isSoulCrystalItem(effectiveItem, inventorySlot?.armorySlot))
  );

  const initialRecipes =
    effectiveItem.id > 0 ? getCachedItemRecipes(effectiveItem.id) : [];
  const needsInitialMarketFetch = Boolean(
    effectiveItem.id > 0 && initialTradability !== false && !initialMarketData
  );

  return {
    effectiveItem,
    isUnlockItem: false,
    initialTradability,
    needsMetadataLookup:
      needsNameLookup || needsIconOrIdLookup || needsTradabilityLookup || needsStatsFetch,
    initialRecipes,
    initialMarketData,
    needsInitialMarketFetch,
  };
}

function mergeResolvedItemMeta(
  baseItem: FFXIVItem,
  meta: { isUntradable: boolean; vendorSellPrice?: number; resolvedItem?: Partial<FFXIVItem> }
): FFXIVItem {
  const partial = meta.resolvedItem || {};
  const resolvedVendor = Number(meta.vendorSellPrice ?? 0) || 0;
  const prevVendor = getNpcSellPrice(baseItem);
  const bestVendor = Math.max(prevVendor, resolvedVendor);
  const nextUntradable = Boolean(meta.isUntradable || baseItem.utility?.isUntradable);

  return {
    ...baseItem,
    ...(partial.name && !partial.name.startsWith('Item #') ? { name: partial.name } : {}),
    ...(partial.icon &&
    !isGenericPlaceholderIcon(partial.icon) &&
    isGenericPlaceholderIcon(baseItem.icon)
      ? { icon: partial.icon }
      : {}),
    ...(typeof partial.itemLevel === 'number' &&
    partial.itemLevel > 0 &&
    (!baseItem.itemLevel || baseItem.itemLevel <= 1)
      ? { itemLevel: partial.itemLevel }
      : {}),
    ...(typeof partial.equipLevel === 'number' &&
    partial.equipLevel > 0 &&
    !baseItem.equipLevel
      ? { equipLevel: partial.equipLevel }
      : {}),
    ...(partial.uiCategory && !baseItem.uiCategory ? { uiCategory: partial.uiCategory } : {}),
    ...(partial.classJobCategory && !baseItem.classJobCategory
      ? { classJobCategory: partial.classJobCategory }
      : {}),
    ...(partial.actualStats
      ? {
          actualStats: {
            ...(baseItem.actualStats || {}),
            ...partial.actualStats,
          },
        }
      : {}),
    ...(partial.description &&
    (!baseItem.description ||
      baseItem.description.startsWith('Tracked in-game item') ||
      baseItem.description.includes('Obtained as a quest reward or unlock'))
      ? { description: partial.description }
      : {}),
    utility: {
      ...baseItem.utility,
      ...(partial.utility || {}),
      ...((baseItem.utility?.vendors?.length || partial.utility?.vendors?.length)
        ? {
            vendors: mergeAndSortVendors(
              partial.utility?.vendors,
              baseItem.utility?.vendors
            ),
          }
        : {}),
      isUntradable: nextUntradable,
      marketBoard: {
        ...baseItem.utility?.marketBoard,
        ...(partial.utility?.marketBoard || {}),
        isTradable: !nextUntradable,
        marketEstimateGil: nextUntradable
          ? 0
          : baseItem.utility?.marketBoard?.marketEstimateGil || 0,
        vendorSellPrice:
          bestVendor > 0
            ? bestVendor
            : baseItem.utility?.marketBoard?.vendorSellPrice || 0,
      },
    },
  };
}

export const ItemUtilityModal: React.FC<ItemUtilityModalProps> = ({
  isOpen,
  onClose,
  item: externalItem,
  inventorySlot: externalInventorySlot,
  inventory = [],
  onUpdateInventorySlot,
  currentWorld,
  currentDataCenter,
  marketScope = 'home',
  activeSectionTab,
  useItemAccentGlow = false,
  onInspectFieldAction,
  isTopMost = true,
  modalZIndexClass = 'z-[80]',
  isDarkMode,
}) => {
  const homeWorld = (currentWorld || '').trim() || 'Excalibur';
  const homeDataCenter =
    inferDataCenterForWorld(homeWorld) || (currentDataCenter || '').trim() || 'Primal';
  const defaultScope: InspectorMarketScope = marketScope === 'all_na' ? 'all_na' : 'home';
  const initialMarketTarget = defaultScope === 'home' ? homeWorld : UNIVERSALIS_NA_REGION;

  const externalIdentityKey = externalItem
    ? `${externalInventorySlot?.id || ''}:${externalItem.id || ''}:${externalItem.name}`
    : '';
  const [prevExternalIdentity, setPrevExternalIdentity] = useState<string>(externalIdentityKey);
  const [inspectStack, setInspectStack] = useState<
    Array<{
      item: FFXIVItem;
      inventorySlot?: InventorySlot | null;
      sourceKind?: 'coffer' | 'progression' | 'recipe';
      returnTab?: 'utility' | 'quests' | 'crafting' | 'vendors' | 'tradeins' | 'market';
    }>
  >([]);
  const pendingRestoreTabRef = useRef<'utility' | 'quests' | 'crafting' | 'vendors' | 'tradeins' | 'market' | null>(null);
  const [hoveredLinkedItem, setHoveredLinkedItem] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  if (externalIdentityKey !== prevExternalIdentity) {
    setPrevExternalIdentity(externalIdentityKey);
    pendingRestoreTabRef.current = null;
    setInspectStack([]);
    setHoveredLinkedItem(null);
  }

  const activeTarget =
    inspectStack.length > 0
      ? inspectStack[inspectStack.length - 1]
      : { item: externalItem, inventorySlot: externalInventorySlot, sourceKind: undefined };
  const item = activeTarget.item;
  const inventorySlot = activeTarget.inventorySlot;
  const parentInspectItem =
    inspectStack.length > 1
      ? inspectStack[inspectStack.length - 2].item
      : inspectStack.length === 1
      ? externalItem
      : null;

  const itemIdentityKey = item
    ? `${inventorySlot?.id || ''}:${item.id || ''}:${item.name}`
    : '';

  const [activeTab, setActiveTab] = useState<'utility' | 'quests' | 'crafting' | 'vendors' | 'tradeins' | 'market'>('utility');
  const [modalMarketScope, setModalMarketScope] = useState<InspectorMarketScope>(defaultScope);
  const [marketFeedTab, setMarketFeedTab] = useState<'listings' | 'history'>('listings');
  const [hoveredSaleIdx, setHoveredSaleIdx] = useState<number | null>(null);
  const [cofferOverride, setCofferOverride] = useState<{
    key: string;
    data: CofferContentsResult | null;
    loading: boolean;
  } | null>(null);
  const [upgradePathOverride, setUpgradePathOverride] = useState<{
    key: string;
    data: GearUpgradePathResult | null;
    loading: boolean;
  } | null>(null);
  const [relicLinkedOverride, setRelicLinkedOverride] = useState<{
    key: string;
    items: Record<string, CofferRewardItem>;
    loading: boolean;
  } | null>(null);

  const [isCheckingMetadata, setIsCheckingMetadata] = useState<boolean>(false);

  // Synchronous state reset when `item` identity changes on an already-mounted modal instance
  const [prevItemIdentity, setPrevItemIdentity] = useState<string>(itemIdentityKey);
  if (itemIdentityKey !== prevItemIdentity) {
    setPrevItemIdentity(itemIdentityKey);
    const nextTab = pendingRestoreTabRef.current || 'utility';
    pendingRestoreTabRef.current = null;
    setActiveTab(nextTab);
    setModalMarketScope(defaultScope);
    setMarketFeedTab('listings');
    setHoveredSaleIdx(null);
    setHoveredLinkedItem(null);
    setIsCheckingMetadata(false);
  }

  // Synchronously compute base item state & all cached local DB cross-references on frame 1
  const baseSnapshot = useMemo(
    () => computeInitialItemModalState(item, inventorySlot, initialMarketTarget, isDarkMode),
    [item, inventorySlot, initialMarketTarget, isDarkMode]
  );

  // Async resolution overrides keyed by identity/scope so previous items never flash
  const [metaOverride, setMetaOverride] = useState<{
    key: string;
    item: FFXIVItem;
    tradability: boolean | null;
    loading: boolean;
  } | null>(null);

  const [recipesOverride, setRecipesOverride] = useState<{
    key: string;
    recipes: CraftingUtility[] | null;
  } | null>(null);

  const [vendorsOverride, setVendorsOverride] = useState<{
    key: string;
    vendors: VendorPurchaseUtility[];
  } | null>(null);
  const [vendorSearchQuery, setVendorSearchQuery] = useState('');
  const [copiedCoordKey, setCopiedCoordKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const handleCopyCoordinates = async (coordsText: string, copyKey: string) => {
    const text = (coordsText || '').trim();
    if (!text) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // Ignore copy failure in restricted sandboxes
      }
    }
    setCopiedCoordKey(copyKey);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedCoordKey((prev) => (prev === copyKey ? null : prev));
      copyTimerRef.current = null;
    }, 1800);
  };

  const renderCopyableCoordButton = (coordsText: string, copyKey: string) => {
    const isCopied = copiedCoordKey === copyKey;
    return (
      <button
        key={copyKey}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          handleCopyCoordinates(coordsText, copyKey);
        }}
        title={`Click to copy ${coordsText}`}
        aria-label={`Copy coordinates ${coordsText}`}
        className={`group/coord inline-flex items-center gap-1 text-xs font-mono rounded px-1 py-0.5 -mx-1 transition-colors cursor-pointer ${
          isCopied
            ? isDarkMode
              ? 'bg-emerald-500/15 text-emerald-300'
              : 'bg-emerald-100 text-emerald-700'
            : isDarkMode
            ? 'text-slate-300 hover:bg-white/10 hover:text-cyan-300'
            : 'text-slate-600 hover:bg-slate-200/75 hover:text-sky-700'
        }`}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        <span>{coordsText}</span>
        {isCopied ? (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-sans font-semibold">
            <Check className="w-3 h-3 shrink-0" />
            Copied
          </span>
        ) : (
          <Copy className="w-3 h-3 opacity-0 group-hover/coord:opacity-80 focus-visible:opacity-80 transition-opacity shrink-0" />
        )}
      </button>
    );
  };

  const activeMarketTarget =
    modalMarketScope === 'home'
      ? homeWorld
      : modalMarketScope === 'dc'
      ? homeDataCenter
      : UNIVERSALIS_NA_REGION;
  const activeScopeDisplayLabel =
    modalMarketScope === 'home'
      ? homeWorld
      : modalMarketScope === 'dc'
      ? homeDataCenter
      : 'All NA';

  const marketScopeKey = `${itemIdentityKey}|${activeMarketTarget}`;
  const [marketOverride, setMarketOverride] = useState<{
    key: string;
    data: any;
    loading: boolean;
    tradability: boolean | null;
    livePricePatch?: {
      isTradable: boolean;
      liveUnitPrice: number;
      lowestListingWorld?: string;
      resolvedVendor: number;
    };
  } | null>(null);

  // Up-to-120ms initial settle gate so live Universalis / metadata fetches pop in populated without layout pop-in
  const needsInitialSettleWait = useMemo(() => {
    if (!isOpen || !baseSnapshot.effectiveItem) return false;
    if (baseSnapshot.isUnlockItem) return false;
    if (baseSnapshot.needsMetadataLookup) return true;
    if (baseSnapshot.effectiveItem.id > 0 && baseSnapshot.initialRecipes === null) return true;
    if (baseSnapshot.needsInitialMarketFetch) return true;
    return false;
  }, [isOpen, baseSnapshot]);

  const [settledIdentityKey, setSettledIdentityKey] = useState<string>(() =>
    needsInitialSettleWait ? '' : itemIdentityKey
  );

  // Clear drill-down history, hover tooltip, copy timer, and checking indicator when modal closes
  useEffect(() => {
    if (!isOpen) {
      setInspectStack([]);
      setHoveredLinkedItem(null);
      setIsCheckingMetadata(false);
      setCopiedCoordKey(null);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    }
  }, [isOpen]);

  // Reset quick vendor filter when inspecting a different item or closing modal
  useEffect(() => {
    setVendorSearchQuery('');
  }, [itemIdentityKey, isOpen]);

  // Escape pops back to parent item if drilled down, otherwise closes modal
  useEffect(() => {
    if (!isOpen || !isTopMost) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHoveredLinkedItem(null);
        if (inspectStack.length > 0) {
          pendingRestoreTabRef.current = inspectStack[inspectStack.length - 1]?.returnTab || null;
          setInspectStack((prev) => prev.slice(0, -1));
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isTopMost, onClose, inspectStack.length]);

  const currentItem = useMemo<FFXIVItem | null>(() => {
    let resolved =
      metaOverride && metaOverride.key === itemIdentityKey
        ? metaOverride.item
        : baseSnapshot.effectiveItem;
    if (!resolved) return null;

    if (
      marketOverride &&
      marketOverride.key === marketScopeKey &&
      marketOverride.livePricePatch
    ) {
      const patch = marketOverride.livePricePatch;
      const prevVendor = getNpcSellPrice(resolved);
      const bestVendor = Math.max(prevVendor, patch.resolvedVendor);
      resolved = {
        ...resolved,
        utility: {
          ...resolved.utility,
          isUntradable: !patch.isTradable,
          marketBoard: {
            ...resolved.utility?.marketBoard,
            isTradable: patch.isTradable,
            marketEstimateGil: patch.isTradable ? patch.liveUnitPrice : 0,
            marketWorldName: patch.isTradable ? patch.lowestListingWorld : undefined,
            vendorSellPrice:
              bestVendor > 0
                ? bestVendor
                : resolved.utility?.marketBoard?.vendorSellPrice || 0,
            isLiveUniversalis: patch.isTradable && patch.liveUnitPrice > 0,
          },
        },
      };
    }

    return resolved;
  }, [metaOverride, itemIdentityKey, baseSnapshot.effectiveItem, marketOverride, marketScopeKey]);

  const resolvedTradability = useMemo<boolean | null>(() => {
    if (marketOverride && marketOverride.key === marketScopeKey && marketOverride.tradability !== null) {
      return marketOverride.tradability;
    }
    if (metaOverride && metaOverride.key === itemIdentityKey && metaOverride.tradability !== null) {
      return metaOverride.tradability;
    }
    return baseSnapshot.initialTradability;
  }, [marketOverride, marketScopeKey, metaOverride, itemIdentityKey, baseSnapshot.initialTradability]);

  const isMetadataLoading =
    metaOverride && metaOverride.key === itemIdentityKey
      ? metaOverride.loading
      : baseSnapshot.needsMetadataLookup;

  const liveRecipes = useMemo<CraftingUtility[] | null>(() => {
    if (recipesOverride && recipesOverride.key === itemIdentityKey) {
      return recipesOverride.recipes;
    }
    return baseSnapshot.initialRecipes;
  }, [recipesOverride, itemIdentityKey, baseSnapshot.initialRecipes]);

  const cachedDetailForActiveScope = useMemo(() => {
    const baseMarketId = currentItem ? normalizeUniversalisItemId(currentItem.id) : 0;
    return baseMarketId > 0
      ? getCachedUniversalisMarketDetail(baseMarketId, activeMarketTarget)
      : null;
  }, [currentItem, activeMarketTarget]);

  const marketData = useMemo(() => {
    if (marketOverride && marketOverride.key === marketScopeKey) {
      return marketOverride.data;
    }
    if (activeMarketTarget === initialMarketTarget && baseSnapshot.initialMarketData) {
      return baseSnapshot.initialMarketData;
    }
    return cachedDetailForActiveScope;
  }, [
    marketOverride,
    marketScopeKey,
    activeMarketTarget,
    initialMarketTarget,
    baseSnapshot.initialMarketData,
    cachedDetailForActiveScope,
  ]);

  const isMarketLoading = Boolean(
    marketOverride && marketOverride.key === marketScopeKey
      ? marketOverride.loading
      : currentItem &&
          currentItem.id > 0 &&
          resolvedTradability !== false &&
          !baseSnapshot.isUnlockItem &&
          !marketData
  );

  const quantity = inventorySlot?.quantity || 1;
  const isHQ = Boolean(
    inventorySlot?.isHQ ||
      (currentItem &&
        (currentItem.id > 1000000 || /\s*\(hq\)\s*$/i.test(currentItem.name || '')))
  );
  const location: StorageLocation = inventorySlot?.location || 'inventory_1';

  const resolveContextRef = useRef({
    baseSnapshot,
    inventorySlot,
    onUpdateInventorySlot,
    needsInitialSettleWait,
    isDarkMode,
  });
  resolveContextRef.current = {
    baseSnapshot,
    inventorySlot,
    onUpdateInventorySlot,
    needsInitialSettleWait,
    isDarkMode,
  };

  // Resolve missing item metadata/name/icon/stats/vendor price + recipes + initial market data with <=120ms settle gate
  useEffect(() => {
    const ctx = resolveContextRef.current;
    const snap = ctx.baseSnapshot;
    const baseItem = snap.effectiveItem;
    if (!isOpen || !baseItem || !itemIdentityKey) {
      setIsCheckingMetadata(false);
      return;
    }

    if (snap.isUnlockItem) {
      setSettledIdentityKey(itemIdentityKey);
      setIsCheckingMetadata(false);
      return;
    }

    let isMounted = true;
    const abortController = new AbortController();
    const { signal } = abortController;
    const reqKey = itemIdentityKey;

    const settleTimer = ctx.needsInitialSettleWait
      ? window.setTimeout(() => {
          if (isMounted && !signal.aborted) {
            setSettledIdentityKey(reqKey);
          }
        }, 120)
      : null;

    if (!ctx.needsInitialSettleWait) {
      setSettledIdentityKey(reqKey);
    }

    const raceWithMetadataTimeout = <T,>(promise: Promise<T>, fallback: T): Promise<T> =>
      new Promise<T>((resolve) => {
        if (signal.aborted) {
          resolve(fallback);
          return;
        }
        let settled = false;
        const finish = (val: T) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          signal.removeEventListener('abort', onAbort);
          resolve(val);
        };
        const onAbort = () => finish(fallback);
        const timer = window.setTimeout(() => finish(fallback), METADATA_FETCH_TIMEOUT_MS);
        signal.addEventListener('abort', onAbort, { once: true });
        promise.then(finish).catch(() => finish(fallback));
      });

    const initialCls = classifyFFXIVItem(
      baseItem.name,
      baseItem.uiCategory || baseItem.category,
      baseItem.itemLevel,
      baseItem.equipLevel,
      baseItem.utility?.marketBoard?.isTradable,
      Boolean(ctx.inventorySlot?.isHQ),
      ctx.isDarkMode,
      baseItem.utility?.patchVersion,
      baseItem.description,
      baseItem.equipSlotCategory
    );
    const isInitialUnsellable = isVendorUnsellableItem(
      baseItem.name,
      initialCls.authenticCategory,
      initialCls.sourceCategory,
      initialCls.sourceBadge,
      initialCls.isUntradable || snap.initialTradability === false,
      baseItem.description
    );
    const needsVendorLookup = Boolean(
      baseItem.id > 0 &&
        getNpcSellPrice(baseItem) === 0 &&
        !isInitialUnsellable &&
        !hasCachedNpcSellPriceEntry(baseItem.id)
    );
    const needsInitialRecipes = Boolean(baseItem.id > 0 && snap.initialRecipes === null);
    const shouldCheckMetadata = Boolean(
      snap.needsMetadataLookup || needsVendorLookup || needsInitialRecipes
    );

    if (shouldCheckMetadata) {
      setIsCheckingMetadata(true);
    } else {
      setIsCheckingMetadata(false);
    }

    const resolveAllInitial = async () => {
      let workingItem = baseItem;
      let workingTradability = snap.initialTradability;
      let recipesSettled = snap.initialRecipes !== null;

      // Step A: Resolve metadata/ID/name/icon/stats/vendor price if needed
      const resolveMetaTask = async () => {
        if (!snap.needsMetadataLookup && !needsVendorLookup) {
          return;
        }
        try {
          if (workingItem.id && workingItem.id > 0 && (!workingItem.name || workingItem.name.startsWith('Item #'))) {
            const res = await apiFetchWithTimeout(
              `/api/item/${workingItem.id}`,
              { signal },
              METADATA_FETCH_TIMEOUT_MS
            );
            if (!res.ok) throw new Error(`Item resolve failed: ${res.status}`);
            const resolved = await res.json();
            if (!isMounted || signal.aborted) return;
            if (resolved && resolved.name && !resolved.name.startsWith('Item #')) {
              const hasUntradableFlag = typeof resolved.isUntradable === 'boolean';
              const resolvedUntradable = Boolean(resolved.isUntradable);
              if (hasUntradableFlag) {
                cacheItemTradability(workingItem.id, !resolvedUntradable);
                workingTradability = !resolvedUntradable;
              }
              workingItem = {
                ...workingItem,
                ...resolved,
                utility: {
                  ...workingItem.utility,
                  ...(resolved.utility || {}),
                  ...(hasUntradableFlag ? { isUntradable: resolvedUntradable } : {}),
                  marketBoard: {
                    ...workingItem.utility?.marketBoard,
                    ...(resolved.utility?.marketBoard || {}),
                    ...(hasUntradableFlag ? { isTradable: !resolvedUntradable } : {}),
                  },
                },
              };
              if (!hasUntradableFlag) {
                const meta = await raceWithMetadataTimeout(
                  fetchItemTradabilityAndMetadata(workingItem.id, workingItem.name),
                  null
                );
                if (meta && isMounted && !signal.aborted) {
                  workingTradability = !meta.isUntradable;
                  workingItem = mergeResolvedItemMeta(workingItem, meta);
                }
              } else if (
                getNpcSellPrice(workingItem) === 0 &&
                !isInitialUnsellable &&
                !hasCachedNpcSellPriceEntry(workingItem.id)
              ) {
                const priceLow = await raceWithMetadataTimeout(
                  fetchItemNpcSellPrice(workingItem.id, workingItem.name),
                  0
                );
                if (priceLow > 0 && isMounted && !signal.aborted) {
                  workingItem = mergeResolvedItemMeta(workingItem, {
                    isUntradable: resolvedUntradable,
                    vendorSellPrice: priceLow,
                  });
                }
              }
              const latestCtx = resolveContextRef.current;
              if (latestCtx.inventorySlot && latestCtx.onUpdateInventorySlot && isMounted && !signal.aborted) {
                latestCtx.onUpdateInventorySlot({
                  ...latestCtx.inventorySlot,
                  item: workingItem,
                  lastUpdated: new Date().toISOString(),
                });
              }
            }
          } else if (
            (!workingItem.id || workingItem.id <= 0 || !workingItem.icon || isGenericPlaceholderIcon(workingItem.icon)) &&
            workingItem.name &&
            !workingItem.name.startsWith('Item #')
          ) {
            const resolved =
              workingItem.id && workingItem.id > 0
                ? (await raceWithMetadataTimeout(
                    resolveItemIconByIdDirect(workingItem.id, workingItem.name),
                    null
                  )) ||
                  (await raceWithMetadataTimeout(
                    resolveItemIconAndIdByName(workingItem.name),
                    null
                  ))
                : await raceWithMetadataTimeout(
                    resolveItemIconAndIdByName(workingItem.name),
                    null
                  );
            if (!isMounted || signal.aborted) return;
            if (resolved && (resolved.itemId > 0 || resolved.iconUrl)) {
              workingItem = {
                ...workingItem,
                id: workingItem.id > 0 ? workingItem.id : resolved.itemId,
                icon:
                  workingItem.icon && !isGenericPlaceholderIcon(workingItem.icon)
                    ? workingItem.icon
                    : resolved.iconUrl,
              };
            }
            if (workingItem.id > 0) {
              const meta = await raceWithMetadataTimeout(
                fetchItemTradabilityAndMetadata(workingItem.id, workingItem.name),
                null
              );
              if (meta && isMounted && !signal.aborted) {
                workingTradability = !meta.isUntradable;
                workingItem = mergeResolvedItemMeta(workingItem, meta);
              }
            }
          } else if (workingItem.id && workingItem.id > 0) {
            if (snap.needsMetadataLookup) {
              const meta = await raceWithMetadataTimeout(
                fetchItemTradabilityAndMetadata(workingItem.id, workingItem.name),
                null
              );
              if (meta && isMounted && !signal.aborted) {
                workingTradability = !meta.isUntradable;
                workingItem = mergeResolvedItemMeta(workingItem, meta);
                const latestCtx = resolveContextRef.current;
                if (latestCtx.inventorySlot && latestCtx.onUpdateInventorySlot) {
                  latestCtx.onUpdateInventorySlot({
                    ...latestCtx.inventorySlot,
                    item: workingItem,
                    lastUpdated: new Date().toISOString(),
                  });
                }
              }
            } else if (needsVendorLookup) {
              const priceLow = await raceWithMetadataTimeout(
                fetchItemNpcSellPrice(workingItem.id, workingItem.name),
                0
              );
              if (priceLow > 0 && isMounted && !signal.aborted) {
                workingItem = mergeResolvedItemMeta(workingItem, {
                  isUntradable: workingTradability === false,
                  vendorSellPrice: priceLow,
                });
              }
            }
          }
        } catch (err) {
          console.warn('[Item Modal] Metadata resolution warning:', err);
        } finally {
          if (isMounted && !signal.aborted) {
            setMetaOverride({
              key: reqKey,
              item: workingItem,
              tradability: workingTradability === null ? false : workingTradability,
              loading: false,
            });
          }
        }
      };

      // Step B: Resolve real XIVAPI recipes (cached/deduplicated, guaranteed to settle)
      const resolveRecipesTask = async (targetId: number) => {
        if (recipesSettled) return;
        let recipes: CraftingUtility[] = [];
        try {
          if (targetId > 0) {
            const cached = getCachedItemRecipes(targetId);
            if (cached !== null) {
              recipes = cached;
            } else {
              recipes = await raceWithMetadataTimeout(fetchItemRecipesCached(targetId), []);
            }
          }
        } catch {
          recipes = [];
        } finally {
          recipesSettled = true;
          if (isMounted && !signal.aborted) {
            setRecipesOverride({ key: reqKey, recipes });
          }
        }
      };

      // Step B2: Resolve complete Gil vendor list (GarlandTools + XIVAPI PlaceNames)
      let vendorsSettled = false;
      const resolveVendorsTask = async (targetId: number) => {
        if (vendorsSettled || !targetId || targetId <= 0) return;
        try {
          const cached = getCachedItemVendors(targetId);
          if (cached !== null) {
            if (isMounted && !signal.aborted) {
              setVendorsOverride({ key: reqKey, vendors: cached });
            }
          } else {
            const fetched = await raceWithMetadataTimeout(fetchItemVendorsCached(targetId), []);
            if (isMounted && !signal.aborted) {
              setVendorsOverride({ key: reqKey, vendors: fetched });
            }
          }
        } catch {
          // Ignore vendor fetch errors; keep crossRef defaults if present
        } finally {
          vendorsSettled = true;
        }
      };

      try {
        if (baseItem.id > 0) {
          await Promise.allSettled([
            resolveMetaTask(),
            needsInitialRecipes ? resolveRecipesTask(baseItem.id) : Promise.resolve(),
            resolveVendorsTask(baseItem.id),
          ]);
        } else {
          await resolveMetaTask();
          if (isMounted && !signal.aborted) {
            await Promise.allSettled([
              !recipesSettled ? resolveRecipesTask(workingItem.id || 0) : Promise.resolve(),
              workingItem.id > 0 ? resolveVendorsTask(workingItem.id) : Promise.resolve(),
            ]);
          }
        }
      } catch (err) {
        console.warn('[Item Modal] Initial metadata/recipes resolution failed:', err);
      } finally {
        if (isMounted && !signal.aborted) {
          setIsCheckingMetadata(false);
        }
      }

      if (!isMounted || signal.aborted) return;

      // Step C: Initial Market Board fetch for initialMarketTarget
      const initialScopeKey = `${reqKey}|${initialMarketTarget}`;
      const cls = classifyFFXIVItem(
        workingItem.name,
        workingItem.uiCategory || workingItem.category,
        workingItem.itemLevel,
        workingItem.equipLevel,
        workingItem.utility?.marketBoard?.isTradable,
        Boolean(resolveContextRef.current.inventorySlot?.isHQ),
        resolveContextRef.current.isDarkMode,
        workingItem.utility?.patchVersion,
        workingItem.description,
        workingItem.equipSlotCategory
      );
      const isBlockedFromMarket =
        cls.isUntradable ||
        workingItem.utility?.isUntradable === true ||
        workingItem.utility?.marketBoard?.isTradable === false ||
        workingTradability === false ||
        getCachedItemTradability(workingItem.id, workingItem.name) === false ||
        !workingItem.id ||
        workingItem.id <= 0;

      const marketTask = (async () => {
        const baseMarketId = normalizeUniversalisItemId(workingItem.id);
        if (isBlockedFromMarket || baseMarketId <= 0) return;
        if (getCachedUniversalisMarketDetail(baseMarketId, initialMarketTarget)) return;
        try {
          const data = await fetchUniversalisMarketDetail(baseMarketId, initialMarketTarget);
          if (!isMounted || signal.aborted || !data) return;
          const isHQItem = Boolean(
            resolveContextRef.current.inventorySlot?.isHQ ||
              workingItem.id > 1000000 ||
              /\s*\(hq\)\s*$/i.test(workingItem.name || '')
          );
          const listingsArr = Array.isArray(data.listings) ? data.listings : [];
          const historyArr = Array.isArray(data.recentHistory) ? data.recentHistory : [];
          const sortedHistory = [...historyArr].sort(
            (a: any, b: any) => Number(b?.timestamp || 0) - Number(a?.timestamp || 0)
          );
          const matchingListing =
            listingsArr.find(
              (l: any) => Number(l?.pricePerUnit) > 0 && (isHQItem ? Boolean(l?.hq) : !l?.hq)
            ) || listingsArr.find((l: any) => Number(l?.pricePerUnit) > 0);
          const liveUnitPrice = Math.round(
            Number(matchingListing?.pricePerUnit) ||
              Number(isHQItem ? data.minPriceHQ || data.minPrice : data.minPriceNQ || data.minPrice) ||
              Number(data.currentAveragePrice) ||
              0
          );
          const lowestListingWorld =
            resolveValidWorldName(matchingListing?.worldName) ||
            resolveValidWorldName(listingsArr[0]?.worldName) ||
            resolveValidWorldName(sortedHistory[0]?.worldName) ||
            resolveValidWorldName(data.worldName) ||
            resolveValidWorldName(initialMarketTarget) ||
            undefined;
          const isRealTradable = data.unavailableReason !== 'not_on_market' && data.isTradable !== false;
          cacheItemTradability(workingItem.id, isRealTradable);

          setMarketOverride({
            key: initialScopeKey,
            data,
            loading: false,
            tradability: isRealTradable,
            livePricePatch:
              liveUnitPrice > 0 || !isRealTradable || Boolean(lowestListingWorld)
                ? {
                    isTradable: isRealTradable,
                    liveUnitPrice,
                    lowestListingWorld,
                    resolvedVendor: getNpcSellPrice(workingItem),
                  }
                : undefined,
          });
        } catch (err: any) {
          if (isMounted && !signal.aborted) {
            setMarketOverride({
              key: initialScopeKey,
              data: { error: err?.message || 'Market Board data unavailable' },
              loading: false,
              tradability: null,
            });
          }
        }
      })();

      await Promise.allSettled([marketTask]);
      if (isMounted && !signal.aborted) {
        if (settleTimer !== null) window.clearTimeout(settleTimer);
        setSettledIdentityKey(reqKey);
      }
    };

    resolveAllInitial();

    return () => {
      isMounted = false;
      abortController.abort();
      setIsCheckingMetadata(false);
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
    };
  }, [isOpen, itemIdentityKey, initialMarketTarget]);

  // Fetch Market Board data when user switches scope inside the already-open modal (Home | DC | All NA)
  useEffect(() => {
    if (!isOpen || !currentItem || activeMarketTarget === initialMarketTarget) return;
    const baseMarketId = normalizeUniversalisItemId(currentItem.id);
    if (baseMarketId <= 0) return;
    const cached = getCachedUniversalisMarketDetail(baseMarketId, activeMarketTarget);
    if (cached) return;

    const cls = classifyFFXIVItem(
      currentItem.name,
      currentItem.uiCategory || currentItem.category,
      currentItem.itemLevel,
      currentItem.equipLevel,
      currentItem.utility?.marketBoard?.isTradable,
      Boolean(inventorySlot?.isHQ),
      isDarkMode,
      currentItem.utility?.patchVersion,
      currentItem.description,
      currentItem.equipSlotCategory
    );
    if (
      cls.isUntradable ||
      currentItem.utility?.isUntradable === true ||
      currentItem.utility?.marketBoard?.isTradable === false ||
      resolvedTradability === false ||
      getCachedItemTradability(currentItem.id, currentItem.name) === false
    ) {
      return;
    }

    let isMounted = true;
    const reqScopeKey = `${itemIdentityKey}|${activeMarketTarget}`;
    setMarketOverride({
      key: reqScopeKey,
      data: null,
      loading: true,
      tradability: null,
    });

    fetchUniversalisMarketDetail(baseMarketId, activeMarketTarget)
      .then((data) => {
        if (!isMounted || !data) return;
        const isHQItem = Boolean(
          inventorySlot?.isHQ ||
            currentItem.id > 1000000 ||
            /\s*\(hq\)\s*$/i.test(currentItem.name || '')
        );
        const listingsArr = Array.isArray(data.listings) ? data.listings : [];
        const historyArr = Array.isArray(data.recentHistory) ? data.recentHistory : [];
        const sortedHistory = [...historyArr].sort(
          (a: any, b: any) => Number(b?.timestamp || 0) - Number(a?.timestamp || 0)
        );
        const matchingListing =
          listingsArr.find(
            (l: any) => Number(l?.pricePerUnit) > 0 && (isHQItem ? Boolean(l?.hq) : !l?.hq)
          ) || listingsArr.find((l: any) => Number(l?.pricePerUnit) > 0);
        const liveUnitPrice = Math.round(
          Number(matchingListing?.pricePerUnit) ||
            Number(isHQItem ? data.minPriceHQ || data.minPrice : data.minPriceNQ || data.minPrice) ||
            Number(data.currentAveragePrice) ||
            0
        );
        const lowestListingWorld =
          resolveValidWorldName(matchingListing?.worldName) ||
          resolveValidWorldName(listingsArr[0]?.worldName) ||
          resolveValidWorldName(sortedHistory[0]?.worldName) ||
          resolveValidWorldName(data.worldName) ||
          resolveValidWorldName(activeMarketTarget) ||
          undefined;
        const isRealTradable = data.unavailableReason !== 'not_on_market' && data.isTradable !== false;
        setMarketOverride({
          key: reqScopeKey,
          data,
          loading: false,
          tradability: isRealTradable,
          livePricePatch:
            liveUnitPrice > 0 || !isRealTradable || Boolean(lowestListingWorld)
              ? {
                  isTradable: isRealTradable,
                  liveUnitPrice,
                  lowestListingWorld,
                  resolvedVendor: getNpcSellPrice(currentItem),
                }
              : undefined,
        });
      })
      .catch((err) => {
        if (isMounted) {
          setMarketOverride({
            key: reqScopeKey,
            data: { error: err?.message || 'Market Board data unavailable' },
            loading: false,
            tradability: null,
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [
    isOpen,
    activeMarketTarget,
    initialMarketTarget,
    itemIdentityKey,
    currentItem,
    baseSnapshot.isUnlockItem,
    inventorySlot?.isHQ,
    isDarkMode,
    resolvedTradability,
  ]);

  // Synchronous useMemo derivations for all local DB cross-referencing & display sections
  const classification = useMemo(() => {
    if (!currentItem) return null;
    return classifyFFXIVItem(
      currentItem.name,
      currentItem.uiCategory || currentItem.category,
      currentItem.itemLevel,
      currentItem.equipLevel,
      currentItem.utility?.marketBoard?.isTradable,
      isHQ,
      isDarkMode,
      currentItem.utility?.patchVersion,
      currentItem.description,
      currentItem.equipSlotCategory
    );
  }, [currentItem, isHQ, isDarkMode]);

  const retiredItemInfo = useMemo(() => {
    if (!currentItem || !classification) return null;
    return getRetiredItemInfo(currentItem.name, {
      category: classification.authenticCategory,
      uiCategory: currentItem.uiCategory,
      itemLevel: currentItem.itemLevel,
      equipSlotCategory: currentItem.equipSlotCategory,
      unobtainable: Boolean(currentItem.unobtainable || currentItem.utility?.unobtainable),
      retiredPatch: currentItem.retiredPatch || currentItem.utility?.retiredPatch,
      originalSource: classification.sourceOrigin || currentItem.utility?.sourceOrigin,
    });
  }, [currentItem, classification]);

  const isOwnedInInventory = Boolean(
    inventorySlot && (inventorySlot.quantity > 0 || inventorySlot.location === 'equipped')
  );

  const questUnlockInfo = useMemo(() => {
    if (!currentItem || isOwnedInInventory) return null;
    return getQuestUnlockInfo(currentItem.name, {
      uiCategory: currentItem.uiCategory,
      description: currentItem.description,
      id: currentItem.id,
    });
  }, [currentItem, isOwnedInInventory]);

  const safeDiscardResult = useMemo(
    () => (currentItem ? checkItemSafeToDiscard(currentItem.id) : { isSafe: false, reason: '' }),
    [currentItem]
  );

  const isNonUniqueOverride = useMemo(
    () => (currentItem ? isExplicitlyNonUniqueItem(currentItem.name, currentItem.id) : false),
    [currentItem]
  );

  const isUniqueItem = Boolean(
    currentItem &&
      classification &&
      !isNonUniqueOverride &&
      (classification.isUnique || currentItem.utility?.isUnique)
  );

  const effectiveStackSize = isUniqueItem
    ? 1
    : isNonUniqueOverride
    ? Math.max(999, currentItem?.stackSize || 999)
    : currentItem?.stackSize || 1;
  const effectiveQuantity = isOwnedInInventory
    ? isUniqueItem
      ? 1
      : Math.max(1, quantity || 1)
    : 1;

  const stockRows = useMemo(() => {
    if (!currentItem || questUnlockInfo) return [];
    const normName = (currentItem.name || '').trim().toLowerCase();
    const matchingSlots = inventory.filter(
      (s) =>
        s &&
        (s.quantity > 0 || s.location === 'equipped') &&
        ((currentItem.id > 0 && s.itemId === currentItem.id) ||
          (normName && s.item?.name?.trim().toLowerCase() === normName))
    );

    const formatRowLabel = (
      slotItem: {
        location: StorageLocation;
        retainerName?: string;
        retainerId?: string;
        containerLabel?: string;
        slotIndex?: number;
      },
      includeSlotNumber: boolean
    ): string => {
      const cleanRName = cleanRetainerDisplayName(slotItem.retainerName);
      let base: string;
      if (slotItem.location === 'retainer_equipped') {
        if (slotItem.containerLabel && slotItem.containerLabel.trim()) {
          base = slotItem.containerLabel.trim();
        } else if (cleanRName) {
          base = `${cleanRName} (Equipped)`;
        } else if (slotItem.retainerId && /^retainer_([1-9]|10)$/.test(slotItem.retainerId)) {
          base = `Retainer ${slotItem.retainerId.replace('retainer_', '')} (Equipped)`;
        } else {
          base = 'Retainer (Equipped)';
        }
      } else if (cleanRName) {
        base = `Retainer ${cleanRName}`;
      } else {
        base = STORAGE_LOCATIONS.find((l) => l.id === slotItem.location)?.label || 'Inventory';
      }

      if (
        includeSlotNumber &&
        typeof slotItem.slotIndex === 'number' &&
        slotItem.location !== 'equipped' &&
        slotItem.location !== 'glamour_dresser' &&
        slotItem.location !== 'armoire' &&
        slotItem.location !== 'retainer_equipped'
      ) {
        return `${base} (#${slotItem.slotIndex + 1})`;
      }
      return base;
    };

    if (matchingSlots.length > 0) {
      const containerCounts = new Map<string, number>();
      for (const s of matchingSlots) {
        const cleanR = cleanRetainerDisplayName(s.retainerName);
        const cKey =
          s.location === 'retainer_equipped'
            ? `retainer_equipped_${cleanR || s.retainerId || 'unknown'}`
            : cleanR
            ? `retainer_${cleanR}`
            : s.location;
        containerCounts.set(cKey, (containerCounts.get(cKey) || 0) + 1);
      }

      const mapped = matchingSlots.map((s, idx) => {
        const cleanR = cleanRetainerDisplayName(s.retainerName);
        const cKey =
          s.location === 'retainer_equipped'
            ? `retainer_equipped_${cleanR || s.retainerId || 'unknown'}`
            : cleanR
            ? `retainer_${cleanR}`
            : s.location;
        const isCurrentSlot = Boolean(
          inventorySlot &&
            (s.id === inventorySlot.id ||
              (s.location === inventorySlot.location &&
                (s.slotIndex ?? -1) === (inventorySlot.slotIndex ?? -1) &&
                (cleanR || '') === (cleanRetainerDisplayName(inventorySlot.retainerName) || '')))
        );
        const isStandardBag = s.location.startsWith('inventory_');
        const hasMultipleInSameContainer = (containerCounts.get(cKey) || 0) > 1;
        const includeSlotNum = isStandardBag || hasMultipleInSameContainer;
        return {
          key: s.id || `${cKey}-${s.slotIndex ?? idx}-${idx}`,
          label: formatRowLabel(s, includeSlotNum),
          qty: isUniqueItem ? 1 : Math.max(1, s.quantity || 1),
          isCurrent: isCurrentSlot,
        };
      });

      mapped.sort((a, b) => (a.isCurrent === b.isCurrent ? 0 : a.isCurrent ? -1 : 1));
      return mapped;
    }

    if (isOwnedInInventory && inventorySlot) {
      const isStandardBag = inventorySlot.location.startsWith('inventory_');
      return [
        {
          key: inventorySlot.id || `${inventorySlot.location}-current`,
          label: formatRowLabel(inventorySlot, isStandardBag),
          qty: effectiveQuantity,
          isCurrent: true,
        },
      ];
    }

    return [];
  }, [currentItem, questUnlockInfo, inventory, inventorySlot, isOwnedInInventory, isUniqueItem, effectiveQuantity]);

  const totalStockCount = useMemo(
    () => stockRows.reduce((sum, entry) => sum + (Number(entry.qty) || 0), 0),
    [stockRows]
  );

  const cachedScopeMb = useMemo(() => {
    const baseId = currentItem && currentItem.id > 0 ? normalizeUniversalisItemId(currentItem.id) : 0;
    return baseId > 0
      ? getCachedUniversalisPrice(baseId, activeMarketTarget) ||
          getCachedUniversalisPrice(baseId, UNIVERSALIS_NA_REGION)
      : null;
  }, [currentItem, activeMarketTarget]);

  const cachedItemTradable = useMemo(
    () => (currentItem ? getCachedItemTradability(currentItem.id, currentItem.name) : null),
    [currentItem]
  );

  const isExplicitlyUntradable = Boolean(
    questUnlockInfo ||
      classification?.isUntradable ||
      currentItem?.utility?.isUntradable === true ||
      currentItem?.utility?.marketBoard?.isTradable === false ||
      marketData?.unavailableReason === 'not_on_market' ||
      marketData?.isTradable === false ||
      cachedScopeMb?.isTradable === false ||
      cachedItemTradable === false ||
      resolvedTradability === false
  );

  const isMarketTradable = Boolean(
    currentItem &&
      !isExplicitlyUntradable &&
      (resolvedTradability === true ||
        cachedItemTradable === true ||
        cachedScopeMb?.isTradable === true ||
        Boolean(currentItem.utility?.marketBoard?.isLiveUniversalis) ||
        Boolean(
          marketData &&
            !marketData.error &&
            marketData.unavailableReason !== 'not_on_market' &&
            marketData.isTradable !== false
        ))
  );

  const isTradabilityPending =
    !questUnlockInfo &&
    !isExplicitlyUntradable &&
    !isMarketTradable &&
    (isMetadataLoading || isMarketLoading);

  const isSoulCrystal = Boolean(
    currentItem &&
      classification &&
      (isSoulCrystalItem(currentItem, inventorySlot?.armorySlot) ||
        classification.sourceBadge === 'Soul Crystal')
  );
  const isCofferItem = Boolean(currentItem && /\bcoffer\b/i.test(currentItem.name || ''));

  const cachedCofferData = useMemo(() => {
    if (!currentItem || !isCofferItem || currentItem.id <= 0) return null;
    return getCachedCofferContents(currentItem.id);
  }, [currentItem, isCofferItem]);

  const cofferData = useMemo(() => {
    if (cofferOverride && cofferOverride.key === itemIdentityKey) {
      return cofferOverride.data;
    }
    return cachedCofferData;
  }, [cofferOverride, itemIdentityKey, cachedCofferData]);

  const isCofferLoading = Boolean(
    isCofferItem &&
      currentItem &&
      currentItem.id > 0 &&
      (cofferOverride && cofferOverride.key === itemIdentityKey
        ? cofferOverride.loading
        : !cachedCofferData)
  );

  useEffect(() => {
    if (!isOpen || !isCofferItem || !currentItem || currentItem.id <= 0) return;
    if (getCachedCofferContents(currentItem.id)) return;

    let isMounted = true;
    const reqKey = itemIdentityKey;
    setCofferOverride({ key: reqKey, data: null, loading: true });

    fetchCofferContentsCached(currentItem.id, currentItem.name, currentItem.description)
      .then((res) => {
        if (!isMounted) return;
        setCofferOverride({ key: reqKey, data: res, loading: false });
      })
      .catch(() => {
        if (!isMounted) return;
        setCofferOverride({
          key: reqKey,
          data: { cofferItemId: currentItem.id, isSelectOne: true, items: [] },
          loading: false,
        });
      });

    return () => {
      isMounted = false;
    };
  }, [
    isOpen,
    isCofferItem,
    currentItem?.id,
    currentItem?.name,
    currentItem?.description,
    itemIdentityKey,
  ]);

  const isRelicItem = Boolean(classification?.relicInfo || classification?.relicToolInfo);

  const isUpgradeEligibleGear = Boolean(
    currentItem &&
      classification &&
      !isCofferItem &&
      !isSoulCrystal &&
      !isRelicItem &&
      currentItem.id > 0 &&
      (classification.authenticCategory === 'Gear & Glamour' ||
        (currentItem.equipSlotCategory ?? 0) > 0) &&
      (currentItem.itemLevel || 0) > 1
  );

  const cachedUpgradeData = useMemo(() => {
    if (!currentItem || !isUpgradeEligibleGear || currentItem.id <= 0) return null;
    return getCachedGearUpgradePath(currentItem.id);
  }, [currentItem, isUpgradeEligibleGear]);

  const gearUpgradeData = useMemo(() => {
    if (upgradePathOverride && upgradePathOverride.key === itemIdentityKey) {
      return upgradePathOverride.data;
    }
    return cachedUpgradeData;
  }, [upgradePathOverride, itemIdentityKey, cachedUpgradeData]);

  useEffect(() => {
    if (!isOpen || !isUpgradeEligibleGear || !currentItem || currentItem.id <= 0) return;
    if (getCachedGearUpgradePath(currentItem.id)) return;

    let isMounted = true;
    const reqKey = itemIdentityKey;
    setUpgradePathOverride({ key: reqKey, data: null, loading: true });

    fetchGearUpgradePathCached(currentItem.id)
      .then((res) => {
        if (!isMounted) return;
        setUpgradePathOverride({ key: reqKey, data: res, loading: false });
      })
      .catch(() => {
        if (!isMounted) return;
        setUpgradePathOverride({
          key: reqKey,
          data: { itemId: currentItem.id, upgradeTarget: null, upgradedFrom: null },
          loading: false,
        });
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, isUpgradeEligibleGear, currentItem?.id, itemIdentityKey]);

  const relicChain = useMemo(() => {
    if (!currentItem || !isRelicItem) return null;
    return lookupRelicChainStage(currentItem.name);
  }, [currentItem, isRelicItem]);

  const relicLinkedNames = useMemo(() => {
    const names: string[] = [];
    if (relicChain?.previousStage?.name) names.push(relicChain.previousStage.name);
    if (relicChain?.nextStage?.name) names.push(relicChain.nextStage.name);
    return names;
  }, [relicChain]);

  const cachedRelicLinkedItems = useMemo(() => {
    if (relicLinkedNames.length === 0) return {};
    return getCachedRelicLinkedItems(relicLinkedNames);
  }, [relicLinkedNames]);

  const relicLinkedItems = useMemo(() => {
    if (relicLinkedOverride && relicLinkedOverride.key === itemIdentityKey) {
      return { ...cachedRelicLinkedItems, ...relicLinkedOverride.items };
    }
    return cachedRelicLinkedItems;
  }, [relicLinkedOverride, itemIdentityKey, cachedRelicLinkedItems]);

  const isRelicLinkedLoading = Boolean(
    relicLinkedOverride && relicLinkedOverride.key === itemIdentityKey && relicLinkedOverride.loading
  );

  useEffect(() => {
    if (!isOpen || !isRelicItem || relicLinkedNames.length === 0) return;
    const cached = getCachedRelicLinkedItems(relicLinkedNames);
    const missing = relicLinkedNames.filter((n) => !cached[n.toLowerCase()]);
    if (missing.length === 0) return;

    let isMounted = true;
    const reqKey = itemIdentityKey;
    setRelicLinkedOverride({ key: reqKey, items: cached, loading: true });

    fetchRelicLinkedItemsCached(relicLinkedNames)
      .then((resolved) => {
        if (!isMounted) return;
        setRelicLinkedOverride({ key: reqKey, items: resolved, loading: false });
      })
      .catch(() => {
        if (!isMounted) return;
        setRelicLinkedOverride({ key: reqKey, items: cached, loading: false });
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, isRelicItem, relicLinkedNames, itemIdentityKey]);

  const materiaProfile = useMemo(
    () => (currentItem ? getMateriaStatProfile(currentItem.name) : null),
    [currentItem]
  );

  const gearProfile = useMemo(() => {
    if (!currentItem || !classification) return null;
    if (classification.authenticCategory !== 'Gear & Glamour' && !isSoulCrystal) return null;
    const classifiedItem =
      currentItem.category !== classification.authenticCategory
        ? { ...currentItem, category: classification.authenticCategory }
        : currentItem;
    return getGearStatProfile(classifiedItem, isHQ, inventorySlot?.armorySlot);
  }, [currentItem, classification, isSoulCrystal, isHQ, inventorySlot?.armorySlot]);

  const consumableProfile = useMemo(() => {
    if (!currentItem || !classification || materiaProfile || gearProfile) return null;
    const classifiedItem =
      currentItem.category !== classification.authenticCategory
        ? { ...currentItem, category: classification.authenticCategory }
        : currentItem;
    return getConsumableBuffProfile(classifiedItem, isHQ);
  }, [currentItem, classification, materiaProfile, gearProfile, isHQ]);

  const synthesizedCrafting = useMemo(() => {
    if (!currentItem || !classification) return null;
    return getSynthesizedCraftingSources(
      inventorySlot || {
        id: `modal-${currentItem.id}`,
        itemId: currentItem.id,
        item: currentItem,
        quantity,
        isHQ,
        location,
        lastUpdated: '',
      },
      classification
    );
  }, [currentItem, classification, inventorySlot, quantity, isHQ, location]);

  const effectiveRecipes = useMemo<CraftingUtility[]>(() => {
    if (liveRecipes !== null && liveRecipes.length > 0) return liveRecipes;
    if (currentItem?.utility?.crafting && currentItem.utility.crafting.length > 0) {
      return currentItem.utility.crafting;
    }
    return liveRecipes || [];
  }, [liveRecipes, currentItem]);

  const effectiveVendors = useMemo<VendorPurchaseUtility[]>(() => {
    const asyncVendors =
      vendorsOverride && vendorsOverride.key === itemIdentityKey
        ? vendorsOverride.vendors
        : currentItem?.id
        ? getCachedItemVendors(currentItem.id) || undefined
        : undefined;
    return mergeAndSortVendors(asyncVendors, currentItem?.utility?.vendors);
  }, [vendorsOverride, itemIdentityKey, currentItem]);

  const filteredVendors = useMemo<VendorPurchaseUtility[]>(() => {
    const q = vendorSearchQuery.trim().toLowerCase();
    if (!q) return effectiveVendors;
    return effectiveVendors.filter((v) => {
      const parts = splitVendorLocationParts(v);
      const exp = getVendorZoneExpansion(parts.zone)?.toLowerCase() || '';
      return (
        parts.zone.toLowerCase().includes(q) ||
        (parts.subArea || '').toLowerCase().includes(q) ||
        v.npc.toLowerCase().includes(q) ||
        (v.shopName || '').toLowerCase().includes(q) ||
        exp === q
      );
    });
  }, [effectiveVendors, vendorSearchQuery]);

  const groupedVendors = useMemo(
    () => groupSortedVendors(filteredVendors),
    [filteredVendors]
  );

  const vendorPriceSummary = useMemo(() => {
    const positivePrices = Array.from(
      new Set(
        effectiveVendors
          .map((v) => Number(v.gilCost || 0))
          .filter((p) => p > 0)
      )
    );
    const hasUniformPrice = positivePrices.length === 1;
    return {
      hasUniformPrice,
      uniformPrice: hasUniformPrice ? positivePrices[0] : 0,
    };
  }, [effectiveVendors]);

  const effectiveVendorSellPrice = useMemo(() => {
    if (!currentItem || !classification) return 0;
    const isNpcUnsellable = isVendorUnsellableItem(
      currentItem.name,
      classification.authenticCategory,
      classification.sourceCategory,
      classification.sourceBadge,
      isExplicitlyUntradable,
      currentItem.description
    );
    return isNpcUnsellable ? 0 : getNpcSellPrice(currentItem);
  }, [currentItem, classification, isExplicitlyUntradable]);

  const estimatedGcSeals = useMemo(() => {
    if (!currentItem || !classification || isSoulCrystal || isCofferItem) return 0;
    return (
      currentItem.utility?.grandCompany?.sealValue ||
      (classification.authenticCategory === 'Gear & Glamour' &&
      currentItem.itemLevel >= 50 &&
      !classification.relicInfo &&
      !classification.relicToolInfo
        ? Math.round(280 + currentItem.itemLevel * 2.85)
        : 0)
    );
  }, [currentItem, classification, isSoulCrystal, isCofferItem]);

  const cachedUnitMarketGil = useMemo(() => {
    if (!isMarketTradable || !currentItem) return 0;
    if (marketData && !marketData.error) {
      const listingsArr: any[] = Array.isArray(marketData.listings) ? marketData.listings : [];
      const hqListingMin = listingsArr
        .filter((l: any) => Boolean(l?.hq) && Number(l?.pricePerUnit) > 0)
        .reduce((min: number, l: any) => (min === 0 ? Number(l.pricePerUnit) : Math.min(min, Number(l.pricePerUnit))), 0);
      const nqListingMin = listingsArr
        .filter((l: any) => !l?.hq && Number(l?.pricePerUnit) > 0)
        .reduce((min: number, l: any) => (min === 0 ? Number(l.pricePerUnit) : Math.min(min, Number(l.pricePerUnit))), 0);
      const qualityPrice = isHQ
        ? hqListingMin || Number(marketData.minPriceHQ) || Number(marketData.minPrice) || 0
        : nqListingMin || Number(marketData.minPriceNQ) || Number(marketData.minPrice) || 0;
      if (qualityPrice > 0) return Math.round(qualityPrice);
    }
    if (
      currentItem.utility?.marketBoard?.isLiveUniversalis &&
      (currentItem.utility?.marketBoard?.marketEstimateGil || 0) > 0
    ) {
      return currentItem.utility.marketBoard.marketEstimateGil || 0;
    }
    if (cachedScopeMb) {
      return getEffectiveMarketPriceInfo(cachedScopeMb, isHQ, homeWorld).price;
    }
    return 0;
  }, [isMarketTradable, currentItem, marketData, cachedScopeMb, isHQ, homeWorld]);

  const marketChartData = useMemo(() => {
    const listings: any[] = Array.isArray(marketData?.listings) ? marketData.listings : [];
    const rawHistory: any[] = Array.isArray(marketData?.recentHistory) ? marketData.recentHistory : [];
    const fifteenDaysAgoSec = Math.floor(Date.now() / 1000) - 15 * 24 * 60 * 60;
    // Always keep combined HQ + NQ sale history unfiltered for the chart and history table
    const validHistoryDesc = rawHistory
      .filter((s: any) => {
        if (
          !s ||
          typeof s.pricePerUnit !== 'number' ||
          s.pricePerUnit <= 0 ||
          typeof s.timestamp !== 'number' ||
          s.timestamp <= 0
        ) {
          return false;
        }
        const tsSec = s.timestamp > 1e12 ? Math.floor(s.timestamp / 1000) : s.timestamp;
        return tsSec >= fifteenDaysAgoSec;
      })
      .sort((a: any, b: any) => Number(b.timestamp) - Number(a.timestamp));
    const chartSales = [...validHistoryDesc].reverse();
    const recentSalesTable = validHistoryDesc.slice(0, 25);

    const hqListings = listings.filter((l: any) => Boolean(l?.hq) && Number(l?.pricePerUnit) > 0);
    const nqListings = listings.filter((l: any) => !l?.hq && Number(l?.pricePerUnit) > 0);
    const minPriceHQ =
      hqListings.length > 0
        ? Math.min(...hqListings.map((l: any) => Number(l.pricePerUnit)))
        : Math.round(Number(marketData?.minPriceHQ) || 0);
    const minPriceNQ =
      nqListings.length > 0
        ? Math.min(...nqListings.map((l: any) => Number(l.pricePerUnit)))
        : Math.round(Number(marketData?.minPriceNQ) || 0);
    const rawMinPriceAny = Math.round(Number(marketData?.minPrice) || Number(listings[0]?.pricePerUnit) || 0);
    const minPrice = isHQ
      ? minPriceHQ > 0
        ? minPriceHQ
        : rawMinPriceAny
      : minPriceNQ > 0
      ? minPriceNQ
      : rawMinPriceAny;
    const minPriceQuality: 'HQ' | 'NQ' | null =
      isHQ && minPriceHQ > 0
        ? 'HQ'
        : !isHQ && minPriceNQ > 0
        ? 'NQ'
        : minPriceHQ > 0 && minPrice === minPriceHQ
        ? 'HQ'
        : minPriceNQ > 0 && minPrice === minPriceNQ
        ? 'NQ'
        : null;
    const hasMixedListings = minPriceHQ > 0 && minPriceNQ > 0;
    const showQualityBadges = Boolean(
      isHQ || currentItem?.canBeHQ || hasMixedListings
    );

    const rawFallbackAvg =
      Number(marketData?.averagePrice) || Number(marketData?.currentAveragePrice) || 0;
    const allAvgResult = computeOutlierFilteredSaleAverage(chartSales, rawFallbackAvg);
    const recentAvgPrice = allAvgResult.averagePrice;

    const hqSales = chartSales.filter((s: any) => Boolean(s?.hq));
    const nqSales = chartSales.filter((s: any) => !s?.hq);
    const hqAvgResult = computeOutlierFilteredSaleAverage(
      hqSales,
      Number(marketData?.averagePriceHQ) || 0
    );
    const nqAvgResult = computeOutlierFilteredSaleAverage(
      nqSales,
      Number(marketData?.averagePriceNQ) || 0
    );
    const hasMixedHistory = hqSales.length > 0 && nqSales.length > 0;
    const matchedAvgResult = isHQ
      ? hqAvgResult.averagePrice > 0
        ? hqAvgResult
        : allAvgResult
      : nqAvgResult.averagePrice > 0
      ? nqAvgResult
      : allAvgResult;
    const matchedAvgPrice = matchedAvgResult.averagePrice;
    const matchedAvgQuality: 'HQ' | 'NQ' | 'ALL' | null =
      isHQ && hqAvgResult.averagePrice > 0
        ? 'HQ'
        : !isHQ && nqAvgResult.averagePrice > 0
        ? 'NQ'
        : hasMixedHistory
        ? 'ALL'
        : hqSales.length > 0
        ? 'HQ'
        : nqSales.length > 0
        ? 'NQ'
        : null;
    const excludedOutliers = matchedAvgResult.excludedOutliers;
    const matchedHistoryCount =
      matchedAvgQuality === 'HQ'
        ? hqSales.length
        : matchedAvgQuality === 'NQ'
        ? nqSales.length
        : chartSales.length;

    const histogramEntries =
      marketData?.stackSizeHistogram && typeof marketData.stackSizeHistogram === 'object'
        ? Object.entries(marketData.stackSizeHistogram)
        : null;
    const histogramUnitsForSale = histogramEntries
      ? histogramEntries.reduce(
          (sum, [stackSize, count]) => sum + (Number(stackSize) || 0) * (Number(count) || 0),
          0
        )
      : null;
    const unitsForSale =
      histogramUnitsForSale !== null &&
      (histogramUnitsForSale > 0 || Number(marketData?.unitsForSale ?? 0) === 0)
        ? histogramUnitsForSale
        : typeof marketData?.unitsForSale === 'number'
        ? marketData.unitsForSale
        : listings.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);

    const svgW = 560;
    const svgH = 112;
    const padLeft = 0;
    const padRight = 0;
    const padTop = 0;
    const plotW = svgW;
    const plotH = svgH;

    const salePrices = chartSales.map((s: any) => Number(s.pricePerUnit));
    const rawMinSale = salePrices.length > 0 ? Math.min(...salePrices) : 0;
    const rawMaxSale = salePrices.length > 0 ? Math.max(...salePrices) : 0;
    const spread = rawMaxSale - rawMinSale;
    const flatPad = Math.max(10, rawMaxSale * 0.1);
    const yMin = spread > 0 ? rawMinSale : Math.max(0, rawMinSale - flatPad);
    const yMax = spread > 0 ? rawMaxSale : rawMaxSale + flatPad;
    const yRange = Math.max(1, yMax - yMin);
    const yTopLabel = yMax;
    const yMidLabel = (yMax + yMin) / 2;
    const yBotLabel = yMin;

    const chartPoints = chartSales.map((s: any, idx: number) => {
      const xPct =
        chartSales.length === 1
          ? 50
          : (idx / (chartSales.length - 1)) * 100;
      const yPct = Math.max(
        0,
        Math.min(100, ((yMax - Number(s.pricePerUnit)) / yRange) * 100)
      );
      const x = (xPct / 100) * plotW;
      const y = (yPct / 100) * plotH;
      return {
        sale: s,
        x,
        y,
        xPct,
        yPct,
      };
    });

    const linePath =
      chartPoints.length > 1
        ? chartPoints
            .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
            .join(' ')
        : '';
    const areaPath =
      chartPoints.length > 1
        ? `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${plotH.toFixed(1)} L ${chartPoints[0].x.toFixed(1)} ${plotH.toFixed(1)} Z`
        : '';
    const avgPct =
      recentAvgPrice > 0
        ? Math.max(0, Math.min(100, ((yMax - recentAvgPrice) / yRange) * 100))
        : null;
    const avgLineY = avgPct !== null ? (avgPct / 100) * plotH : null;

    return {
      listings,
      validHistoryDesc,
      chartSales,
      recentSalesTable,
      minPrice,
      minPriceHQ,
      minPriceNQ,
      minPriceQuality,
      hasMixedListings,
      showQualityBadges,
      recentAvgPrice,
      matchedAvgPrice,
      matchedAvgQuality,
      hqAvgPrice: hqAvgResult.averagePrice,
      nqAvgPrice: nqAvgResult.averagePrice,
      hqSalesCount: hqSales.length,
      nqSalesCount: nqSales.length,
      hasMixedHistory,
      matchedHistoryCount,
      excludedOutliers,
      unitsForSale,
      svgW,
      svgH,
      padLeft,
      padRight,
      padTop,
      plotH,
      rawMinSale,
      rawMaxSale,
      yTopLabel,
      yMidLabel,
      yBotLabel,
      chartPoints,
      linePath,
      areaPath,
      avgPct,
      avgLineY,
    };
  }, [marketData, isHQ, currentItem?.canBeHQ]);

  const effectiveActiveTab = useMemo(() => {
    if (!currentItem) return 'utility' as const;
    if (activeTab === 'market' && !isMarketTradable) return 'utility' as const;
    if (activeTab === 'crafting' && effectiveRecipes.length === 0) return 'utility' as const;
    if (activeTab === 'quests' && !(currentItem.utility?.quests && currentItem.utility.quests.length > 0)) {
      return 'utility' as const;
    }
    if (activeTab === 'vendors' && effectiveVendors.length === 0) {
      return 'utility' as const;
    }
    if (activeTab === 'tradeins' && !(currentItem.utility?.tradeIns && currentItem.utility.tradeIns.length > 0)) {
      return 'utility' as const;
    }
    return activeTab;
  }, [activeTab, currentItem, isMarketTradable, effectiveRecipes.length, effectiveVendors.length]);

  const isOverlaySettled = !needsInitialSettleWait || settledIdentityKey === itemIdentityKey;

  if (!isOpen || !currentItem || !classification || !synthesizedCrafting || !isOverlaySettled) {
    return null;
  }

  const getVerdictStyle = (verdict: VerdictType) => {
    switch (verdict) {
      case 'relic_essential':
        return {
          bg: isDarkMode ? 'bg-purple-950/50 border-purple-600/40 text-purple-200' : 'bg-purple-50 border-purple-200 text-purple-900',
          badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
          icon: <Award className="w-5 h-5 text-purple-400" />,
        };
      case 'high_value_craft':
        return {
          bg: isDarkMode ? 'bg-amber-950/40 border-amber-500/40 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900',
          badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          icon: <Hammer className="w-5 h-5 text-amber-400" />,
        };
      case 'raid_exchange':
        return {
          bg: isDarkMode ? 'bg-sky-950/40 border-sky-500/40 text-sky-200' : 'bg-sky-50 border-sky-200 text-sky-900',
          badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
          icon: <Swords className="w-5 h-5 text-sky-400" />,
        };
      case 'gc_turnin':
        return {
          bg: isDarkMode ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900',
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          icon: <Shield className="w-5 h-5 text-emerald-400" />,
        };
      case 'glamour_priority':
        return {
          bg: isDarkMode ? 'bg-fuchsia-950/40 border-fuchsia-500/40 text-fuchsia-200' : 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-900',
          badgeBg: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30',
          icon: <Shirt className="w-5 h-5 text-fuchsia-400" />,
        };
      case 'custom_delivery':
        return {
          bg: isDarkMode ? 'bg-indigo-950/40 border-indigo-500/40 text-indigo-200' : 'bg-indigo-50 border-indigo-200 text-indigo-900',
          badgeBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
          icon: <BookOpen className="w-5 h-5 text-indigo-400" />,
        };
      case 'sell_market':
        return {
          bg: isDarkMode ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900',
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          icon: <TrendingUp className="w-5 h-5 text-emerald-400" />,
        };
      default:
        return {
          bg: isDarkMode ? 'bg-slate-800/50 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800',
          badgeBg: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
          icon: <Coins className="w-5 h-5 text-slate-400" />,
        };
    }
  };

  const verdictStyle = getVerdictStyle(currentItem.utility?.verdict || 'safe_vendor');

  const hasItemLevel =
    !questUnlockInfo &&
    shouldShowItemLevel(
      currentItem.itemLevel,
      classification.authenticCategory,
      currentItem.name,
      currentItem.equipLevel,
      currentItem.description
    );

  const modalGlow = useItemAccentGlow
    ? getItemAccentModalGlowPreset(
        currentItem,
        classification.authenticCategory,
        Boolean(classification.relicInfo || classification.relicToolInfo)
      )
    : getTabModalGlowPreset(activeSectionTab, inventorySlot);

  const modalDividerClass = isDarkMode ? 'border-white/10' : 'border-slate-200';
  const modalDivideYClass = isDarkMode ? 'divide-white/10' : 'divide-slate-200';

  const buildLinkedTargetState = (target: {
    reward?: CofferRewardItem | null;
    fallbackId?: number;
    fallbackName: string;
    fallbackIlvl?: number;
    previewPrefix?: string;
  }) => {
    const targetReward = target.reward || null;
    const baseTargetId = normalizeUniversalisItemId(targetReward?.id || target.fallbackId || 0);
    const normalizedTargetName = (targetReward?.name || target.fallbackName).trim().toLowerCase();
    const matchingSlots = inventory.filter(
      (s) =>
        (baseTargetId > 0 && normalizeUniversalisItemId(s.itemId) === baseTargetId) ||
        (normalizedTargetName !== '' && (s.item?.name || '').trim().toLowerCase() === normalizedTargetName)
    );
    const ownedPrimarySlot =
      matchingSlots.find((s) => s.location === 'equipped') ||
      matchingSlots.find((s) => s.location === 'armory_chest') ||
      matchingSlots.find((s) => s.location === 'glamour_dresser') ||
      matchingSlots[0] ||
      null;
    const rewardLocations =
      matchingSlots.length > 0
        ? getItemLocations(
            matchingSlots,
            matchingSlots[0].itemId,
            targetReward?.name || target.fallbackName
          )
        : [];
    const isOwned = rewardLocations.length > 0;
    const ownedTitle = isOwned
      ? `Owned in: ${rewardLocations.map((l) => `${l.label} (${l.quantity})`).join(', ')}`
      : '';

    const isFallbackCurrency = isCurrencyItemByName(target.fallbackName, targetReward?.description);
    const resolvedFFXIV: FFXIVItem = targetReward
      ? cofferRewardToFFXIVItem(targetReward)
      : enrichItemSynchronously(
          {
            id: baseTargetId,
            name: target.fallbackName,
            icon: '',
            itemLevel: isFallbackCurrency ? 0 : target.fallbackIlvl || currentItem.itemLevel || 1,
            equipLevel: isFallbackCurrency ? 0 : currentItem.equipLevel || 0,
            equipSlotCategory: isFallbackCurrency ? 0 : currentItem.equipSlotCategory || 0,
            uiCategory: isFallbackCurrency ? 'Other' : currentItem.uiCategory,
            classJobCategory: isFallbackCurrency ? undefined : currentItem.classJobCategory,
            rarity: isFallbackCurrency ? 'common' : isRelicItem ? 'relic' : currentItem.rarity || 'rare',
            category: isFallbackCurrency ? 'Currency & Scrip' : classification.authenticCategory || 'Gear & Glamour',
            description: '',
            stackSize: isFallbackCurrency ? 9999 : 1,
            canBeHQ: isFallbackCurrency ? false : Boolean(currentItem.canBeHQ),
            utility: {
              verdict: isFallbackCurrency ? 'raid_exchange' : currentItem.utility?.verdict || 'collectible',
              verdictLabel: isFallbackCurrency ? 'Currency Exchange' : currentItem.utility?.verdictLabel || 'Equip / Utility',
              verdictReason: isFallbackCurrency ? '' : currentItem.utility?.verdictReason || '',
              expansion: classification.expansion || 'A Realm Reborn',
              patchVersion: classification.patchVersion,
              isUnique: isFallbackCurrency ? false : isRelicItem ? true : currentItem.utility?.isUnique,
              isUntradable: isFallbackCurrency ? true : isRelicItem ? true : currentItem.utility?.isUntradable,
              marketBoard: {
                isTradable: isFallbackCurrency || isRelicItem ? false : Boolean(currentItem.utility?.marketBoard?.isTradable),
                vendorSellPrice: 0,
                marketEstimateGil: 0,
              },
            },
          },
          false
        );

    const previewSlot: InventorySlot = ownedPrimarySlot
      ? {
          ...ownedPrimarySlot,
          item: {
            ...resolvedFFXIV,
            ...ownedPrimarySlot.item,
            actualStats: ownedPrimarySlot.item?.actualStats || resolvedFFXIV.actualStats,
            classJobCategory:
              ownedPrimarySlot.item?.classJobCategory || resolvedFFXIV.classJobCategory,
            uiCategory: ownedPrimarySlot.item?.uiCategory || resolvedFFXIV.uiCategory,
            icon:
              ownedPrimarySlot.item?.icon &&
              !isGenericPlaceholderIcon(ownedPrimarySlot.item.icon)
                ? ownedPrimarySlot.item.icon
                : resolvedFFXIV.icon,
          },
        }
      : {
          id: `${target.previewPrefix || 'linked-item-preview'}-${currentItem.id}-${baseTargetId || normalizedTargetName}`,
          itemId: resolvedFFXIV.id,
          item: resolvedFFXIV,
          quantity: 1,
          isHQ: false,
          location: 'inventory_1',
          lastUpdated: '',
        };

    return {
      resolvedFFXIV,
      ownedPrimarySlot,
      isOwned,
      ownedTitle,
      previewSlot,
    };
  };

  const buildRecipeLinkedTarget = (target: {
    itemId?: number;
    name: string;
    icon?: string;
  }) => {
    const baseTargetId = normalizeUniversalisItemId(target.itemId || 0);
    const normalizedTargetName = (target.name || '').trim().toLowerCase();
    const cachedByName = getCachedItemIconAndIdByName(target.name);
    const effectiveId = baseTargetId > 0 ? baseTargetId : Number(cachedByName?.itemId || 0);
    const matchingSlots = inventory.filter(
      (s) =>
        (effectiveId > 0 && normalizeUniversalisItemId(s.itemId) === effectiveId) ||
        (normalizedTargetName !== '' && (s.item?.name || '').trim().toLowerCase() === normalizedTargetName)
    );
    const ownedPrimarySlot =
      matchingSlots.find((s) => s.location === 'equipped') ||
      matchingSlots.find((s) => s.location === 'armory_chest') ||
      matchingSlots.find((s) => s.location === 'glamour_dresser') ||
      matchingSlots[0] ||
      null;
    const ownedLocations =
      matchingSlots.length > 0
        ? getItemLocations(matchingSlots, matchingSlots[0].itemId, target.name)
        : [];
    const totalOwnedQty = matchingSlots.reduce((sum, s) => sum + (s.quantity || 1), 0);
    const isOwned = ownedLocations.length > 0;
    const ownedTitle = isOwned
      ? `Owned in: ${ownedLocations.map((l) => `${l.label} (${l.quantity})`).join(', ')}`
      : '';

    const preferredIcon =
      target.icon && !isGenericPlaceholderIcon(target.icon)
        ? target.icon
        : ownedPrimarySlot?.item?.icon && !isGenericPlaceholderIcon(ownedPrimarySlot.item.icon)
        ? ownedPrimarySlot.item.icon
        : cachedByName?.iconUrl && !isGenericPlaceholderIcon(cachedByName.iconUrl)
        ? cachedByName.iconUrl
        : '';

    const syncResolved = resolveItemSynchronous(effectiveId, target.name, false, preferredIcon);
    const resolvedItem: FFXIVItem = {
      ...syncResolved,
      id: effectiveId > 0 ? effectiveId : syncResolved.id,
      name: target.name || syncResolved.name,
      icon:
        preferredIcon && isGenericPlaceholderIcon(syncResolved.icon)
          ? preferredIcon
          : syncResolved.icon || preferredIcon,
    };

    const previewSlot: InventorySlot = ownedPrimarySlot
      ? {
          ...ownedPrimarySlot,
          item: {
            ...resolvedItem,
            ...ownedPrimarySlot.item,
            icon:
              ownedPrimarySlot.item?.icon && !isGenericPlaceholderIcon(ownedPrimarySlot.item.icon)
                ? ownedPrimarySlot.item.icon
                : resolvedItem.icon,
          },
        }
      : {
          id: `recipe-item-preview-${currentItem.id}-${resolvedItem.id || normalizedTargetName}`,
          itemId: resolvedItem.id,
          item: resolvedItem,
          quantity: totalOwnedQty > 0 ? totalOwnedQty : 1,
          isHQ: false,
          location: 'inventory_1',
          purposeNote: `Click to inspect ${target.name}`,
          lastUpdated: '',
        };

    return {
      resolvedItem,
      ownedPrimarySlot,
      totalOwnedQty,
      isOwned,
      ownedTitle,
      previewSlot,
    };
  };

  const appraisedLostActions = getLostActionsForFragment(currentItem.name, currentItem.id);

  const effectiveHeroHQ = Boolean(
    isHQ || /\s*\(hq\)\s*$/i.test(currentItem.name || '')
  );
  const syntheticHeroSlot: InventorySlot = inventorySlot || {
    id: `modal-${currentItem.id}`,
    itemId: currentItem.id,
    item: currentItem,
    quantity: 1,
    isHQ: effectiveHeroHQ,
    location: 'inventory_1',
    slotIndex: 0,
    lastUpdated: '',
  };
  const heroRarityInfo = deriveAuthenticRarity(
    syntheticHeroSlot,
    classification,
    isDarkMode
  );
  const heroTone: BeveledCardTone = resolveItemBeveledTone(
    currentItem,
    effectiveHeroHQ,
    classification,
    heroRarityInfo.tier
  );

  const modalSteppedPalette: Record<
    BeveledCardTone,
    {
      outerColor: string;
      innerColor: string;
      radialClass: string;
      headerTintDark: string;
      headerTintLight: string;
      glowShadowDark: string;
      glowShadowLight: string;
    }
  > = {
    cyan: {
      outerColor: '#38BDF8',
      innerColor: 'rgba(56, 189, 248, 0.45)',
      radialClass:
        'bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.22)_0%,rgba(14,165,233,0.08)_50%,transparent_76%)]',
      headerTintDark: 'bg-gradient-to-br from-sky-500/[0.11] via-[#132232]/90 to-[#0E1824]',
      headerTintLight: 'bg-gradient-to-br from-sky-50 via-white to-slate-50',
      glowShadowDark: 'drop-shadow(0 0 18px rgba(56, 189, 248, 0.28)) drop-shadow(0 20px 44px rgba(4, 10, 18, 0.85))',
      glowShadowLight: 'drop-shadow(0 18px 36px rgba(14, 165, 233, 0.18))',
    },
    gold: {
      outerColor: '#D4AF37',
      innerColor: 'rgba(212, 175, 55, 0.48)',
      radialClass:
        'bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.22)_0%,rgba(245,158,11,0.08)_50%,transparent_76%)]',
      headerTintDark: 'bg-gradient-to-br from-amber-500/[0.11] via-[#132232]/90 to-[#0E1824]',
      headerTintLight: 'bg-gradient-to-br from-amber-50 via-white to-slate-50',
      glowShadowDark: 'drop-shadow(0 0 18px rgba(212, 175, 55, 0.26)) drop-shadow(0 20px 44px rgba(4, 10, 18, 0.85))',
      glowShadowLight: 'drop-shadow(0 18px 36px rgba(217, 119, 6, 0.18))',
    },
    prestige: {
      outerColor: '#A855F7',
      innerColor: 'rgba(168, 85, 247, 0.48)',
      radialClass:
        'bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.24)_0%,rgba(147,51,234,0.09)_50%,transparent_76%)]',
      headerTintDark: 'bg-gradient-to-br from-purple-500/[0.13] via-[#132232]/90 to-[#0E1824]',
      headerTintLight: 'bg-gradient-to-br from-purple-50 via-white to-slate-50',
      glowShadowDark: 'drop-shadow(0 0 20px rgba(168, 85, 247, 0.30)) drop-shadow(0 20px 44px rgba(4, 10, 18, 0.85))',
      glowShadowLight: 'drop-shadow(0 18px 36px rgba(168, 85, 247, 0.18))',
    },
    emerald: {
      outerColor: '#10B981',
      innerColor: 'rgba(16, 185, 129, 0.45)',
      radialClass:
        'bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.22)_0%,rgba(5,150,105,0.08)_50%,transparent_76%)]',
      headerTintDark: 'bg-gradient-to-br from-emerald-500/[0.11] via-[#132232]/90 to-[#0E1824]',
      headerTintLight: 'bg-gradient-to-br from-emerald-50 via-white to-slate-50',
      glowShadowDark: 'drop-shadow(0 0 18px rgba(16, 185, 129, 0.26)) drop-shadow(0 20px 44px rgba(4, 10, 18, 0.85))',
      glowShadowLight: 'drop-shadow(0 18px 36px rgba(16, 185, 129, 0.18))',
    },
    slate: {
      outerColor: '#64748B',
      innerColor: 'rgba(148, 163, 184, 0.38)',
      radialClass:
        'bg-[radial-gradient(ellipse_at_center,rgba(100,116,139,0.18)_0%,rgba(51,65,85,0.08)_50%,transparent_76%)]',
      headerTintDark: 'bg-gradient-to-br from-teal-500/[0.08] via-[#132232]/95 to-[#0E1824]',
      headerTintLight: 'bg-gradient-to-br from-slate-100 via-white to-slate-50',
      glowShadowDark: 'drop-shadow(0 0 14px rgba(100, 116, 139, 0.22)) drop-shadow(0 20px 44px rgba(4, 10, 18, 0.85))',
      glowShadowLight: 'drop-shadow(0 16px 32px rgba(100, 116, 139, 0.15))',
    },
  };

  const steppedTheme = modalSteppedPalette[heroTone];
  const steppedClipPath =
    'polygon(7px 0%, calc(100% - 7px) 0%, calc(100% - 7px) 7px, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 7px calc(100% - 7px), 0% calc(100% - 7px), 0% 7px, 7px 7px)';

  const recessedPanelClass = isDarkMode
    ? 'rounded-xl border border-teal-400/15 bg-gradient-to-b from-[#16283B]/95 via-[#132232]/98 to-[#101E2C] shadow-[inset_0_1px_0_rgba(45,212,191,0.08),0_6px_18px_rgba(4,10,18,0.28)]'
    : 'rounded-xl border border-slate-200/90 bg-slate-50/90 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)]';

  const recessedPanelHeaderClass = isDarkMode
    ? 'px-4 py-2 border-b border-teal-400/15 bg-gradient-to-r from-[#172B3F]/85 via-[#132232]/90 to-[#111F2D]/85'
    : 'px-4 py-2 border-b border-slate-200/90 bg-slate-100/80';

  const modalRecommendedActionText = (
    currentItem.utility?.tradeIns && currentItem.utility.tradeIns.length > 0
      ? getTradeInTriageRecommendation({
          itemName: currentItem.name,
          quantity,
          tradeIns: currentItem.utility.tradeIns,
          fallbackActionLabel: classification.actionLabel,
          authenticCategory: classification.authenticCategory,
          isRetired: Boolean(retiredItemInfo),
        })
      : classification.actionLabel
  ).replace(/^[→\s]+/, '');

  const showRecommendedAction = Boolean(
    modalRecommendedActionText &&
      !isRedundantActionHint(modalRecommendedActionText, classification.authenticCategory)
  );

  return (
    <div
      id="item-utility-modal"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 ${modalZIndexClass} flex items-center justify-center p-4 bg-[#060C14]/80 backdrop-blur-sm app-no-drag`}
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <div className="relative w-full max-w-3xl pointer-events-none">
        {/* Ambient Rarity Aura */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${steppedTheme.radialClass}`}
        />
        {/* Stepped Silhouette Outer Glow Layer (kept off text layer for crisp rendering) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            filter: isDarkMode ? steppedTheme.glowShadowDark : steppedTheme.glowShadowLight,
          }}
        >
          <div
            className={`w-full h-full ${isDarkMode ? 'bg-[#0E1824]' : 'bg-white'}`}
            style={{ clipPath: steppedClipPath }}
          />
        </div>
        <div
          className={`pointer-events-auto relative z-10 w-full overflow-hidden transition-colors duration-200 max-h-[92vh] flex flex-col app-no-drag ${
            isDarkMode
              ? 'bg-[#0E1824] bg-gradient-to-b from-[#111E2D] via-[#0E1824] to-[#0B141F] text-slate-100'
              : 'bg-gradient-to-b from-white via-slate-50 to-slate-100 text-slate-900'
          }`}
          style={{
            WebkitAppRegion: 'no-drag',
            clipPath: steppedClipPath,
          } as React.CSSProperties}
        >
          {/* Crisp Solid Double-Line Stepped-Corner Rarity Frame Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30"
          >
            {/* Top Solid Outer Rail (1.5px) + Parallel 3px-Inset Inner Hairline (1px) */}
            <div
              className="absolute top-0 left-[20px] right-[20px] h-[1.5px]"
              style={{ backgroundColor: steppedTheme.outerColor }}
            />
            <div
              className="absolute top-[3.25px] left-[20px] right-[20px] h-[1px]"
              style={{ backgroundColor: steppedTheme.innerColor }}
            />

            {/* Bottom Solid Outer Rail (1.5px) + Parallel 3px-Inset Inner Hairline (1px) */}
            <div
              className="absolute bottom-0 left-[20px] right-[20px] h-[1.5px]"
              style={{ backgroundColor: steppedTheme.outerColor }}
            />
            <div
              className="absolute bottom-[3.25px] left-[20px] right-[20px] h-[1px]"
              style={{ backgroundColor: steppedTheme.innerColor }}
            />

            {/* Left Solid Outer Rail (1.5px) + Parallel 3px-Inset Inner Hairline (1px) */}
            <div
              className="absolute left-0 top-[20px] bottom-[20px] w-[1.5px]"
              style={{ backgroundColor: steppedTheme.outerColor }}
            />
            <div
              className="absolute left-[3.25px] top-[20px] bottom-[20px] w-[1px]"
              style={{ backgroundColor: steppedTheme.innerColor }}
            />

            {/* Right Solid Outer Rail (1.5px) + Parallel 3px-Inset Inner Hairline (1px) */}
            <div
              className="absolute right-0 top-[20px] bottom-[20px] w-[1.5px]"
              style={{ backgroundColor: steppedTheme.outerColor }}
            />
            <div
              className="absolute right-[3.25px] top-[20px] bottom-[20px] w-[1px]"
              style={{ backgroundColor: steppedTheme.innerColor }}
            />

            {/* Four Fixed 20x20px Sharp Geometric Stepped Corner Bracket SVGs */}
            <CornerBracketCap
              className="top-0 left-0"
              outerColor={steppedTheme.outerColor}
              innerColor={steppedTheme.innerColor}
              cutoutColor="transparent"
            />
            <CornerBracketCap
              className="top-0 right-0 scale-x-[-1]"
              outerColor={steppedTheme.outerColor}
              innerColor={steppedTheme.innerColor}
              cutoutColor="transparent"
            />
            <CornerBracketCap
              className="bottom-0 left-0 scale-y-[-1]"
              outerColor={steppedTheme.outerColor}
              innerColor={steppedTheme.innerColor}
              cutoutColor="transparent"
            />
            <CornerBracketCap
              className="bottom-0 right-0 scale-[-1]"
              outerColor={steppedTheme.outerColor}
              innerColor={steppedTheme.innerColor}
              cutoutColor="transparent"
            />
          </div>

          {/* Inner Padded Frame Shell (keeps content and custom scrollbar well clear of the stepped border) */}
          <div className="relative z-10 p-5 pr-6 flex-1 min-h-0 flex flex-col gap-3">
          {/* Back Navigation Bar when inspecting a linked item (Coffer / Recipe / Upgrade / Relic Chain) */}
          {inspectStack.length > 0 && parentInspectItem && (
            <div
              className={`px-3.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 shrink-0 ${
                isDarkMode
                  ? 'bg-[#132232]/90 border-teal-400/15 text-slate-300'
                  : 'bg-slate-100/90 border-slate-200 text-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setHoveredLinkedItem(null);
                  pendingRestoreTabRef.current = inspectStack[inspectStack.length - 1]?.returnTab || null;
                  setInspectStack((prev) => prev.slice(0, -1));
                }}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isDarkMode ? 'text-cyan-300 hover:text-cyan-200' : 'text-sky-700 hover:text-sky-900'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Back to {parentInspectItem.name}</span>
              </button>
              <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {activeTarget.sourceKind === 'recipe'
                  ? 'Recipe Preview'
                  : /\bcoffer\b/i.test(parentInspectItem.name || '')
                  ? 'Coffer Preview'
                  : 'Progression Preview'}
              </span>
            </div>
          )}

          {/* Modal Header: 128x128px Hero Icon Socket + Clean 3-Row Metadata Stack */}
          <div
            className={`rounded-xl border p-4 shrink-0 ${
              isDarkMode
                ? `${steppedTheme.headerTintDark} border-teal-400/15 shadow-[inset_0_1px_0_rgba(45,212,191,0.08)]`
                : `${steppedTheme.headerTintLight} border-slate-200`
            }`}
          >
            <div className="flex items-start gap-4 sm:gap-5 min-w-0">
              {/* 128x128px Hero Icon Showcase Socket (kept intact) */}
              <div
                className="relative w-32 h-32 shrink-0 rounded-2xl flex items-center justify-center"
                style={getBeveledIconSocketStyle(heroTone, isDarkMode)}
              >
                <div className="w-full h-full overflow-hidden rounded-[13.5px]">
                  <FFXIVItemIcon
                    icon={currentItem.icon}
                    name={currentItem.name}
                    itemId={currentItem.id}
                    category={classification.authenticCategory}
                    gearSlot={inventorySlot?.armorySlot}
                    isHQ={effectiveHeroHQ}
                    showHQBadge={false}
                    flush
                    sizeClassName="w-full h-full"
                    roundedClassName="rounded-none"
                  />
                </div>

                {effectiveHeroHQ && (
                  <span
                    className={`absolute -bottom-1.5 -right-1.5 z-20 pointer-events-none px-2 py-[1.5px] rounded-full font-black text-[10px] leading-tight tracking-tight shadow-[0_2px_8px_rgba(0,0,0,0.8)] ${
                      heroTone === 'prestige'
                        ? 'bg-[#3B0764] text-purple-100 border border-purple-300/85'
                        : heroTone === 'gold'
                        ? 'bg-[#78350F] text-amber-100 border border-amber-300/85'
                        : heroTone === 'cyan'
                        ? 'bg-[#0C4A6E] text-sky-100 border border-sky-300/85'
                        : 'bg-[#064E3B] text-emerald-100 border border-emerald-400/90'
                    }`}
                  >
                    HQ
                  </span>
                )}
              </div>

              {/* Clean 3-Row Metadata Stack beside 128px Hero Icon */}
              <div className="min-w-0 flex-1 min-h-[128px] flex flex-col justify-center gap-2">
                {/* Row 1: Category & Expansion Breadcrumb */}
                {questUnlockInfo ? (
                  <span
                    className={`text-[13px] font-medium tracking-wide truncate ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    Quest Unlock · {questUnlockInfo.unlockType}
                  </span>
                ) : (() => {
                  const subCategoryLabel =
                    classification.sourceBadge === 'Materia' && !isValidMeldableMateria(currentItem.name)
                      ? 'Crafting Material'
                      : classification.sourceBadge;
                  const isArrFallbackWithoutPatch =
                    !currentItem.utility?.patchVersion &&
                    Boolean(currentItem.utility?.expansion && currentItem.utility.expansion !== 'A Realm Reborn') &&
                    classification.expansion === 'A Realm Reborn';
                  const shortExp = formatShortExpansion(
                    isArrFallbackWithoutPatch
                      ? currentItem.utility?.expansion
                      : classification.expansion || currentItem.utility?.expansion
                  );
                  const patchVer = isArrFallbackWithoutPatch
                    ? undefined
                    : classification.patchVersion || currentItem.utility?.patchVersion;
                  const expSegment = [shortExp, patchVer].filter(Boolean).join(' ');
                  const headerMetaParts = [
                    classification.authenticCategory,
                    subCategoryLabel,
                    expSegment,
                  ].filter(Boolean);

                  return (
                    <span
                      className={`text-[13px] font-medium tracking-wide truncate ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {headerMetaParts.join(' · ')}
                    </span>
                  );
                })()}

                {/* Row 2: Large Crisp Item Title */}
                {(() => {
                  const hasTrailingHqSuffix = /\s*\(hq\)\s*$/i.test(currentItem.name || '');
                  const cleanItemTitle =
                    isHQ || hasTrailingHqSuffix
                      ? (currentItem.name || '').replace(/\s*\(hq\)\s*$/i, '').trim()
                      : currentItem.name;
                  return (
                    <h2
                      className={`font-sans text-2xl font-bold tracking-tight leading-snug ${
                        isDarkMode ? 'text-slate-50' : 'text-slate-900'
                      }`}
                    >
                      {cleanItemTitle}
                    </h2>
                  );
                })()}

                {/* Row 3: Unboxed Inline Status Metadata */}
                {(() => {
                  const descLower = (currentItem.description || '').toLowerCase();
                  const actionLower = (classification.actionLabel || '').toLowerCase();
                  const isCollectable =
                    /\bcollectable\b|\(collectable\)/i.test(currentItem.name || '') ||
                    descLower.includes('collectable') ||
                    actionLower.includes('collectable');
                  const isDesynthable =
                    !isSoulCrystal &&
                    !isCofferItem &&
                    currentItem.actualStats?.isDesynthable !== false &&
                    (currentItem.actualStats?.isDesynthable === true ||
                      descLower.includes('desynth') ||
                      actionLower.includes('desynth') ||
                      (classification.authenticCategory === 'Gear & Glamour' &&
                        (currentItem.itemLevel || 0) > 1 &&
                        !classification.relicInfo &&
                        !classification.relicToolInfo &&
                        classification.sourceCategory !== 'relic'));
                  const rawSpiritbond = inventorySlot?.spiritbond ?? 0;
                  const isTradableBoundGear =
                    !isExplicitlyUntradable &&
                    classification.authenticCategory === 'Gear & Glamour' &&
                    !isSoulCrystal &&
                    !isCofferItem &&
                    rawSpiritbond > 0;
                  const spiritbondPct =
                    rawSpiritbond > 100
                      ? Math.min(100, Math.floor(rawSpiritbond / 100))
                      : Math.min(100, rawSpiritbond);

                  const headerInlineTags: Array<{
                    key: string;
                    label: string;
                    className: string;
                    title?: string;
                  }> = [];

                  if (questUnlockInfo) {
                    headerInlineTags.push({
                      key: 'quest',
                      label: 'Quest Unlock',
                      className: isDarkMode ? 'text-sky-400' : 'text-sky-700',
                    });
                  }

                  if (hasItemLevel) {
                    headerInlineTags.push({
                      key: 'ilvl',
                      label: `iLvl ${currentItem.itemLevel}`,
                      className: isDarkMode ? 'text-sky-400' : 'text-sky-700',
                    });
                  }

                  if (!questUnlockInfo && isUniqueItem) {
                    headerInlineTags.push({
                      key: 'unique',
                      label: 'Unique',
                      className: isDarkMode ? 'text-amber-400' : 'text-amber-600',
                    });
                  }

                  if (!questUnlockInfo && isCollectable) {
                    headerInlineTags.push({
                      key: 'collectable',
                      label: 'Collectable',
                      className: isDarkMode ? 'text-cyan-400' : 'text-cyan-700',
                    });
                  }

                  if (!questUnlockInfo && isDesynthable) {
                    headerInlineTags.push({
                      key: 'desynthable',
                      label: 'Desynthable',
                      className: isDarkMode ? 'text-indigo-400' : 'text-indigo-600',
                    });
                  }

                  if (!questUnlockInfo && isExplicitlyUntradable) {
                    headerInlineTags.push({
                      key: 'untradable',
                      label: 'Untradable',
                      className: isDarkMode ? 'text-rose-400' : 'text-rose-600',
                    });
                  }

                  if (!questUnlockInfo && isTradableBoundGear) {
                    headerInlineTags.push({
                      key: 'soulbound',
                      label: spiritbondPct > 0 ? `Soulbound (${spiritbondPct}%)` : 'Soulbound',
                      className: isDarkMode ? 'text-violet-400' : 'text-violet-600',
                      title: `Spiritbond ${spiritbondPct}% — bound to your character`,
                    });
                  }

                  if (retiredItemInfo) {
                    headerInlineTags.push({
                      key: 'legacy',
                      label: `Legacy (${retiredItemInfo.retiredPatch === 'Legacy' ? 'Retired' : `Retired ${retiredItemInfo.retiredPatch}`})`,
                      className: isDarkMode ? 'text-rose-400' : 'text-rose-700',
                      title: retiredItemInfo.reason,
                    });
                  }

                  if (headerInlineTags.length === 0) return null;

                  return (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold leading-tight">
                      {headerInlineTags.map((tag, idx) => (
                        <React.Fragment key={tag.key}>
                          {idx > 0 && (
                            <span className={isDarkMode ? 'text-slate-600' : 'text-slate-400'} aria-hidden="true">
                              ·
                            </span>
                          )}
                          <span
                            title={tag.title}
                            className={`whitespace-nowrap ${tag.className}`}
                          >
                            {tag.label}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Close Button pinned at top-right */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close item details"
                className={`p-1.5 rounded-lg border transition-colors shrink-0 self-start cursor-pointer ${
                  isDarkMode
                    ? 'border-teal-400/20 bg-[#101C28]/90 hover:bg-[#182B3E] hover:border-cyan-400/45 text-slate-400 hover:text-slate-100'
                    : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Flush Top Divider Bar with Teal-Slate Active Pill Tabs (matching Grid / Cards & All NA toggles) */}
          {(() => {
            const hasQuestsTab = !questUnlockInfo && Boolean(currentItem.utility?.quests && currentItem.utility.quests.length > 0);
            const hasCraftingTab = !questUnlockInfo && Boolean(effectiveRecipes && effectiveRecipes.length > 0);
            const hasVendorsTab = !questUnlockInfo && effectiveVendors.length > 0;
            const hasTradeInsTab = !questUnlockInfo && Boolean(currentItem.utility?.tradeIns && currentItem.utility.tradeIns.length > 0);
            const isResolvingMeta = !questUnlockInfo && isCheckingMetadata;

            const tabItems: Array<{
              id: typeof effectiveActiveTab;
              label: string;
              show: boolean;
            }> = [
              {
                id: 'utility',
                label: questUnlockInfo ? 'Quest Unlock' : 'Utility & Verdict',
                show: true,
              },
              {
                id: 'quests',
                label: `Quests & Relics (${currentItem.utility?.quests?.length || 0})`,
                show: hasQuestsTab,
              },
              {
                id: 'crafting',
                label: `Crafting Recipes (${effectiveRecipes.length})`,
                show: hasCraftingTab,
              },
              {
                id: 'vendors',
                label: `Vendors (${effectiveVendors.length})`,
                show: hasVendorsTab,
              },
              {
                id: 'tradeins',
                label: `Shops & Trade-ins (${currentItem.utility?.tradeIns?.length || 0})`,
                show: hasTradeInsTab,
              },
              {
                id: 'market',
                label: 'Market Board',
                show: isMarketTradable,
              },
            ];

            const visibleTabs = tabItems.filter((t) => t.show);
            const isSingleTab = visibleTabs.length <= 1;

            return (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b shrink-0 ${
                  isDarkMode ? 'border-teal-400/15' : 'border-slate-200'
                }`}
              >
                <div
                  {...(!isSingleTab
                    ? { role: 'tablist' as const, 'aria-label': 'Item inspector sections' }
                    : {})}
                  className={`inline-flex items-center flex-wrap gap-0.5 p-0.5 rounded-xl border text-[11px] font-semibold ${
                    isDarkMode
                      ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)]'
                      : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  {isSingleTab
                    ? visibleTabs.map(({ id, label }) => (
                        <span
                          key={id}
                          className={`inline-flex items-center px-3 py-1.5 rounded-lg border whitespace-nowrap cursor-default select-none ${
                            isDarkMode
                              ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/40'
                              : 'bg-white text-sky-700 border-sky-200'
                          }`}
                        >
                          <span>{label}</span>
                        </span>
                      ))
                    : visibleTabs.map(({ id, label }) => {
                        const isActive = effectiveActiveTab === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveTab(id)}
                            className={`inline-flex items-center px-3 py-1.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                              isActive
                                ? isDarkMode
                                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                                  : 'bg-white text-sky-700 border-sky-300 shadow-sm'
                                : isDarkMode
                                ? 'border-transparent text-slate-400 hover:text-slate-200'
                                : 'border-transparent text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <span>{label}</span>
                          </button>
                        );
                      })}
                </div>

                {isResolvingMeta && (
                  <span className={`inline-flex items-center gap-1.5 text-[11px] whitespace-nowrap shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    <Clock className="w-3 h-3 animate-spin text-cyan-400" />
                    <span>Checking metadata…</span>
                  </span>
                )}
              </div>
            );
          })()}

          {/* Modal Scrollable Body (cleared inside stepped frame with mr-1 + themed scrollbar) */}
          <div className="flex-1 min-h-0 overflow-y-auto mr-1 pr-2 space-y-3 themed-select-scroll">
          
          {/* TAB 1: UTILITY & VERDICT (or clean Quest Unlock state for non-item unlocks) */}
          {effectiveActiveTab === 'utility' && questUnlockInfo && (
            <div className="space-y-4">
              <div className="space-y-3.5">
                <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${modalDividerClass}`}>
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-sky-400 shrink-0" />
                    <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-sky-300' : 'text-sky-800'}`}>
                      Quest Unlock
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      isDarkMode ? 'text-sky-300' : 'text-sky-800'
                    }`}
                  >
                    {questUnlockInfo.badgeLabel}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className={`text-sm font-medium leading-relaxed ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                    {questUnlockInfo.summary}
                  </p>

                  {currentItem.utility?.sourceOrigin && (
                    <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Granted by: <span className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{currentItem.utility.sourceOrigin.replace(/^Quest Completion:\s*/i, '')}</span>
                    </p>
                  )}
                </div>

                {questUnlockInfo.details.length > 0 && (
                  <ul className={`space-y-2 pt-3 border-t text-xs leading-relaxed ${modalDividerClass} ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {questUnlockInfo.details.map((detail, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {effectiveActiveTab === 'utility' && !questUnlockInfo && (
            <div className="space-y-3">
              {/* Relic Milestone Completed Alert (Safe to Discard) */}
              {safeDiscardResult.isSafe && (
                <div className={`p-4 rounded-lg border flex items-start gap-3 ${
                  isDarkMode
                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                }`}>
                  <Shield className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                        Milestone Completed ·
                      </span>
                      <h4 className={`font-bold text-xs ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>
                        Safe to Discard / Desynthesize
                      </h4>
                    </div>
                    <p className="text-xs mt-1 leading-relaxed opacity-90">
                      {safeDiscardResult.reason}
                    </p>
                  </div>
                </div>
              )}

              {/* Relic Weapon & Tool Progression Details (Interactive Next & Previous Stage Drilldown) */}
              {(classification.relicInfo || classification.relicToolInfo) && (() => {
                const rWeapon = classification.relicInfo;
                const rTool = classification.relicToolInfo;
                const seriesTitle = rWeapon
                  ? `${rWeapon.series} Relic Weapon`
                  : `${rTool!.seriesTitle} Relic Tool`;
                const badgeLabel = rWeapon ? rWeapon.badgeLabel : rTool!.badgeLabel;
                const step = rWeapon ? rWeapon.step : rTool!.step;
                const totalSteps = rWeapon ? rWeapon.totalSteps : rTool!.totalSteps;
                const stepName = rWeapon ? rWeapon.stepName : rTool!.stepName;
                const isComplete = rWeapon ? rWeapon.isComplete : rTool!.isComplete;
                const jobLabel = rWeapon ? rWeapon.baseJob : `${rTool!.jobName} (${rTool!.jobCode})`;
                const expansion = rWeapon ? rWeapon.expansion : rTool!.expansion;
                const patchVersion = rWeapon ? rWeapon.patchVersion : rTool!.patchVersion;
                const nextStepName = rWeapon ? rWeapon.nextStepName : rTool!.nextStepName;
                const nextMaterials = rWeapon ? rWeapon.nextMaterials : rTool!.nextMaterials;

                const prevStage = relicChain?.previousStage || null;
                const nextStage = !isComplete ? relicChain?.nextStage || null : null;
                const prevReward = prevStage
                  ? relicLinkedItems[prevStage.name.toLowerCase()] || null
                  : null;
                const nextReward = nextStage
                  ? relicLinkedItems[nextStage.name.toLowerCase()] || null
                  : null;

                const prevInteraction = prevStage
                  ? buildLinkedTargetState({
                      reward: prevReward,
                      fallbackName: prevStage.name,
                      fallbackIlvl: prevStage.ilvl,
                      previewPrefix: 'linked-item-preview',
                    })
                  : null;
                const nextInteraction = nextStage
                  ? buildLinkedTargetState({
                      reward: nextReward,
                      fallbackName: nextStage.name,
                      fallbackIlvl: nextStage.ilvl,
                      previewPrefix: 'linked-item-preview',
                    })
                  : null;

                const curIlvl =
                  currentItem.itemLevel && currentItem.itemLevel > 1
                    ? currentItem.itemLevel
                    : relicChain?.currentStage?.ilvl || 0;

                return (
                  <div
                    className={`${recessedPanelClass} p-4 space-y-3 ${
                      isDarkMode ? 'text-purple-200' : 'text-purple-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-purple-400" />
                        <span
                          className={`text-xs font-bold uppercase tracking-wider ${
                            isDarkMode ? 'text-purple-300' : 'text-purple-800'
                          }`}
                        >
                          {seriesTitle}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          isDarkMode
                            ? 'bg-purple-900/70 text-purple-200 border-purple-400/60'
                            : 'bg-purple-100 text-purple-900 border-purple-300'
                        }`}
                      >
                        {badgeLabel}
                      </span>
                    </div>

                    <div
                      className={`grid grid-cols-1 md:grid-cols-2 gap-y-3.5 md:gap-x-0 md:divide-x ${
                        isDarkMode ? 'md:divide-white/10' : 'md:divide-slate-200'
                      } text-xs pt-3 border-t ${modalDividerClass}`}
                    >
                      <div className="md:pr-5 space-y-2">
                        <div>
                          <span className="text-[10px] uppercase font-semibold text-purple-400/90 block">
                            Current Stage
                          </span>
                          <p className={`font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            Step {step} of {totalSteps}: {stepName}
                          </p>
                          <p className="text-[11px] opacity-80 mt-1">
                            Job: {jobLabel} • {expansion} (Patch {patchVersion})
                          </p>
                        </div>

                        {prevStage && prevInteraction && (
                          <button
                            type="button"
                            onMouseEnter={(e) =>
                              setHoveredLinkedItem({
                                slot: prevInteraction.previewSlot,
                                rect: e.currentTarget.getBoundingClientRect(),
                              })
                            }
                            onMouseLeave={() => setHoveredLinkedItem(null)}
                            onClick={() => {
                              setHoveredLinkedItem(null);
                              setInspectStack((prev) => [
                                ...prev,
                                {
                                  item: prevInteraction.resolvedFFXIV,
                                  inventorySlot: prevInteraction.ownedPrimarySlot,
                                },
                              ]);
                            }}
                            title={
                              prevInteraction.ownedTitle ||
                              `Click to inspect previous stage: ${prevStage.name}`
                            }
                            className={`group w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                              isDarkMode
                                ? 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] hover:border-purple-400/40'
                                : 'border-slate-200/80 bg-slate-50/70 hover:bg-purple-50/80 hover:border-purple-300'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FFXIVItemIcon
                                icon={prevReward?.icon || ''}
                                name={prevStage.name}
                                itemId={prevReward?.id || prevInteraction.resolvedFFXIV.id}
                                category={prevInteraction.resolvedFFXIV.category}
                                sizeClassName="w-6 h-6 shrink-0"
                              />
                              <div className="min-w-0 truncate text-[11px]">
                                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                  Previous Step:{' '}
                                </span>
                                <span
                                  className={`font-semibold transition-colors ${
                                    isDarkMode
                                      ? 'text-purple-200 group-hover:text-cyan-200'
                                      : 'text-purple-800 group-hover:text-sky-700'
                                  }`}
                                >
                                  {prevStage.name}
                                </span>
                                {prevStage.ilvl > 1 && (
                                  <span
                                    className={`font-mono ml-1 ${
                                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                    }`}
                                  >
                                    (ilvl {prevStage.ilvl})
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {prevInteraction.isOwned && (
                                <span
                                  title={prevInteraction.ownedTitle}
                                  className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${
                                    isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  <span>Owned</span>
                                </span>
                              )}
                              <ChevronRight
                                className={`w-3.5 h-3.5 transition-colors ${
                                  isDarkMode
                                    ? 'text-slate-500 group-hover:text-cyan-300'
                                    : 'text-slate-400 group-hover:text-sky-600'
                                }`}
                              />
                            </div>
                          </button>
                        )}
                      </div>

                      <div className="md:pl-5 space-y-2">
                        <span className="text-[10px] uppercase font-semibold text-purple-400/90 block">
                          {isComplete ? 'Relic Status' : 'Next Progression Step'}
                        </span>
                        {isComplete ? (
                          <p className="font-semibold text-emerald-400 mt-0.5">
                            Final form perfected! Suitable for Glamour Dresser or equipment vanity.
                          </p>
                        ) : nextStage && nextInteraction ? (
                          <div className="space-y-2">
                            <button
                              type="button"
                              onMouseEnter={(e) =>
                                setHoveredLinkedItem({
                                  slot: nextInteraction.previewSlot,
                                  rect: e.currentTarget.getBoundingClientRect(),
                                })
                              }
                              onMouseLeave={() => setHoveredLinkedItem(null)}
                              onClick={() => {
                                setHoveredLinkedItem(null);
                                setInspectStack((prev) => [
                                  ...prev,
                                  {
                                    item: nextInteraction.resolvedFFXIV,
                                    inventorySlot: nextInteraction.ownedPrimarySlot,
                                  },
                                ]);
                              }}
                              title={
                                nextInteraction.ownedTitle ||
                                `Click to inspect next stage: ${nextStage.name}`
                              }
                              className={`group w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                                isDarkMode
                                  ? 'border-purple-500/25 bg-purple-950/20 hover:bg-purple-950/40 hover:border-cyan-400/45'
                                  : 'border-purple-200 bg-purple-50/50 hover:bg-purple-100/70 hover:border-sky-300'
                              }`}
                            >
                              <FFXIVItemIcon
                                icon={nextReward?.icon || ''}
                                name={nextStage.name}
                                itemId={nextReward?.id || nextInteraction.resolvedFFXIV.id}
                                category={nextInteraction.resolvedFFXIV.category}
                                sizeClassName={`w-9 h-9 shrink-0 ${
                                  isRelicLinkedLoading && !nextReward ? 'animate-pulse' : ''
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`text-xs font-bold truncate transition-colors ${
                                    isDarkMode
                                      ? 'text-slate-100 group-hover:text-cyan-200'
                                      : 'text-slate-900 group-hover:text-sky-800'
                                  }`}
                                >
                                  {nextStage.name}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono">
                                  {curIlvl > 1 && nextStage.ilvl > 1 ? (
                                    <span className={isDarkMode ? 'text-purple-300' : 'text-purple-700'}>
                                      ilvl {curIlvl} &rarr; ilvl {nextStage.ilvl}
                                    </span>
                                  ) : nextStage.ilvl > 1 ? (
                                    <span className={isDarkMode ? 'text-purple-300' : 'text-purple-700'}>
                                      ilvl {nextStage.ilvl}
                                    </span>
                                  ) : null}
                                  <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                                    · Step {nextStage.stepNumber}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {nextInteraction.isOwned && (
                                  <span
                                    title={nextInteraction.ownedTitle}
                                    className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                      isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                                    <span>Owned</span>
                                  </span>
                                )}
                                <ChevronRight
                                  className={`w-3.5 h-3.5 transition-colors ${
                                    isDarkMode
                                      ? 'text-slate-500 group-hover:text-cyan-400'
                                      : 'text-slate-400 group-hover:text-sky-600'
                                  }`}
                                />
                              </div>
                            </button>

                            {nextMaterials && (
                              <p
                                className={`text-[11px] leading-snug ${
                                  isDarkMode ? 'text-amber-300/95' : 'text-amber-700'
                                }`}
                              >
                                Requires: {nextMaterials}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div>
                            <p className={`font-bold mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                              {nextStepName || 'Next Upgrade'}
                            </p>
                            {nextMaterials && (
                              <p className={`text-[11px] opacity-90 mt-1 ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                                Requires: {nextMaterials}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 1A. VALID MELDABLE MATERIA ENHANCEMENT BANNER (WITH EXACT STAT BONUS) */}
              {materiaProfile && (
                <div className={`${recessedPanelClass} p-4`}>
                  <ItemUsageIndicator
                    itemName={currentItem.name}
                    classification={classification}
                    isDarkMode={isDarkMode}
                    variant="modal"
                  />
                </div>
              )}

              {/* 1B. RECESSED BEVELED EQUIPMENT, ATTRIBUTES & MATERIA SOCKETS PANELS */}
              {gearProfile && (
                <div
                  className="space-y-3"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {/* Panel 1: Slot, Primary Combat Stats & Equippable Classes/Jobs */}
                  <div className={`${recessedPanelClass} overflow-hidden`}>
                    <div className={`${recessedPanelHeaderClass} flex flex-wrap items-center justify-between gap-2`}>
                      <div className="flex items-center gap-2">
                        {gearProfile.isWeapon ? (
                          <Swords className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-cyan-400' : 'text-sky-600'}`} />
                        ) : (
                          <Shield className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-cyan-400' : 'text-sky-600'}`} />
                        )}
                        <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300' : 'text-sky-900'}`}>
                          {gearProfile.slotLabel} · {gearProfile.roleLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className={isDarkMode ? 'text-[#E5C358] font-bold' : 'text-amber-700 font-bold'}>
                          {gearProfile.classJobAbbrs}
                        </span>
                        <span className={isDarkMode ? 'text-slate-600' : 'text-slate-400'}>·</span>
                        <span className={isDarkMode ? 'text-cyan-200 font-bold' : 'text-slate-800 font-bold'}>
                          Lv {gearProfile.equipLevel}
                        </span>
                      </div>
                    </div>

                    {/* Performance Strip: Weapon Damage / Shield Block / Armor Defense / Accessory Materia Summary */}
                    {!gearProfile.isSoulCrystal &&
                      ((gearProfile.isWeapon && (gearProfile.physicalDamage || gearProfile.magicDamage)) ||
                        (gearProfile.isShield && (gearProfile.blockStrength || gearProfile.defense || gearProfile.magicDefense || gearProfile.materiaSlots > 0)) ||
                        (gearProfile.isAccessory && gearProfile.materiaSlots > 0) ||
                        (!gearProfile.isWeapon &&
                          !gearProfile.isShield &&
                          !gearProfile.isAccessory &&
                          ((gearProfile.defense ?? 0) > 0 ||
                            (gearProfile.magicDefense ?? 0) > 0 ||
                            gearProfile.materiaSlots > 0))) && (
                      <div
                        className={`${
                          gearProfile.isAccessory || (!gearProfile.isWeapon && !gearProfile.isShield && (gearProfile.defense ?? 0) === 0 && (gearProfile.magicDefense ?? 0) === 0)
                            ? 'p-4 font-mono'
                            : !gearProfile.isWeapon && !gearProfile.isShield
                            ? `grid grid-cols-2 divide-x ${isDarkMode ? 'divide-teal-400/15' : 'divide-slate-200'} font-mono`
                            : `grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x ${isDarkMode ? 'divide-teal-400/15' : 'divide-slate-200'} font-mono`
                        }`}
                      >
                        {gearProfile.isWeapon ? (
                          <>
                            <div className="p-3.5 sm:px-4">
                              <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Physical / Magic Damage
                              </span>
                              <div className={`text-lg font-bold mt-1 ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-700'}`}>
                                {gearProfile.physicalDamage ?? gearProfile.magicDamage}
                              </div>
                            </div>
                            <div className="p-3.5 sm:px-4">
                              <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Auto-Attack
                              </span>
                              <div className={`text-lg font-bold mt-1 ${isDarkMode ? 'text-cyan-300' : 'text-sky-700'}`}>
                                {gearProfile.autoAttack ?? '—'}
                              </div>
                            </div>
                            <div className="p-3.5 sm:px-4">
                              <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Weapon Delay
                              </span>
                              <div className={`text-lg font-bold mt-1 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                {gearProfile.delaySeconds ? `${gearProfile.delaySeconds}s` : '—'}
                              </div>
                            </div>
                          </>
                        ) : gearProfile.isShield ? (
                          <>
                            <div className="p-3.5 sm:px-4">
                              <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Block Strength
                              </span>
                              <div className={`text-lg font-bold mt-1 ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-700'}`}>
                                {gearProfile.blockStrength ?? '—'}
                              </div>
                            </div>
                            <div className="p-3.5 sm:px-4">
                              <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Block Rate
                              </span>
                              <div className={`text-lg font-bold mt-1 ${isDarkMode ? 'text-cyan-300' : 'text-sky-700'}`}>
                                {gearProfile.blockRate ?? '—'}
                              </div>
                            </div>
                            {(gearProfile.defense ?? 0) > 0 || (gearProfile.magicDefense ?? 0) > 0 ? (
                              <div className="p-3.5 sm:px-4">
                                <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Def / Magic Def
                                </span>
                                <div className={`text-lg font-bold mt-1 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                  {gearProfile.defense ?? 0} / {gearProfile.magicDefense ?? 0}
                                </div>
                              </div>
                            ) : (
                              <div className="p-3.5 sm:px-4">
                                <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Materia Sockets
                                </span>
                                <div className="flex items-center gap-1.5 mt-1.5">
                                  {gearProfile.materiaSlots > 0 ? (
                                    <>
                                      <div className="flex items-center gap-1">
                                        {Array.from({ length: gearProfile.materiaSlots }).map((_, idx) => (
                                          <span
                                            key={idx}
                                            className="w-3 h-3 rounded-full border border-cyan-400 bg-cyan-500/20 shadow-[0_0_6px_rgba(34,211,238,0.4)] inline-block"
                                          />
                                        ))}
                                      </div>
                                      <span className={`text-xs font-bold ${isDarkMode ? 'text-cyan-300' : 'text-sky-700'}`}>
                                        {gearProfile.materiaSlots} {gearProfile.canPentameld ? '(Pentameld)' : 'Sockets'}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-xs text-slate-400">0 Sockets</span>
                                  )}
                                </div>
                              </div>
                            )}
                          </>
                        ) : gearProfile.isAccessory || ((gearProfile.defense ?? 0) === 0 && (gearProfile.magicDefense ?? 0) === 0) ? (
                          <div className="flex items-center justify-between gap-3">
                            <span className={`text-[10px] font-sans uppercase tracking-wider font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                              Materia Capacity
                            </span>
                            <div className="flex items-center gap-2">
                              {gearProfile.materiaSlots > 0 ? (
                                <>
                                  <div className="flex items-center gap-1.5">
                                    {Array.from({ length: gearProfile.materiaSlots }).map((_, idx) => (
                                      <span
                                        key={idx}
                                        className="w-3 h-3 rounded-full border border-cyan-400 bg-cyan-500/20 shadow-[0_0_6px_rgba(34,211,238,0.4)] inline-block"
                                      />
                                    ))}
                                  </div>
                                  <span className={`text-xs font-bold ${isDarkMode ? 'text-cyan-300' : 'text-sky-700'}`}>
                                    {gearProfile.materiaSlots} {gearProfile.canPentameld ? '(Pentameld)' : 'Guaranteed Sockets'}
                                  </span>
                                </>
                              ) : (
                                <span className="text-xs text-slate-400">0 Sockets</span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="p-3.5 sm:px-4">
                              <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Defense
                              </span>
                              <div className={`text-lg font-bold mt-1 ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-700'}`}>
                                {gearProfile.defense ?? 0}
                              </div>
                            </div>
                            <div className="p-3.5 sm:px-4">
                              <span className={`text-[10px] font-sans font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Magic Defense
                              </span>
                              <div className={`text-lg font-bold mt-1 ${isDarkMode ? 'text-cyan-300' : 'text-sky-700'}`}>
                                {gearProfile.magicDefense ?? 0}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Panel 2: Equipment Attribute Bonuses */}
                  {!gearProfile.isSoulCrystal &&
                    (gearProfile.primaryStats.length > 0 || gearProfile.secondaryStats.length > 0) && (() => {
                      const combinedStats = [...gearProfile.primaryStats, ...gearProfile.secondaryStats];
                      const dividerBorderClass = isDarkMode ? 'border-teal-400/15' : 'border-slate-200';
                      const useDivideX = combinedStats.length <= 4;
                      return (
                        <div className={`${recessedPanelClass} overflow-hidden`}>
                          <div className={`${recessedPanelHeaderClass} flex items-center justify-between gap-2`}>
                            <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300' : 'text-sky-900'}`}>
                              Equipment Attribute Bonuses
                            </span>
                            <span className={`text-[10.5px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                              {combinedStats.length} {combinedStats.length === 1 ? 'Stat' : 'Stats'}
                            </span>
                          </div>
                          <div className="p-4">
                            <div
                              className={`grid grid-cols-2 sm:grid-cols-4 gap-y-2 sm:gap-x-0 font-mono ${
                                useDivideX
                                  ? `sm:divide-x ${isDarkMode ? 'sm:divide-teal-400/15' : 'sm:divide-slate-200'}`
                                  : ''
                              }`}
                            >
                              {combinedStats.map((stat, idx) => {
                                const mobileColClass =
                                  idx % 2 === 0
                                    ? 'pr-4'
                                    : `pl-4 border-l ${dividerBorderClass}`;
                                const desktopColIdx = idx % 4;
                                const isLastInRowOrList = desktopColIdx === 3 || idx === combinedStats.length - 1;
                                const desktopPadClass =
                                  desktopColIdx === 0
                                    ? 'sm:pl-0 sm:pr-5 sm:border-l-0'
                                    : isLastInRowOrList
                                    ? 'sm:pl-5 sm:pr-0'
                                    : 'sm:px-5';
                                const desktopBorderClass = !useDivideX
                                  ? desktopColIdx === 0
                                    ? 'sm:border-l-0'
                                    : `sm:border-l ${dividerBorderClass}`
                                  : '';
                                return (
                                  <div
                                    key={stat.name}
                                    className={`flex items-center justify-between gap-2 py-0.5 min-w-0 ${mobileColClass} ${desktopPadClass} ${desktopBorderClass}`}
                                  >
                                    <span className={`text-xs font-sans font-medium truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                      {stat.name}
                                    </span>
                                    <span
                                      className={`text-xs font-bold shrink-0 ${
                                        stat.isPrimary
                                          ? isDarkMode ? 'text-cyan-300' : 'text-sky-700'
                                          : isDarkMode ? 'text-[#E5C358]' : 'text-amber-700'
                                      }`}
                                    >
                                      +{stat.value}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                  {/* Panel 3: Materia Slots with Glowing Circular Socket Rings */}
                  {!gearProfile.isSoulCrystal &&
                    (() => {
                      const rawMeldedList: any[] = Array.isArray(inventorySlot?.meldedMateria)
                        ? inventorySlot.meldedMateria
                        : Array.isArray((currentItem as any)?.meldedMateria)
                        ? (currentItem as any).meldedMateria
                        : [];
                      if (gearProfile.materiaSlots <= 0 && rawMeldedList.length === 0) {
                        return null;
                      }
                      const totalSocketCount = Math.max(gearProfile.materiaSlots, rawMeldedList.length);
                      return (
                        <div className={`${recessedPanelClass} overflow-hidden`}>
                          <div className={`${recessedPanelHeaderClass} flex flex-wrap items-center justify-between gap-2`}>
                            <span
                              className={`text-xs font-bold uppercase tracking-wider ${
                                isDarkMode ? 'text-cyan-300' : 'text-sky-900'
                              }`}
                            >
                              Materia Slots
                            </span>
                            <span
                              className={`text-[11px] font-mono font-semibold ${
                                isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                              }`}
                            >
                              {gearProfile.materiaSlots}{' '}
                              {gearProfile.materiaSlots === 1 ? 'Guaranteed Slot' : 'Guaranteed Slots'}
                              {gearProfile.canPentameld ? ' · Pentameld Permitted' : ''}
                            </span>
                          </div>
                          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {Array.from({ length: totalSocketCount }).map((_, slotIdx) => {
                              const rawM = rawMeldedList[slotIdx];
                              const resolvedM = rawM ? resolveMateriaInfo(rawM) : null;
                              const isOvermeld = slotIdx >= gearProfile.materiaSlots;
                              if (rawM) {
                                const mName = resolvedM?.name || rawM.name || 'Melded Materia';
                                const mVal = resolvedM?.value ?? rawM.value ?? 0;
                                const mStat = resolvedM?.stat || rawM.stat || 'Substat';
                                const mStyle = resolvedM?.colorClass;
                                const cachedMateriaMeta = getCachedItemIconAndIdByName(mName);
                                const materiaIconUrl = cachedMateriaMeta?.iconUrl || rawM.icon || '';
                                const materiaItemId = cachedMateriaMeta?.itemId || rawM.itemId || rawM.id;
                                const ringBorderClass = mStyle?.border || 'border-cyan-400/60';
                                const ringGlowClass = mStyle?.glow || 'shadow-[0_0_10px_rgba(34,211,238,0.4)]';
                                const orbBgClass = mStyle?.bg || 'bg-cyan-500';
                                const pillTextClass = isDarkMode
                                  ? mStyle?.text || 'text-cyan-300'
                                  : 'text-slate-800';
                                return (
                                  <div
                                    key={slotIdx}
                                    className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2.5 ${
                                      isDarkMode
                                        ? 'border-teal-400/15 bg-[#0E1824]/90'
                                        : 'border-slate-200 bg-white'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      {/* Glowing Circular Melded Materia Socket Ring */}
                                      <div
                                        className={`relative w-8 h-8 rounded-full border-2 ${ringBorderClass} ${ringGlowClass} flex items-center justify-center shrink-0 overflow-hidden ${
                                          isDarkMode ? 'bg-[#101C28]' : 'bg-slate-100'
                                        }`}
                                      >
                                        {materiaIconUrl ? (
                                          <FFXIVItemIcon
                                            icon={materiaIconUrl}
                                            name={mName}
                                            itemId={materiaItemId}
                                            category="Materia & Catalyst"
                                            showHQBadge={false}
                                            flush
                                            sizeClassName="w-5 h-5"
                                            roundedClassName="rounded-full"
                                          />
                                        ) : (
                                          <span
                                            className={`w-4 h-4 rounded-full ${orbBgClass} ring-2 ring-white/25 shadow-inner`}
                                            aria-hidden="true"
                                          />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <span className={`text-xs font-semibold truncate ${pillTextClass}`}>
                                            {mName}
                                          </span>
                                          {isOvermeld && (
                                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-rose-500/15 border border-rose-400/40 text-rose-300 shrink-0">
                                              Overmeld
                                            </span>
                                          )}
                                        </div>
                                        {mVal > 0 && (
                                          <span
                                            className={`text-[11px] font-mono font-bold block ${
                                              isDarkMode ? 'text-[#E5C358]' : 'text-amber-700'
                                            }`}
                                          >
                                            +{mVal} {mStat}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <span className={`text-[10px] font-mono shrink-0 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                                      Slot {slotIdx + 1}
                                    </span>
                                  </div>
                                );
                              }
                              return (
                                <div
                                  key={slotIdx}
                                  className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2.5 ${
                                    isDarkMode
                                      ? 'border-teal-400/15 bg-[#0E1824]/85 text-slate-300'
                                      : 'border-slate-200 bg-white text-slate-600'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    {/* Glowing Circular Empty Socket Ring */}
                                    <span
                                      aria-hidden="true"
                                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                        isDarkMode
                                          ? 'border-cyan-400/70 bg-cyan-950/35 shadow-[0_0_12px_rgba(34,211,238,0.28),inset_0_0_8px_rgba(34,211,238,0.18)]'
                                          : 'border-sky-400 bg-sky-50 shadow-[0_0_8px_rgba(14,165,233,0.2)]'
                                      }`}
                                    >
                                      <span
                                        className={`w-3.5 h-3.5 rounded-full border border-dashed ${
                                          isDarkMode ? 'border-cyan-300/75' : 'border-sky-500/80'
                                        }`}
                                      />
                                    </span>
                                    <span className="text-xs font-medium truncate">
                                      Empty Slot — Ready to meld
                                    </span>
                                  </div>
                                  <span className={`text-[10px] font-mono shrink-0 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                                    Slot {slotIdx + 1}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                </div>
              )}

              {/* 1C. CONSUMABLE MEAL / POTION / MANUAL STAT BONUSES */}
              {consumableProfile && (
                <div
                  className={`${recessedPanelClass} overflow-hidden`}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  <div className={`${recessedPanelHeaderClass} flex items-center justify-between gap-2`}>
                    <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-emerald-300' : 'text-emerald-900'}`}>
                      {consumableProfile.buffType} Effects
                    </span>
                    <span className={`text-xs font-mono font-semibold ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-800'}`}>
                      Duration: {consumableProfile.duration}
                      {consumableProfile.recastTime ? ` · Recast: ${consumableProfile.recastTime}` : ''}
                    </span>
                  </div>
                  <div className={`p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono`}>
                    {consumableProfile.effects.map((eff, idx) => (
                      <div key={idx}>
                        <span className={`text-[10px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {eff.label}
                        </span>
                        <span className={`text-xs font-bold mt-0.5 block ${isDarkMode ? 'text-cyan-300' : 'text-emerald-800'}`}>
                          {eff.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 1D. COFFER CONTENTS (SELECT 1 ON USE / FULL SET) */}
              {isCofferItem && (isCofferLoading || (cofferData && cofferData.items.length > 0)) && (
                <div className={`${recessedPanelClass} p-4 space-y-3`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-amber-300' : 'text-amber-800'}`}>
                        {cofferData?.isSelectOne === false
                          ? 'Coffer Contents (Full Set on Use)'
                          : 'Coffer Contents (Select 1 on Use)'}
                      </span>
                    </div>
                    <span className={`text-[11px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {isCofferLoading
                        ? 'Resolving rewards…'
                        : `${cofferData?.items.length || 0} ${cofferData?.items.length === 1 ? 'item' : 'choices'}`}
                    </span>
                  </div>

                  {isCofferLoading ? (
                    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2 py-1`}>
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-12 rounded-lg animate-pulse ${
                            isDarkMode ? 'bg-white/[0.04]' : 'bg-slate-100'
                          }`}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {(cofferData?.items || []).map((reward: CofferRewardItem) => {
                        const rewardFFXIV = cofferRewardToFFXIVItem(reward);
                        const baseRewardId = normalizeUniversalisItemId(reward.id);
                        const normalizedRewardName = reward.name.trim().toLowerCase();
                        const matchingSlots = inventory.filter(
                          (s) =>
                            normalizeUniversalisItemId(s.itemId) === baseRewardId ||
                            (s.item?.name || '').trim().toLowerCase() === normalizedRewardName
                        );
                        const ownedPrimarySlot =
                          matchingSlots.find((s) => s.location === 'equipped') ||
                          matchingSlots.find((s) => s.location === 'armory_chest') ||
                          matchingSlots.find((s) => s.location === 'glamour_dresser') ||
                          matchingSlots[0] ||
                          null;
                        const rewardLocations =
                          matchingSlots.length > 0
                            ? getItemLocations(matchingSlots, matchingSlots[0].itemId, reward.name)
                            : [];
                        const isOwned = rewardLocations.length > 0;
                        const ownedTitle = isOwned
                          ? `Owned in: ${rewardLocations.map((l) => `${l.label} (${l.quantity})`).join(', ')}`
                          : '';

                        const previewSlot: InventorySlot = ownedPrimarySlot
                          ? {
                              ...ownedPrimarySlot,
                              item: {
                                ...rewardFFXIV,
                                ...ownedPrimarySlot.item,
                                actualStats: ownedPrimarySlot.item?.actualStats || rewardFFXIV.actualStats,
                                classJobCategory:
                                  ownedPrimarySlot.item?.classJobCategory || rewardFFXIV.classJobCategory,
                                uiCategory: ownedPrimarySlot.item?.uiCategory || rewardFFXIV.uiCategory,
                                icon:
                                  ownedPrimarySlot.item?.icon &&
                                  !isGenericPlaceholderIcon(ownedPrimarySlot.item.icon)
                                    ? ownedPrimarySlot.item.icon
                                    : rewardFFXIV.icon,
                              },
                            }
                          : {
                              id: `coffer-reward-preview-${currentItem.id}-${reward.id}`,
                              itemId: reward.id,
                              item: rewardFFXIV,
                              quantity: 1,
                              isHQ: false,
                              location: 'inventory_1',
                              lastUpdated: '',
                            };

                        return (
                          <button
                            key={reward.id}
                            type="button"
                            onMouseEnter={(e) =>
                              setHoveredLinkedItem({
                                slot: previewSlot,
                                rect: e.currentTarget.getBoundingClientRect(),
                              })
                            }
                            onMouseLeave={() => setHoveredLinkedItem(null)}
                            onClick={() => {
                              setHoveredLinkedItem(null);
                              setInspectStack((prev) => [
                                ...prev,
                                {
                                  item: rewardFFXIV,
                                  inventorySlot: ownedPrimarySlot,
                                },
                              ]);
                            }}
                            title={ownedTitle || `Click to inspect ${reward.name}`}
                            className={`group w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                              isDarkMode
                                ? 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] hover:border-cyan-400/35'
                                : 'border-slate-200/80 bg-slate-50/70 hover:bg-sky-50/80 hover:border-sky-300'
                            }`}
                          >
                            <FFXIVItemIcon
                              icon={reward.icon}
                              name={reward.name}
                              itemId={reward.id}
                              category={rewardFFXIV.category}
                              sizeClassName="w-9 h-9"
                            />
                            <div className="min-w-0 flex-1">
                              <div
                                className={`text-xs font-semibold truncate transition-colors ${
                                  isDarkMode
                                    ? 'text-slate-100 group-hover:text-cyan-200'
                                    : 'text-slate-900 group-hover:text-sky-800'
                                }`}
                              >
                                {reward.name}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono">
                                <span
                                  className={`font-bold truncate ${
                                    isDarkMode ? 'text-amber-300' : 'text-amber-700'
                                  }`}
                                >
                                  {reward.jobAbbr}
                                </span>
                                {reward.itemLevel > 1 && (
                                  <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                                    · ilvl {reward.itemLevel}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isOwned && (
                                <span
                                  title={ownedTitle}
                                  className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                    isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  <span>Owned</span>
                                </span>
                              )}
                              <ChevronRight
                                className={`w-3.5 h-3.5 transition-colors ${
                                  isDarkMode
                                    ? 'text-slate-600 group-hover:text-cyan-400'
                                    : 'text-slate-400 group-hover:text-sky-600'
                                }`}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 1E. UPGRADE / AUGMENTATION PATH (Non-Relic Upgradeable / Upgraded Gear Only) */}
              {isUpgradeEligibleGear && (() => {
                const target = gearUpgradeData?.upgradeTarget || null;
                const rawBaseSource = gearUpgradeData?.upgradedFrom || null;
                const baseSource =
                  rawBaseSource && isEquippableUpgradeBaseItem(rawBaseSource.item)
                    ? rawBaseSource
                    : null;
                if (!target && !baseSource) return null;

                const targetInteraction = target
                    ? buildLinkedTargetState({
                        reward: target.item,
                        fallbackId: target.item.id,
                        fallbackName: target.item.name,
                        fallbackIlvl: target.item.itemLevel,
                        previewPrefix: 'linked-item-preview',
                      })
                    : null;

                  const sourceInteraction = baseSource
                    ? buildLinkedTargetState({
                        reward: baseSource.item,
                        fallbackId: baseSource.item.id,
                        fallbackName: baseSource.item.name,
                        fallbackIlvl: baseSource.item.itemLevel,
                        previewPrefix: 'linked-item-preview',
                      })
                    : null;

                  const primaryMaterials = target
                    ? target.exchange.materials.filter((m) => !m.isCompanionGear)
                    : [];
                  const displayMaterials = target
                    ? primaryMaterials.length > 0
                      ? primaryMaterials
                      : target.exchange.materials
                    : [];
                  const companionMaterials = target
                    ? target.exchange.materials.filter((m) => m.isCompanionGear)
                    : [];

                  const matSummary = displayMaterials
                    .map((m) => `${m.amount}x ${m.name}`)
                    .join(' + ');
                  const npcLocParts = [
                    target?.exchange.npcName,
                    target?.exchange.location,
                  ].filter(Boolean);
                  const npcLocSummary =
                    npcLocParts.length > 0
                      ? npcLocParts.join(' — ')
                      : target?.exchange.shopName || '';

                  return (
                    <div className={`${recessedPanelClass} p-4 space-y-3`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span
                            className={`text-xs font-bold uppercase tracking-wider ${
                              isDarkMode ? 'text-emerald-300' : 'text-emerald-800'
                            }`}
                          >
                            Upgrade / Augmentation Path
                          </span>
                        </div>
                        {target && (currentItem.itemLevel || 0) > 1 && target.item.itemLevel > 1 && (
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                            }`}
                          >
                            ilvl {currentItem.itemLevel} &rarr; ilvl {target.item.itemLevel}
                          </span>
                        )}
                      </div>

                      {target && targetInteraction && (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onMouseEnter={(e) =>
                              setHoveredLinkedItem({
                                slot: targetInteraction.previewSlot,
                                rect: e.currentTarget.getBoundingClientRect(),
                              })
                            }
                            onMouseLeave={() => setHoveredLinkedItem(null)}
                            onClick={() => {
                              setHoveredLinkedItem(null);
                              setInspectStack((prev) => [
                                ...prev,
                                {
                                  item: targetInteraction.resolvedFFXIV,
                                  inventorySlot: targetInteraction.ownedPrimarySlot,
                                },
                              ]);
                            }}
                            title={
                              targetInteraction.ownedTitle ||
                              `Click to inspect upgraded variant: ${target.item.name}`
                            }
                            className={`group w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                              isDarkMode
                                ? 'border-emerald-500/20 bg-emerald-950/15 hover:bg-emerald-950/35 hover:border-cyan-400/45'
                                : 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 hover:border-sky-300'
                            }`}
                          >
                            <FFXIVItemIcon
                              icon={target.item.icon}
                              name={target.item.name}
                              itemId={target.item.id}
                              category={targetInteraction.resolvedFFXIV.category}
                              sizeClassName="w-10 h-10 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`text-sm font-bold truncate transition-colors ${
                                    isDarkMode
                                      ? 'text-slate-100 group-hover:text-cyan-200'
                                      : 'text-slate-900 group-hover:text-sky-800'
                                  }`}
                                >
                                  {target.item.name}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-[11px]">
                                {(currentItem.itemLevel || 0) > 1 && target.item.itemLevel > 1 ? (
                                  <span
                                    className={`font-mono font-semibold ${
                                      isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                                    }`}
                                  >
                                    ilvl {currentItem.itemLevel} &rarr; ilvl {target.item.itemLevel}
                                  </span>
                                ) : (
                                  <span
                                    className={`font-mono font-semibold ${
                                      isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                                    }`}
                                  >
                                    ilvl {target.item.itemLevel}
                                  </span>
                                )}
                                {(matSummary || npcLocSummary) && (
                                  <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                                    •
                                  </span>
                                )}
                                {(matSummary || npcLocSummary) && (
                                  <span className={isDarkMode ? 'text-amber-300/95' : 'text-amber-800'}>
                                    {[matSummary, npcLocSummary].filter(Boolean).join(' · ')}
                                  </span>
                                )}
                              </div>
                              {(companionMaterials.length > 0 || target.exchange.notes) && (
                                <p
                                  className={`text-[10px] mt-1 leading-snug ${
                                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                                  }`}
                                >
                                  {companionMaterials.length > 0
                                    ? `Also includes ${companionMaterials
                                        .map((m) => `${m.amount}x ${m.name}`)
                                        .join(', ')} in paired exchange`
                                    : target.exchange.notes}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {targetInteraction.isOwned && (
                                <span
                                  title={targetInteraction.ownedTitle}
                                  className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                    isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  <span>Owned</span>
                                </span>
                              )}
                              <ChevronRight
                                className={`w-4 h-4 transition-colors ${
                                  isDarkMode
                                    ? 'text-slate-500 group-hover:text-cyan-400'
                                    : 'text-slate-400 group-hover:text-sky-600'
                                }`}
                              />
                            </div>
                          </button>
                        </div>
                      )}

                      {baseSource && sourceInteraction && (
                        <button
                          type="button"
                          onMouseEnter={(e) =>
                            setHoveredLinkedItem({
                              slot: sourceInteraction.previewSlot,
                              rect: e.currentTarget.getBoundingClientRect(),
                            })
                          }
                          onMouseLeave={() => setHoveredLinkedItem(null)}
                          onClick={() => {
                            setHoveredLinkedItem(null);
                            setInspectStack((prev) => [
                              ...prev,
                              {
                                item: sourceInteraction.resolvedFFXIV,
                                inventorySlot: sourceInteraction.ownedPrimarySlot,
                              },
                            ]);
                          }}
                          title={
                            sourceInteraction.ownedTitle ||
                            `Click to inspect base item: ${baseSource.item.name}`
                          }
                          className={`group w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                            isDarkMode
                              ? 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] hover:border-cyan-400/35'
                              : 'border-slate-200/80 bg-slate-50/70 hover:bg-sky-50/80 hover:border-sky-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FFXIVItemIcon
                              icon={baseSource.item.icon}
                              name={baseSource.item.name}
                              itemId={baseSource.item.id}
                              category={sourceInteraction.resolvedFFXIV.category}
                              sizeClassName="w-7 h-7 shrink-0"
                            />
                            <div className="min-w-0 truncate text-xs">
                              <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                Upgraded From:{' '}
                              </span>
                              <span
                                className={`font-semibold transition-colors ${
                                  isDarkMode
                                    ? 'text-slate-100 group-hover:text-cyan-200'
                                    : 'text-slate-900 group-hover:text-sky-800'
                                }`}
                              >
                                {baseSource.item.name}
                              </span>
                              {baseSource.item.itemLevel > 1 && (
                                <span
                                  className={`font-mono ml-1.5 text-[11px] ${
                                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                  }`}
                                >
                                  (ilvl {baseSource.item.itemLevel})
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {sourceInteraction.isOwned && (
                              <span
                                title={sourceInteraction.ownedTitle}
                                className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                  isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                <span>Owned</span>
                              </span>
                            )}
                            <ChevronRight
                              className={`w-3.5 h-3.5 transition-colors ${
                                isDarkMode
                                  ? 'text-slate-500 group-hover:text-cyan-400'
                                  : 'text-slate-400 group-hover:text-sky-600'
                              }`}
                            />
                          </div>
                        </button>
                      )}
                    </div>
                  );
                })()}

              {/* 1F. FORGOTTEN FRAGMENT APPRAISAL OUTCOMES (BOZJA & ZADNOR LOST ACTIONS) */}
              {appraisedLostActions.length > 0 && (
                <div className={`${recessedPanelClass} p-4 space-y-3`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Swords className="w-4 h-4 text-lime-400 shrink-0" />
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          isDarkMode ? 'text-lime-300' : 'text-lime-800'
                        }`}
                      >
                        Appraises Into Lost Actions
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-mono ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {appraisedLostActions.length}{' '}
                      {appraisedLostActions.length === 1 ? 'action' : 'actions'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {appraisedLostActions.map((act) => {
                      const canInspect = Boolean(onInspectFieldAction);
                      return (
                        <button
                          key={act.id}
                          type="button"
                          disabled={!canInspect}
                          onClick={() => {
                            if (!onInspectFieldAction) return;
                            setHoveredLinkedItem(null);
                            onInspectFieldAction({ kind: 'lost', action: act });
                          }}
                          title={`Inspect Lost Action: ${act.name}`}
                          className={`group w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-lg border transition-colors ${
                            canInspect ? 'cursor-pointer' : 'cursor-default'
                          } ${
                            isDarkMode
                              ? 'border-white/[0.06] bg-white/[0.02] hover:bg-lime-950/25 hover:border-lime-400/45'
                              : 'border-slate-200/80 bg-slate-50/70 hover:bg-lime-50/80 hover:border-lime-400'
                          }`}
                        >
                          <FieldActionIcon
                            actionId={act.id}
                            name={act.name}
                            category={act.category}
                            showCornerBadge={false}
                            sizeClassName="w-8 h-8"
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-xs font-semibold truncate transition-colors ${
                                isDarkMode
                                  ? 'text-slate-100 group-hover:text-lime-200'
                                  : 'text-slate-900 group-hover:text-lime-800'
                              }`}
                            >
                              {act.name}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono">
                              <span className={isDarkMode ? 'text-lime-400/90' : 'text-lime-700'}>
                                {act.category}
                              </span>
                              <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                                · {act.subType} · Rank {act.rankRequired}+
                              </span>
                            </div>
                          </div>
                          {canInspect && (
                            <ChevronRight
                              className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                                isDarkMode
                                  ? 'text-slate-600 group-hover:text-lime-300'
                                  : 'text-slate-400 group-hover:text-lime-600'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2. POLISHED ORIGIN, RECOMMENDED ACTION & STORAGE GUIDANCE LEDGER */}
              <div className={`${recessedPanelClass} overflow-hidden`}>
                <div className={`${recessedPanelHeaderClass} flex flex-wrap items-center justify-between gap-2`}>
                  <div className="flex items-center gap-2">
                    <Compass className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-cyan-400' : 'text-sky-600'}`} />
                    <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300' : 'text-sky-900'}`}>
                      Origin, Usage &amp; Storage Guidance
                    </span>
                  </div>
                </div>

                <div
                  className={`grid grid-cols-1 ${
                    showRecommendedAction
                      ? 'md:grid-cols-2 divide-y md:divide-y-0 md:divide-x'
                      : ''
                  } ${isDarkMode ? 'divide-teal-400/15' : 'divide-slate-200'}`}
                >
                  {/* Where it came from */}
                  <div className="p-4 space-y-1.5">
                    <div className={`text-[10.5px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      Acquisition Source
                    </div>
                    {retiredItemInfo ? (
                      <div className="space-y-1 pt-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold leading-snug">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isDarkMode ? 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.45)]' : 'bg-rose-500'
                            }`}
                          />
                          <span className={isDarkMode ? 'text-rose-300' : 'text-rose-700'}>
                            {retiredItemInfo.retiredPatch === 'Legacy'
                              ? 'No Longer Obtainable (Discontinued)'
                              : `No Longer Obtainable (Retired in Patch ${retiredItemInfo.retiredPatch})`}
                          </span>
                        </div>
                        <p className={`text-xs font-medium pl-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          Originally: {retiredItemInfo.originalSource}
                        </p>
                      </div>
                    ) : (() => {
                      const baseSourceText =
                        classification.sourceOrigin ||
                        currentItem.utility?.sourceOrigin ||
                        'In-Game Inventory Asset';

                      const tradeIns = currentItem.utility?.tradeIns || [];
                      const pvpTrade = tradeIns.find((t) => {
                        const haystack = `${t.costCurrency || ''} ${t.shopName || ''} ${t.location || ''} ${t.npc || ''}`.toLowerCase();
                        return (
                          haystack.includes('wolf mark') ||
                          haystack.includes('trophy crystal') ||
                          haystack.includes('commendation crystal') ||
                          haystack.includes("wolves' den")
                        );
                      });

                      let rawSourceText = baseSourceText;
                      const isGenericOrPvpFallback =
                        !baseSourceText ||
                        baseSourceText === 'Duty / Combat Equipment' ||
                        baseSourceText === 'Crafted / Wearable Equipment' ||
                        baseSourceText === 'Dungeon / Raid / Trial Drop' ||
                        baseSourceText === 'In-Game Inventory Asset' ||
                        baseSourceText.startsWith('PvP Vendor');

                      if (pvpTrade && isGenericOrPvpFallback) {
                        const haystack = `${pvpTrade.costCurrency || ''} ${pvpTrade.shopName || ''} ${pvpTrade.location || ''}`.toLowerCase();
                        const currencyLabel = haystack.includes('commendation crystal')
                          ? 'Commendation Crystals'
                          : haystack.includes('trophy crystal')
                          ? 'Trophy Crystals'
                          : 'Wolf Marks';
                        const costCount = Number(pvpTrade.costsCount) || 0;
                        const costSegment =
                          costCount > 0 ? ` · ${costCount.toLocaleString()} ${currencyLabel}` : '';
                        rawSourceText = `PvP Vendor · ${currencyLabel} (Wolves' Den Pier)${costSegment}`;
                      }

                      const acquisitionSources = rawSourceText
                        .split(/\s*[·•]\s*/)
                        .map((s) => s.trim())
                        .filter(Boolean);

                      if (acquisitionSources.length <= 1) {
                        return (
                          <p className={`text-xs font-semibold leading-relaxed ${isDarkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                            {acquisitionSources[0] || rawSourceText}
                          </p>
                        );
                      }

                      return (
                        <ul className="space-y-1.5 pt-0.5">
                          {acquisitionSources.map((src, idx) => {
                            const isPrimary = idx === 0;
                            return (
                              <li
                                key={`${src}-${idx}`}
                                className="flex items-start gap-2 text-xs leading-snug"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                                    isPrimary
                                      ? isDarkMode
                                        ? 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.45)]'
                                        : 'bg-sky-500'
                                      : isDarkMode
                                      ? 'bg-slate-500'
                                      : 'bg-slate-400'
                                  }`}
                                />
                                <span
                                  className={
                                    isPrimary
                                      ? `font-semibold ${isDarkMode ? 'text-cyan-200' : 'text-sky-800'}`
                                      : `font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`
                                  }
                                >
                                  {src}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      );
                    })()}
                    {synthesizedCrafting.craftingDiscipline &&
                      synthesizedCrafting.craftingDiscipline !== 'General Utility / Non-Crafted' &&
                      synthesizedCrafting.craftingDiscipline !== 'Non-Craftable Item' &&
                      synthesizedCrafting.craftingDiscipline !== 'Non-Craftable Utility' &&
                      synthesizedCrafting.craftingDiscipline.trim().toLowerCase() !==
                        (classification.sourceBadge || '').trim().toLowerCase() && (
                        <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          Discipline: {synthesizedCrafting.craftingDiscipline}
                        </p>
                      )}
                  </div>

                  {/* Consolidated Recommended Action */}
                  {showRecommendedAction && (
                    <div className="p-4 space-y-1.5">
                      <div className={`text-[10.5px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        Recommended Action
                      </div>
                      {(() => {
                        const emDashIdx = modalRecommendedActionText.indexOf('—');
                        let actionHeader: string | null = null;
                        let actionLocations: string[] = [];

                        if (emDashIdx > 0) {
                          const rawAfterDash = modalRecommendedActionText.slice(emDashIdx + 1).trim();
                          const slashParts = rawAfterDash
                            .split(/\s+\/\s+/)
                            .map((part) => part.trim())
                            .filter(Boolean);

                          if (slashParts.length >= 2) {
                            const hasPairedVendorDash = slashParts.some((part) => part.includes('—'));
                            if (hasPairedVendorDash) {
                              const fullEntries = modalRecommendedActionText
                                .split(/\s+\/\s+/)
                                .map((part) => part.trim())
                                .filter(Boolean);
                              const prefixMatch = fullEntries[0]?.match(
                                /^(Exchange with|Exchange at|Turn in to|Appraise with)\s+(.+)$/i
                              );
                              if (prefixMatch && fullEntries.length >= 2) {
                                actionHeader = prefixMatch[1];
                                actionLocations = [prefixMatch[2].trim(), ...fullEntries.slice(1)];
                              }
                            } else {
                              const orParts = rawAfterDash
                                .split(/\s+or\s+/i)
                                .map((part) => part.trim())
                                .filter(Boolean);
                              if (
                                orParts.length >= 2 &&
                                orParts.some((part) => /\s+\/\s+/.test(part) && !/\(\s*x\s*:/i.test(part))
                              ) {
                                actionHeader = modalRecommendedActionText.slice(0, emDashIdx).trim();
                                actionLocations = orParts;
                              } else {
                                actionHeader = modalRecommendedActionText.slice(0, emDashIdx).trim();
                                actionLocations = slashParts;
                              }
                            }
                          }
                        }

                        if (!actionHeader || actionLocations.length < 2) {
                          return (
                            <p className={`text-xs font-bold leading-relaxed ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-700'}`}>
                              {modalRecommendedActionText}
                            </p>
                          );
                        }

                        return (
                          <div className="space-y-1.5">
                            <p className={`text-xs font-bold leading-snug ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-700'}`}>
                              {actionHeader}
                            </p>
                            <ul className="space-y-1">
                              {actionLocations.map((loc, idx) => (
                                <li
                                  key={`${loc}-${idx}`}
                                  className="flex items-start gap-2 text-xs leading-snug"
                                >
                                  <span
                                    aria-hidden="true"
                                    className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                                      isDarkMode ? 'bg-[#E5C358]/75' : 'bg-amber-600/75'
                                    }`}
                                  />
                                  <span
                                    className={`font-medium ${
                                      isDarkMode ? 'text-slate-200' : 'text-slate-700'
                                    }`}
                                  >
                                    {loc}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Storage Rules & Clean Inline Status Tags (never duplicates Untradable) */}
                <div
                  className={`px-4 py-3 border-t flex flex-wrap items-center justify-between gap-2.5 text-xs ${
                    isDarkMode
                      ? 'border-teal-400/15 bg-[#0F1B29]/85 text-slate-300'
                      : 'border-slate-200 bg-slate-100/60 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <Layers className={`w-3.5 h-3.5 shrink-0 ${isDarkMode ? 'text-cyan-400' : 'text-sky-600'}`} />
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Storage Rules
                    </span>
                  </div>
                  {(() => {
                    const storageInlineTags: Array<{
                      key: string;
                      label: string;
                      className: string;
                    }> = [];

                    if (classification.isArmoireEligible) {
                      storageInlineTags.push(
                        {
                          key: 'armoire',
                          label: 'Armoire Eligible',
                          className: isDarkMode ? 'text-emerald-400 font-semibold' : 'text-emerald-700 font-semibold',
                        },
                        {
                          key: 'glamour',
                          label: 'Glamour Dresser Eligible',
                          className: isDarkMode ? 'text-emerald-400 font-semibold' : 'text-emerald-700 font-semibold',
                        }
                      );
                    } else if (classification.isGlamourEligible) {
                      storageInlineTags.push(
                        {
                          key: 'glamour',
                          label: 'Glamour Dresser Eligible',
                          className: isDarkMode ? 'text-emerald-400 font-semibold' : 'text-emerald-700 font-semibold',
                        },
                        {
                          key: 'not-armoire',
                          label: 'Not Armoire Eligible',
                          className: isDarkMode ? 'text-slate-400 font-medium' : 'text-slate-500 font-medium',
                        }
                      );
                    } else if ((currentItem.name || '').toLowerCase().includes('dye')) {
                      storageInlineTags.push({
                        key: 'dye',
                        label: 'Consumable Pigment · Bags / Retainer',
                        className: isDarkMode ? 'text-slate-300 font-medium' : 'text-slate-700 font-medium',
                      });
                    } else if (classification.authenticCategory === 'Music & Orchestrion') {
                      storageInlineTags.push({
                        key: 'orchestrion',
                        label: 'Orchestrion Roll',
                        className: isDarkMode ? 'text-purple-400 font-semibold' : 'text-purple-700 font-semibold',
                      });
                    } else if (classification.authenticCategory === 'Housing & Furnishing') {
                      storageInlineTags.push({
                        key: 'housing',
                        label: 'Housing Storeroom Eligible',
                        className: isDarkMode ? 'text-emerald-400 font-semibold' : 'text-emerald-700 font-semibold',
                      });
                    } else {
                      storageInlineTags.push({
                        key: 'stack',
                        label: `Standard Stack · Max ${effectiveStackSize}`,
                        className: isDarkMode ? 'text-slate-300 font-medium' : 'text-slate-700 font-medium',
                      });
                    }

                    if (isMarketTradable) {
                      storageInlineTags.push({
                        key: 'marketable',
                        label: 'Marketable',
                        className: isDarkMode ? 'text-emerald-400 font-semibold' : 'text-emerald-700 font-semibold',
                      });
                    }

                    return (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        {storageInlineTags.map((tag, idx) => (
                          <React.Fragment key={tag.key}>
                            {idx > 0 && (
                              <span className={isDarkMode ? 'text-slate-600' : 'text-slate-400'} aria-hidden="true">
                                ·
                              </span>
                            )}
                            <span className={`whitespace-nowrap ${tag.className}`}>
                              {tag.label}
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* 3. POLISHED 3-COLUMN FOOTER LEDGER: CURRENT STOCK · VALUATION · GC EXPERT DELIVERY */}
              <div
                className={`${recessedPanelClass} overflow-hidden grid grid-cols-1 ${isSoulCrystal ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} divide-y sm:divide-y-0 sm:divide-x ${isDarkMode ? 'divide-teal-400/15' : 'divide-slate-200'} font-mono`}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {/* Col 1: Compact Stock & Location */}
                <div className="p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10.5px] font-sans font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300/90' : 'text-sky-800'}`}>
                      Current Stock
                    </span>
                    {stockRows.length >= 2 && (
                      <span
                        className={`text-[11px] font-mono font-semibold ${
                          isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                        }`}
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        Total: {totalStockCount.toLocaleString()}
                      </span>
                    )}
                  </div>
                  {stockRows.length > 0 ? (
                    <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5 themed-select-scroll">
                      {stockRows.map((entry) => (
                        <div key={entry.key} className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-xs font-sans truncate ${
                              entry.isCurrent
                                ? isDarkMode
                                  ? 'font-semibold text-slate-100'
                                  : 'font-semibold text-slate-900'
                                : isDarkMode
                                ? 'font-medium text-slate-300'
                                : 'font-medium text-slate-700'
                            }`}
                            title={entry.label}
                          >
                            {entry.label}
                          </span>
                          <span
                            className={`text-xs font-mono font-bold shrink-0 ${
                              entry.isCurrent
                                ? isDarkMode
                                  ? 'text-[#E5C358]'
                                  : 'text-amber-700'
                                : isDarkMode
                                ? 'text-slate-200'
                                : 'text-slate-800'
                            }`}
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {entry.qty.toLocaleString()}
                            {effectiveStackSize > 1 && (
                              <span className={`text-[10.5px] font-normal ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                                /{effectiveStackSize}
                              </span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-baseline justify-between">
                      <span className={`text-xs font-sans font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        0 owned (Not in storage)
                      </span>
                    </div>
                  )}
                </div>

                {/* Col 2: Market Board & NPC Value */}
                <div className="p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10.5px] font-sans font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300/90' : 'text-sky-800'}`}>
                      Valuation ({currentWorld})
                    </span>
                    {isMarketTradable && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('market')}
                        className={`text-[10.5px] font-sans font-semibold hover:underline cursor-pointer ${
                          isDarkMode ? 'text-cyan-300 hover:text-cyan-200' : 'text-sky-600 hover:text-sky-700'
                        }`}
                      >
                        Market &rarr;
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    {!isTradabilityPending && !isMarketTradable && (resolvedTradability === false || isExplicitlyUntradable) ? (
                      <span className={`text-xs font-sans font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        Market Prohibited (Bound Item)
                      </span>
                    ) : (
                      <span
                        className={`text-sm font-bold ${
                          isMarketTradable
                            ? isDarkMode
                              ? 'text-emerald-300'
                              : 'text-emerald-700'
                            : isTradabilityPending
                            ? isDarkMode
                              ? 'text-slate-300'
                              : 'text-slate-600'
                            : isDarkMode
                            ? 'text-rose-300'
                            : 'text-rose-700'
                        }`}
                      >
                        {isTradabilityPending
                          ? 'Checking status...'
                          : !isMarketTradable
                          ? 'Not on Market Board'
                          : cachedUnitMarketGil > 0
                          ? `~${(cachedUnitMarketGil * effectiveQuantity).toLocaleString()} Gil`
                          : isMarketLoading
                          ? 'Checking live listings...'
                          : 'No active listings'}
                      </span>
                    )}
                    <span className={`text-[10.5px] font-sans ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {effectiveVendorSellPrice > 0
                        ? `NPC: ${effectiveVendorSellPrice.toLocaleString()}g`
                        : 'NPC: Unsellable'}
                    </span>
                  </div>
                </div>

                {/* Col 3: Grand Company Seals / Desynthesis (hidden for Soul Crystals) */}
                {!isSoulCrystal && (
                  <div className="p-4 flex flex-col justify-between gap-2">
                    <span className={`text-[10.5px] font-sans font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300/90' : 'text-sky-800'}`}>
                      {estimatedGcSeals > 0 ? 'GC Expert Delivery' : 'Desynthesis / Salvage'}
                    </span>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      {estimatedGcSeals > 0 ? (
                        <>
                          <span className={`text-sm font-bold ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-700'}`}>
                            {estimatedGcSeals.toLocaleString()} Seals
                          </span>
                          <span className={`text-[10.5px] font-sans truncate max-w-[120px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            {synthesizedCrafting.desynthInfo ? synthesizedCrafting.desynthInfo.split(' ')[0] + ' Desynth' : 'GC Turn-in'}
                          </span>
                        </>
                      ) : (
                        <span className={`text-xs font-sans font-medium whitespace-normal break-words leading-snug ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          {synthesizedCrafting.desynthInfo ||
                            (currentItem.actualStats?.isDesynthable === false
                              ? 'Cannot Desynthesize'
                              : isMarketTradable
                              ? 'Market Board / Retainer'
                              : 'Keep for Duty / Quest')}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: QUESTS & RELICS */}
          {effectiveActiveTab === 'quests' && currentItem.utility?.quests && (
            <div className="space-y-3">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                Quests & Relic Steps Requiring this Item
              </h4>
              <div className={`divide-y ${modalDivideYClass}`}>
                {currentItem.utility.quests.map((q, idx) => (
                  <div
                    key={idx}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {q.type}
                        </span>
                        <h5 className="font-bold text-sm">{q.questName}</h5>
                      </div>

                      {q.npc && (
                        <div className={`flex items-center gap-1.5 text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                          <MapPin className="w-3.5 h-3.5 text-[#E5C358] flex-shrink-0" />
                          <span>
                            {q.npc} — {q.location}
                          </span>
                        </div>
                      )}

                      {q.notes && <p className={`text-xs mt-1 italic ${isDarkMode ? 'text-[#E0E0E6]/80' : 'text-slate-600'}`}>{q.notes}</p>}
                    </div>

                    {q.countNeeded && (
                      <div className="text-right flex-shrink-0">
                        <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Requires:</span>
                        <span className={`font-mono font-bold text-sm ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-600'}`}>
                          {q.countNeeded} pcs
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: CRAFTING RECIPES (Strictly real XIVAPI Recipe records) */}
          {effectiveActiveTab === 'crafting' && effectiveRecipes.length > 0 && (
            <div className="space-y-3">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                Crafting Recipes ({effectiveRecipes.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                {effectiveRecipes.map((c, idx) => {
                  const outputName = c.resultItemName || c.recipeName;
                  const outputTarget = buildRecipeLinkedTarget({
                    itemId: c.resultItemId,
                    name: outputName,
                    icon: c.resultItemIcon,
                  });
                  const selfBaseId = normalizeUniversalisItemId(currentItem.id);
                  const isOutputSelf =
                    (c.resultItemId && c.resultItemId === selfBaseId) ||
                    outputName.trim().toLowerCase() === currentItem.name.trim().toLowerCase();

                  return (
                    <div
                      key={c.recipeId || `${c.job}-${outputName}-${idx}`}
                      className={`pt-3.5 border-t space-y-2 ${modalDividerClass}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded font-mono ${
                            isDarkMode ? 'bg-[#C9A227]/20 text-[#E5C358]' : 'bg-amber-500/20 text-amber-700'
                          }`}
                        >
                          {c.job} Lv {c.level}
                          {c.stars ? ` ${'★'.repeat(c.stars)}` : ''}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {c.role && (
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                c.role === 'result'
                                  ? isDarkMode
                                    ? 'bg-cyan-950/60 text-cyan-300 border-cyan-500/35'
                                    : 'bg-cyan-50 text-cyan-700 border-cyan-200'
                                  : isDarkMode
                                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/35'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {c.role === 'result' ? 'Crafts Item' : 'Uses Material'}
                            </span>
                          )}
                          {c.isMasterRecipe && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                              {c.masterRecipeBook || 'Master Recipe'}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onMouseEnter={(e) =>
                          setHoveredLinkedItem({
                            slot: outputTarget.previewSlot,
                            rect: e.currentTarget.getBoundingClientRect(),
                          })
                        }
                        onMouseLeave={() => setHoveredLinkedItem(null)}
                        onClick={() => {
                          setHoveredLinkedItem(null);
                          if (isOutputSelf) {
                            setActiveTab('utility');
                            return;
                          }
                          setInspectStack((prev) => [
                            ...prev,
                            {
                              item: outputTarget.resolvedItem,
                              inventorySlot: outputTarget.ownedPrimarySlot,
                              sourceKind: 'recipe',
                              returnTab: 'crafting',
                            },
                          ]);
                        }}
                        title={
                          outputTarget.ownedTitle ||
                          (isOutputSelf ? outputName : `Click to inspect ${outputName}`)
                        }
                        className={`group w-full text-left flex items-center justify-between gap-2 px-2 py-1.5 -mx-2 rounded-lg transition-colors cursor-pointer ${
                          isDarkMode
                            ? 'hover:bg-white/[0.06]'
                            : 'hover:bg-sky-50/80'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FFXIVItemIcon
                            icon={outputTarget.resolvedItem.icon}
                            name={outputName}
                            itemId={outputTarget.resolvedItem.id}
                            category={outputTarget.resolvedItem.category}
                            sizeClassName="w-7 h-7"
                            roundedClassName="rounded-md"
                            showHQBadge={false}
                          />
                          <h5
                            className={`font-bold text-sm leading-snug truncate transition-colors ${
                              isDarkMode
                                ? 'text-[#E0E0E6] group-hover:text-cyan-200'
                                : 'text-sky-700 group-hover:text-sky-900'
                            }`}
                          >
                            {outputName}
                          </h5>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {(c.amountResult || 1) > 1 && (
                            <span
                              className={`text-xs font-mono font-bold ${
                                isDarkMode ? 'text-amber-300' : 'text-amber-700'
                              }`}
                            >
                              ×{c.amountResult} yield
                            </span>
                          )}
                          {!isOutputSelf && (
                            <ChevronRight
                              className={`w-3.5 h-3.5 transition-colors ${
                                isDarkMode
                                  ? 'text-slate-600 group-hover:text-cyan-400'
                                  : 'text-slate-400 group-hover:text-sky-600'
                              }`}
                            />
                          )}
                        </div>
                      </button>

                      {Array.isArray(c.ingredients) && c.ingredients.length > 0 ? (
                        <div className={`pt-2 border-t space-y-1 ${modalDividerClass}`}>
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider block ${
                              isDarkMode ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            Required Ingredients
                          </span>
                          <div className="space-y-0.5">
                            {c.ingredients.map((ing) => {
                              const isSelf =
                                (selfBaseId > 0 && ing.itemId === selfBaseId) ||
                                ing.name.trim().toLowerCase() === currentItem.name.trim().toLowerCase();
                              const ingTarget = buildRecipeLinkedTarget({
                                itemId: ing.itemId,
                                name: ing.name,
                                icon: ing.icon,
                              });
                              return (
                                <button
                                  key={`${ing.itemId}-${ing.name}`}
                                  type="button"
                                  onMouseEnter={(e) =>
                                    setHoveredLinkedItem({
                                      slot: ingTarget.previewSlot,
                                      rect: e.currentTarget.getBoundingClientRect(),
                                    })
                                  }
                                  onMouseLeave={() => setHoveredLinkedItem(null)}
                                  onClick={() => {
                                    setHoveredLinkedItem(null);
                                    if (isSelf) {
                                      setActiveTab('utility');
                                      return;
                                    }
                                    setInspectStack((prev) => [
                                      ...prev,
                                      {
                                        item: ingTarget.resolvedItem,
                                        inventorySlot: ingTarget.ownedPrimarySlot,
                                        sourceKind: 'recipe',
                                        returnTab: 'crafting',
                                      },
                                    ]);
                                  }}
                                  title={
                                    ingTarget.ownedTitle ||
                                    (isSelf ? ing.name : `Click to inspect ${ing.name}`)
                                  }
                                  className={`group w-full text-left flex items-center justify-between gap-2 px-1.5 py-1 -mx-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                                    isSelf
                                      ? isDarkMode
                                        ? 'text-amber-300 font-semibold hover:bg-amber-500/10'
                                        : 'text-amber-700 font-semibold hover:bg-amber-50'
                                      : isDarkMode
                                      ? 'text-slate-300 hover:bg-white/[0.06] hover:text-cyan-200'
                                      : 'text-slate-700 hover:bg-sky-50/80 hover:text-sky-900'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FFXIVItemIcon
                                      icon={ingTarget.resolvedItem.icon}
                                      name={ing.name}
                                      itemId={ingTarget.resolvedItem.id}
                                      category={ingTarget.resolvedItem.category}
                                      sizeClassName="w-5 h-5"
                                      roundedClassName="rounded"
                                      showHQBadge={false}
                                    />
                                    <span className="truncate">{ing.name}</span>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className="font-mono font-bold tabular-nums">
                                      {ing.quantity}×
                                    </span>
                                    {!isSelf && (
                                      <ChevronRight
                                        className={`w-3 h-3 transition-colors ${
                                          isDarkMode
                                            ? 'text-slate-600 group-hover:text-cyan-400'
                                            : 'text-slate-400 group-hover:text-sky-600'
                                        }`}
                                      />
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`text-xs flex justify-between pt-1.5 border-t ${modalDividerClass} ${
                            isDarkMode ? 'text-[#9494A6]' : 'text-slate-500'
                          }`}
                        >
                          <span>{c.role === 'result' ? 'Yield per synth:' : 'Uses per synth:'}</span>
                          <span className={`font-bold font-mono ${isDarkMode ? 'text-[#E5C358]' : 'text-slate-700'}`}>
                            {c.countNeeded}×
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: SHOPS & TRADE-INS */}
          {effectiveActiveTab === 'tradeins' && currentItem.utility?.tradeIns && (
            <div className="space-y-3">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                Vendor Exchanges & Token Shops
              </h4>
              <div className="space-y-2.5">
                {currentItem.utility.tradeIns.map((t, idx) => {
                  const resolveTradeInCurrency = (): string => {
                    if (t.costCurrency && t.costCurrency.trim()) {
                      return t.costCurrency.trim();
                    }
                    const locMatch = (t.location || '').match(/^Costs\s+[\d,]+\s*x?\s+(.+)$/i);
                    if (locMatch?.[1]) return locMatch[1].trim();
                    const shop = (t.shopName || '').trim();
                    const shopLower = shop.toLowerCase();
                    if (shopLower.includes('tomestone')) {
                      return shop.replace(/\s*\(IL\s*\d+\)\s*/gi, ' ').replace(/\s*exchange$/i, '').trim();
                    }
                    if (shopLower.includes('bicolor gemstone')) return 'Bicolor Gemstones';
                    if (shopLower.includes('gold saucer') || shopLower.includes('mgp')) return 'MGP';
                    if (shopLower.includes('grand company')) return 'Grand Company Seals';
                    if (shopLower.includes('wolf mark')) return 'Wolf Marks';
                    if (shopLower.includes('trophy crystal')) return 'Trophy Crystals';
                    if (shopLower.includes('scrip')) {
                      return shop.replace(/\s*exchange$/i, '').trim();
                    }
                    if (shopLower.includes('nut')) return 'Sacks of Nuts';
                    if (
                      t.rewardItem.trim().toLowerCase() !== currentItem.name.trim().toLowerCase() &&
                      (currentItem.category === 'Raid Totem & Token' ||
                        currentItem.category === 'Currency & Scrip' ||
                        currentItem.category === 'Relic Weapon Material')
                    ) {
                      return currentItem.name;
                    }
                    const infoText = `${currentItem.description || ''} ${currentItem.utility?.verdictReason || ''}`;
                    const tomoMatch = infoText.match(/Allagan Tomestones? of [A-Z][a-z]+/i);
                    if (tomoMatch?.[0]) return tomoMatch[0];
                    if (/\bBicolor Gemstones?\b/i.test(infoText)) return 'Bicolor Gemstones';
                    if (/\bMGP\b/.test(infoText)) return 'MGP';
                    if (/\bGrand Company Seals?\b/i.test(infoText)) return 'Grand Company Seals';
                    const cleanedShop = shop.replace(/\s*(?:Exchange|Shop|Vendor)$/i, '').trim();
                    if (cleanedShop && !/^(token|vendor|totem)$/i.test(cleanedShop)) {
                      return cleanedShop;
                    }
                    return 'Exchange Tokens';
                  };
                  const currencyLabel = resolveTradeInCurrency();
                  const rawLocation = (t.location || '').trim();
                  const hasLocation = Boolean(rawLocation && !/^Costs\s+/i.test(rawLocation));
                  const coordsMatches = hasLocation
                    ? rawLocation.match(/\(X:\s*[\d.]+,\s*Y:\s*[\d.]+\)/gi) || []
                    : [];
                  const zoneDisplay = hasLocation
                    ? rawLocation
                        .replace(/\s*\(X:\s*[\d.]+,\s*Y:\s*[\d.]+\)/gi, '')
                        .replace(/\s+\/\s+/g, ' / ')
                        .replace(/\s{2,}/g, ' ')
                        .trim() || 'Exchange Vendor'
                    : 'Exchange Vendor';

                  // Split "Hismena / Sundry Splendors" into NPC + Shop, while preserving dual NPC names like "Djole / Mylenie"
                  const rawNpc = (t.npc || '').trim();
                  const npcSlashMatch = rawNpc.match(/^([^/]+?)\s*\/\s*(.+)$/);
                  const shopRolePattern =
                    /\b(Sundry Splendors|Representative|Merchant|Trader|Quartermaster|Vendor|Exchange|Splendors|Attendant|Collector|Appraiser|Smith|Shop)\b/i;
                  const hasNpcShopSplit = Boolean(
                    npcSlashMatch && shopRolePattern.test(npcSlashMatch[2])
                  );
                  const npcDisplay = hasNpcShopSplit && npcSlashMatch
                    ? npcSlashMatch[1].trim()
                    : rawNpc || 'Exchange Vendor';
                  const shopFromNpc = hasNpcShopSplit && npcSlashMatch
                    ? npcSlashMatch[2].trim()
                    : '';

                  const stripCurrencyNoise = (rawShop: string): string => {
                    const cleaned = rawShop
                      .replace(
                        /\s*\([^)]*(?:allagan|tomestone|scrip|gemstone|bicolor|nut|seal|mark|crystal|mgp|coin|token|totem|feather|certificate|cluster)[^)]*\)/gi,
                        ''
                      )
                      .replace(/\s{2,}/g, ' ')
                      .trim();
                    const normShop = cleaned.toLowerCase().replace(/^allagan\s+/, '');
                    const normCurr = currencyLabel.toLowerCase().replace(/^allagan\s+/, '');
                    if (!cleaned || normShop === normCurr) return '';
                    return cleaned;
                  };

                  const cleanedShopName = stripCurrencyNoise((t.shopName || '').trim());
                  const shopLabel =
                    shopFromNpc ||
                    (cleanedShopName &&
                    cleanedShopName.toLowerCase() !== npcDisplay.toLowerCase()
                      ? cleanedShopName
                      : '');

                  const isSameAsInspectedItem =
                    t.rewardItem.trim().toLowerCase() === (currentItem.name || '').trim().toLowerCase() ||
                    t.rewardItem.trim().toLowerCase() === (t.shopName || '').trim().toLowerCase();

                  const costDisplay = (
                    <div
                      className="inline-flex items-center justify-end gap-1.5 shrink-0"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      <TradeInCurrencyIcon
                        currencyName={currencyLabel}
                        fallbackIcon={
                          currencyLabel.toLowerCase() === (currentItem.name || '').trim().toLowerCase()
                            ? currentItem.icon
                            : undefined
                        }
                      />
                      <span className={`font-mono font-bold text-xs sm:text-sm whitespace-nowrap ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-600'}`}>
                        {t.costsCount.toLocaleString()} × {currencyLabel}
                      </span>
                    </div>
                  );

                  return (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl border space-y-1.5 ${
                        isDarkMode
                          ? 'bg-[#132232]/90 border-teal-400/15 shadow-[inset_0_1px_0_rgba(45,212,191,0.06)]'
                          : 'bg-slate-50/80 border-slate-200'
                      }`}
                    >
                      {isSameAsInspectedItem ? (
                        <>
                          {/* Line 1: Zone / Location + Coordinates on left, Cost on right */}
                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <h5 className={`font-bold text-sm leading-snug ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {zoneDisplay}
                              </h5>
                              {coordsMatches.length > 0 && (
                                <>
                                  <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>·</span>
                                  <div className="inline-flex flex-wrap items-center gap-1.5">
                                    {coordsMatches.map((coord, cIdx) => (
                                      <React.Fragment key={`tradein-same-${idx}-${cIdx}`}>
                                        {cIdx > 0 && (
                                          <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>/</span>
                                        )}
                                        {renderCopyableCoordButton(coord, `tradein-same-${idx}-${cIdx}`)}
                                      </React.Fragment>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                            {costDisplay}
                          </div>

                          {/* Line 2: NPC Name & Shop Tab as inline text */}
                          <div className={`flex flex-wrap items-center gap-1.5 text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                            <Store className="w-3.5 h-3.5 text-[#E5C358] shrink-0" />
                            <span className={`font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                              {npcDisplay}
                            </span>
                            {shopLabel && (
                              <>
                                <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>·</span>
                                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                  {shopLabel}
                                </span>
                              </>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          {/* Line 1: Category & Reward Item on left, Cost aligned on right */}
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-x-4 gap-y-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              {t.category && (
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                    isDarkMode ? 'bg-[#C9A227]/20 text-[#E5C358]' : 'bg-sky-500/20 text-sky-700'
                                  }`}
                                >
                                  {t.category}
                                </span>
                              )}
                              <h5 className={`font-bold text-sm leading-snug break-words ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-800'}`}>
                                {t.rewardItem}
                              </h5>
                            </div>
                            {costDisplay}
                          </div>

                          {/* Line 2: Location (Zone / Area · Coordinates) */}
                          {(hasLocation || coordsMatches.length > 0) && (
                            <div className={`flex flex-wrap items-center gap-1.5 text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span className={`font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                                {zoneDisplay}
                              </span>
                              {coordsMatches.length > 0 && (
                                <>
                                  <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>·</span>
                                  <div className="inline-flex flex-wrap items-center gap-1.5">
                                    {coordsMatches.map((coord, cIdx) => (
                                      <React.Fragment key={`tradein-${idx}-${cIdx}`}>
                                        {cIdx > 0 && (
                                          <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>/</span>
                                        )}
                                        {renderCopyableCoordButton(coord, `tradein-${idx}-${cIdx}`)}
                                      </React.Fragment>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          )}

                          {/* Line 3: NPC Name(s) · Shop / Exchange Tab as clean inline text */}
                          <div className={`flex flex-wrap items-center gap-1.5 text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                            <Store className="w-3.5 h-3.5 text-[#E5C358] shrink-0" />
                            <span className={`font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                              {npcDisplay}
                            </span>
                            {shopLabel && (
                              <>
                                <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>·</span>
                                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                  {shopLabel}
                                </span>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4B: NPC VENDORS (GIL PURCHASE) */}
          {effectiveActiveTab === 'vendors' && effectiveVendors.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                    NPC Vendors
                  </h4>
                  {vendorPriceSummary.hasUniformPrice && vendorPriceSummary.uniformPrice > 0 && (
                    <>
                      <span aria-hidden="true" className={isDarkMode ? 'text-slate-600' : 'text-slate-300'}>·</span>
                      <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold ${isDarkMode ? 'text-[#E5C358]' : 'text-amber-600'}`}>
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                        {vendorPriceSummary.uniformPrice.toLocaleString()} Gil each
                      </span>
                    </>
                  )}
                  <span aria-hidden="true" className={isDarkMode ? 'text-slate-600' : 'text-slate-300'}>·</span>
                  <span className={`text-[11px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    {vendorSearchQuery.trim()
                      ? `${filteredVendors.length} / ${effectiveVendors.length} ${effectiveVendors.length === 1 ? 'location' : 'locations'}`
                      : `${effectiveVendors.length} ${effectiveVendors.length === 1 ? 'location' : 'locations'}`}
                  </span>
                </div>
                {effectiveVendors.length > 8 && (
                  <div className="relative w-full sm:w-56">
                    <Search
                      className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    />
                    <input
                      type="text"
                      value={vendorSearchQuery}
                      onChange={(e) => setVendorSearchQuery(e.target.value)}
                      placeholder="Filter by zone or NPC..."
                      aria-label="Filter vendors by zone or NPC"
                      className={`w-full pl-7 pr-7 py-1 text-xs rounded-lg border outline-none transition-colors ${
                        isDarkMode
                          ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)] text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/50'
                          : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-sky-500'
                      }`}
                    />
                    {vendorSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setVendorSearchQuery('')}
                        aria-label="Clear vendor filter"
                        className={`absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded transition-colors ${
                          isDarkMode
                            ? 'text-slate-400 hover:text-slate-200'
                            : 'text-slate-400 hover:text-slate-700'
                        }`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto pr-1 themed-select-scroll space-y-3">
                {groupedVendors.length === 0 ? (
                  <div
                    className={`py-6 text-center text-xs rounded-xl border ${
                      isDarkMode
                        ? 'bg-[#132232]/85 border-teal-400/15 text-slate-400'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <p>No vendors match &ldquo;{vendorSearchQuery.trim()}&rdquo;.</p>
                    <button
                      type="button"
                      onClick={() => setVendorSearchQuery('')}
                      className={`mt-1.5 font-semibold underline underline-offset-2 ${
                        isDarkMode ? 'text-cyan-400 hover:text-cyan-300' : 'text-sky-600 hover:text-sky-700'
                      }`}
                    >
                      Clear filter
                    </button>
                  </div>
                ) : (
                  groupedVendors.map((group) => (
                    <div key={group.id} className="space-y-1">
                      <div
                        className={`flex items-center justify-between gap-2 pb-1 border-b ${
                          isDarkMode ? 'border-teal-400/15' : 'border-slate-200/90'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            isDarkMode ? 'text-cyan-300/85' : 'text-sky-700'
                          }`}
                        >
                          {group.title}
                        </span>
                        <span
                          className={`text-[10px] font-mono ${
                            isDarkMode ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {group.vendors.length}
                        </span>
                      </div>
                      <div className={`divide-y ${modalDivideYClass}`}>
                        {group.vendors.map((v, idx) => {
                          const locParts = splitVendorLocationParts(v);
                          const expCode: FFXIVExpansionCode | null = getVendorZoneExpansion(locParts.zone);
                          const expBadgeClass =
                            expCode === 'DT'
                              ? isDarkMode
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                              : expCode === 'EW'
                              ? isDarkMode
                                ? 'bg-sky-500/15 text-sky-300 border-sky-500/25'
                                : 'bg-sky-50 text-sky-700 border-sky-200'
                              : expCode === 'ShB'
                              ? isDarkMode
                                ? 'bg-purple-500/15 text-purple-300 border-purple-500/25'
                                : 'bg-purple-50 text-purple-700 border-purple-200'
                              : expCode === 'SB'
                              ? isDarkMode
                                ? 'bg-rose-500/15 text-rose-300 border-rose-500/25'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                              : expCode === 'HW'
                              ? isDarkMode
                                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : isDarkMode
                              ? 'bg-slate-500/15 text-slate-300 border-slate-500/25'
                              : 'bg-slate-100 text-slate-600 border-slate-200';

                          return (
                            <div
                              key={`${v.npc}-${locParts.zone}-${locParts.coords || idx}-${idx}`}
                              className="py-2.5 first:pt-1.5 last:pb-1 flex items-center justify-between gap-4"
                            >
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                                  <h5 className={`font-bold text-sm truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {locParts.zone}
                                  </h5>
                                  {expCode && (
                                    <span
                                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 leading-none ${expBadgeClass}`}
                                    >
                                      {expCode}
                                    </span>
                                  )}
                                  {locParts.subArea && (
                                    <span className={`inline-flex items-center gap-1 text-xs font-medium min-w-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                      <span aria-hidden="true" className="shrink-0">·</span>
                                      <span className="truncate">{locParts.subArea}</span>
                                    </span>
                                  )}
                                </div>
                                <div className={`flex flex-wrap items-center gap-1.5 text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-500'}`}>
                                  <Store className="w-3.5 h-3.5 text-[#E5C358] shrink-0" />
                                  <span className={`font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                                    {v.npc}
                                  </span>
                                  {v.shopName && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                          isDarkMode ? 'bg-cyan-500/15 text-cyan-300' : 'bg-sky-500/15 text-sky-700'
                                        }`}
                                      >
                                        {v.shopName}
                                      </span>
                                    </>
                                  )}
                                  {locParts.coords && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      {renderCopyableCoordButton(
                                        locParts.coords,
                                        `vendor-${group.id}-${idx}-${locParts.coords}`
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>

                              {!vendorPriceSummary.hasUniformPrice && v.gilCost > 0 && (
                                <div className="text-right flex-shrink-0">
                                  <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-mono font-bold ${
                                    isDarkMode
                                      ? 'bg-[#E5C358]/10 border-[#E5C358]/25 text-[#E5C358]'
                                      : 'bg-amber-50 border-amber-200 text-amber-700'
                                  }`}>
                                    <Coins className="w-3 h-3 shrink-0" />
                                    {v.gilCost.toLocaleString()} Gil
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 5: MARKET BOARD / UNIVERSALIS */}
          {effectiveActiveTab === 'market' && isMarketTradable && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                  Live Market Board Price
                </h4>

                <div className="flex flex-wrap items-center gap-2">
                  {isMarketLoading && (
                    <span className={`text-xs flex items-center gap-1 animate-pulse ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                      <Clock className="w-3.5 h-3.5" /> Checking Universalis...
                    </span>
                  )}

                  {/* Compact In-Modal Scope Toggle (Home Server | Data Center | All NA) */}
                  <div
                    role="group"
                    aria-label="Inspector Market Board scope"
                    className={`inline-flex items-center p-0.5 rounded-xl border text-[11px] font-semibold ${
                      isDarkMode
                        ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)]'
                        : 'bg-slate-100 border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setModalMarketScope('home')}
                      title={`Query Market Board listings on ${homeWorld}`}
                      className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                        modalMarketScope === 'home'
                          ? isDarkMode
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                            : 'bg-white text-emerald-700 border border-emerald-300 shadow-sm'
                          : isDarkMode
                          ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                          : 'text-slate-600 hover:text-slate-900 border border-transparent'
                      }`}
                    >
                      {homeWorld}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalMarketScope('dc')}
                      title={`Query Market Board listings across ${homeDataCenter} Data Center`}
                      className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                        modalMarketScope === 'dc'
                          ? isDarkMode
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                            : 'bg-white text-amber-700 border border-amber-300 shadow-sm'
                          : isDarkMode
                          ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                          : 'text-slate-600 hover:text-slate-900 border border-transparent'
                      }`}
                    >
                      {homeDataCenter}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalMarketScope('all_na')}
                      title="Query Market Board listings across all North America Data Centers"
                      className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                        modalMarketScope === 'all_na'
                          ? isDarkMode
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                            : 'bg-white text-sky-700 border border-sky-300 shadow-sm'
                          : isDarkMode
                          ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                          : 'text-slate-600 hover:text-slate-900 border border-transparent'
                      }`}
                    >
                      <Globe className="w-3 h-3 shrink-0" />
                      <span>All NA</span>
                    </button>
                  </div>
                </div>
              </div>

              {!isMarketTradable ? (
                <div className={`py-6 border-t text-center ${modalDividerClass}`}>
                  <AlertCircle className="w-8 h-8 text-[#E5C358] mx-auto mb-2 opacity-80" />
                  <h4 className="font-bold text-sm">Market Prohibited (Untradable)</h4>
                  <p className={`text-xs max-w-md mx-auto mt-1 ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                    This item is bound to your character and cannot be sold on the Market Board. Use it for Relic progression, quests, Glamour Dresser, or Grand Company turn-ins.
                  </p>
                </div>
              ) : isMarketLoading && !marketData ? (
                <div className={`py-6 border-t text-center text-xs ${modalDividerClass} ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  Fetching live Market Board listings for {activeScopeDisplayLabel} from Universalis...
                </div>
              ) : marketData?.error ? (
                <div className={`py-6 border-t text-center ${modalDividerClass}`}>
                  <AlertCircle className="w-7 h-7 text-amber-400 mx-auto mb-2 opacity-80" />
                  <h4 className="font-bold text-sm">Live Market Data Unavailable</h4>
                  <p className={`text-xs max-w-md mx-auto mt-1 ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-500'}`}>
                    {marketData.error}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(() => {
                    const {
                      listings,
                      validHistoryDesc,
                      chartSales,
                      recentSalesTable,
                      minPrice,
                      minPriceHQ,
                      minPriceNQ,
                      minPriceQuality,
                      hasMixedListings,
                      showQualityBadges,
                      recentAvgPrice,
                      matchedAvgPrice,
                      matchedAvgQuality,
                      hqAvgPrice,
                      nqAvgPrice,
                      hqSalesCount,
                      nqSalesCount,
                      hasMixedHistory,
                      matchedHistoryCount,
                      excludedOutliers,
                      unitsForSale,
                      svgW,
                      svgH,
                      yTopLabel,
                      yMidLabel,
                      yBotLabel,
                      chartPoints,
                      linePath,
                      areaPath,
                      avgPct,
                    } = marketChartData;
                    const isMultiWorldScope = modalMarketScope !== 'home';
                    const activeHoveredPoint =
                      hoveredSaleIdx !== null && chartPoints[hoveredSaleIdx] ? chartPoints[hoveredSaleIdx] : null;

                    return (
                      <>
                        <div
                          className={`pt-4 border-t grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-0 sm:divide-x ${
                            isDarkMode ? 'sm:divide-white/10' : 'sm:divide-slate-200'
                          } ${modalDividerClass}`}
                        >
                          <div className="sm:pr-5">
                            <div className="flex items-center gap-1.5">
                              <span className={`text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Lowest Price</span>
                              {showQualityBadges && minPriceQuality && (
                                <span
                                  className={`text-[9px] font-mono font-bold uppercase ${
                                    minPriceQuality === 'HQ' ? 'text-amber-400' : 'text-cyan-400'
                                  }`}
                                >
                                  {minPriceQuality}
                                </span>
                              )}
                            </div>
                            <div className={`text-lg font-bold font-mono mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                              {minPrice > 0 ? (
                                <>
                                  {minPrice.toLocaleString()} <span className="text-xs">Gil</span>
                                </>
                              ) : (
                                <span className="text-sm text-slate-400">No Listings</span>
                              )}
                            </div>
                            {hasMixedListings && (
                              <span className={`block text-[10px] font-mono mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                {minPriceQuality === 'HQ'
                                  ? `NQ: ${minPriceNQ.toLocaleString()} Gil`
                                  : `HQ: ${minPriceHQ.toLocaleString()} Gil`}
                              </span>
                            )}
                          </div>

                          <div
                            className="sm:px-5"
                            title={
                              chartSales.length > 0
                                ? excludedOutliers > 0
                                  ? `Computed from ${matchedHistoryCount} ${matchedAvgQuality === 'HQ' ? 'HQ ' : matchedAvgQuality === 'NQ' ? 'NQ ' : ''}sales in last 15 days (${excludedOutliers} >10x median outlier${excludedOutliers === 1 ? '' : 's'} excluded)`
                                  : `Computed from ${matchedHistoryCount} recorded ${matchedAvgQuality === 'HQ' ? 'HQ ' : matchedAvgQuality === 'NQ' ? 'NQ ' : ''}sales in the last 15 days`
                                : 'Reported Universalis average price (no recent sale history available)'
                            }
                          >
                            <div className="flex items-center gap-1.5">
                              <span className={`text-xs ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Average Sale Price</span>
                              {(showQualityBadges || hasMixedHistory) && matchedAvgQuality && (
                                <span
                                  className={`text-[9px] font-mono font-bold uppercase ${
                                    matchedAvgQuality === 'HQ'
                                      ? 'text-amber-400'
                                      : matchedAvgQuality === 'NQ'
                                      ? 'text-cyan-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {matchedAvgQuality === 'ALL' ? 'HQ + NQ' : matchedAvgQuality}
                                </span>
                              )}
                            </div>
                            <div className={`text-lg font-bold font-mono mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                              {matchedAvgPrice > 0 ? (
                                <>
                                  {Math.round(matchedAvgPrice).toLocaleString()} <span className="text-xs">Gil</span>
                                </>
                              ) : (
                                <span className="text-sm text-slate-400">—</span>
                              )}
                            </div>
                            {hqAvgPrice > 0 && nqAvgPrice > 0 && (
                              <span className={`block text-[10px] font-mono mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                {matchedAvgQuality === 'HQ'
                                  ? `NQ avg: ${Math.round(nqAvgPrice).toLocaleString()} Gil`
                                  : matchedAvgQuality === 'NQ'
                                  ? `HQ avg: ${Math.round(hqAvgPrice).toLocaleString()} Gil`
                                  : `HQ: ${Math.round(hqAvgPrice).toLocaleString()} · NQ: ${Math.round(nqAvgPrice).toLocaleString()} Gil`}
                              </span>
                            )}
                          </div>

                          <div className="sm:px-5">
                            <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>Units on Market</span>
                            <div className={`text-lg font-bold font-mono mt-0.5 ${isDarkMode ? 'text-slate-100' : 'text-slate-800'}`}>
                              {unitsForSale.toLocaleString()} <span className="text-xs">items</span>
                            </div>
                          </div>

                          {(() => {
                            const isVendorBetter =
                              effectiveVendorSellPrice > 0 &&
                              minPrice > 0 &&
                              effectiveVendorSellPrice > minPrice;
                            return (
                              <div
                                className="sm:pl-5"
                                title={
                                  effectiveVendorSellPrice > 0
                                    ? isVendorBetter
                                      ? `NPC Vendor pays ${effectiveVendorSellPrice.toLocaleString()} Gil per unit, which is higher than the current Lowest Price (${minPrice.toLocaleString()} Gil).`
                                      : `Single-unit NPC vendor sell value: ${effectiveVendorSellPrice.toLocaleString()} Gil`
                                    : 'Cannot be sold to NPC vendors'
                                }
                              >
                                <span className={`text-xs block ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}`}>
                                  Vendor Sell
                                </span>
                                <div
                                  className={`text-lg font-bold font-mono mt-0.5 ${
                                    effectiveVendorSellPrice > 0
                                      ? isVendorBetter
                                        ? isDarkMode
                                          ? 'text-emerald-400'
                                          : 'text-emerald-600'
                                        : isDarkMode
                                        ? 'text-slate-100'
                                        : 'text-slate-800'
                                      : ''
                                  }`}
                                >
                                  {effectiveVendorSellPrice > 0 ? (
                                    <>
                                      {effectiveVendorSellPrice.toLocaleString()} <span className="text-xs">Gil</span>
                                    </>
                                  ) : (
                                    <span className={`text-sm font-sans font-medium ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                                      Cannot Sell
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>

                        {/* Pure SVG Recent Sale History Sparkline / Area Chart */}
                        <div
                          className={`py-4 border-t border-b ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}
                          onMouseLeave={() => setHoveredSaleIdx(null)}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2">
                              <TrendingUp className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                                Recent Sale History
                              </span>
                              <span className={`text-[11px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                (Last 15 days)
                              </span>
                            </div>
                            {chartSales.length > 0 && (
                              <div className="flex items-center gap-3 text-[10px] font-mono">
                                <span className="flex items-center gap-1 text-amber-300">
                                  <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                                  HQ{hasMixedHistory ? ` (${hqSalesCount})` : ''}
                                </span>
                                <span className="flex items-center gap-1 text-cyan-300">
                                  <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
                                  NQ{hasMixedHistory ? ` (${nqSalesCount})` : ''}
                                </span>
                                <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
                                  {hasMixedHistory ? 'Combined Avg:' : 'Avg:'}{' '}
                                  <strong className={isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}>
                                    {Math.round(recentAvgPrice).toLocaleString()} Gil
                                  </strong>
                                </span>
                              </div>
                            )}
                          </div>

                          {chartPoints.length > 0 ? (
                            <div className="relative w-full pt-1.5">
                              <div className="flex items-stretch gap-2.5">
                                {/* Left Y-Axis Tick Labels Aligned to Top, Middle, and Bottom Gridlines */}
                                <div
                                  className={`relative w-11 shrink-0 select-none text-right font-mono text-[9.5px] leading-none ${
                                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                  }`}
                                >
                                  <span className="absolute right-0 top-0 -translate-y-1/2">
                                    {formatCompactGil(yTopLabel)}
                                  </span>
                                  <span className="absolute right-0 top-1/2 -translate-y-1/2">
                                    {formatCompactGil(yMidLabel)}
                                  </span>
                                  <span className="absolute right-0 bottom-0 translate-y-1/2">
                                    {formatCompactGil(yBotLabel)}
                                  </span>
                                </div>

                                {/* Grounded Chart Area: Left Y-Axis, Crisp X-Axis Baseline, & Dashed Reference Gridlines */}
                                <div
                                  className={`relative flex-1 h-28 border-l border-b ${
                                    isDarkMode
                                      ? 'border-l-white/10 border-b-white/15'
                                      : 'border-l-slate-300 border-b-slate-300'
                                  }`}
                                >
                                  {/* Faint Horizontal Dashed Reference Gridlines (Top, Middle, Bottom) */}
                                  <div
                                    className={`pointer-events-none absolute inset-x-0 top-0 border-t border-dashed ${
                                      isDarkMode ? 'border-white/[0.06]' : 'border-slate-300/60'
                                    }`}
                                  />
                                  <div
                                    className={`pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed ${
                                      isDarkMode ? 'border-white/[0.06]' : 'border-slate-300/60'
                                    }`}
                                  />
                                  <div
                                    className={`pointer-events-none absolute inset-x-0 bottom-0 border-t border-dashed ${
                                      isDarkMode ? 'border-white/[0.06]' : 'border-slate-300/60'
                                    }`}
                                  />

                                  {/* SVG Area Fill & Sparkline */}
                                  <svg
                                    viewBox={`0 0 ${svgW} ${svgH}`}
                                    preserveAspectRatio="none"
                                    className="w-full h-full overflow-visible select-none"
                                    role="img"
                                    aria-label="Recent sale history price chart"
                                  >
                                    <defs>
                                      <linearGradient id="market-history-area-grad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
                                        <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.0" />
                                      </linearGradient>
                                    </defs>
                                    {areaPath && <path d={areaPath} fill="url(#market-history-area-grad)" />}
                                    {linePath && (
                                      <path
                                        d={linePath}
                                        fill="none"
                                        stroke="#22d3ee"
                                        strokeWidth={1.75}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        vectorEffect="non-scaling-stroke"
                                      />
                                    )}
                                  </svg>

                                  {/* Average Reference Line */}
                                  {avgPct !== null && Number.isFinite(avgPct) && (
                                    <div
                                      className="pointer-events-none absolute inset-x-0 border-t border-dashed border-emerald-400/50"
                                      style={{ top: `${avgPct}%` }}
                                    />
                                  )}

                                  {/* Hover Vertical Guide Line */}
                                  {activeHoveredPoint && (
                                    <div
                                      className="pointer-events-none absolute inset-y-0 border-l border-dashed border-cyan-400/45"
                                      style={{ left: `${activeHoveredPoint.xPct}%` }}
                                    />
                                  )}

                                  {/* Interactive Sale Data Points (Crisp Round HTML Markers) */}
                                  {chartPoints.map((pt, idx) => {
                                    const isHovered = hoveredSaleIdx === idx;
                                    const isSaleHq = Boolean(pt.sale.hq);
                                    const dotSizeClass = isHovered
                                      ? 'w-2.5 h-2.5'
                                      : chartPoints.length > 60
                                      ? 'w-1 h-1'
                                      : 'w-1.5 h-1.5';
                                    return (
                                      <button
                                        key={`${pt.sale.timestamp}-${idx}`}
                                        type="button"
                                        aria-label={`${Number(pt.sale.pricePerUnit).toLocaleString()} Gil ${isSaleHq ? 'HQ' : 'NQ'}`}
                                        onMouseEnter={() => setHoveredSaleIdx(idx)}
                                        onClick={() => setHoveredSaleIdx(idx)}
                                        className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center cursor-pointer focus:outline-none z-10"
                                        style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
                                      >
                                        {isHovered && (
                                          <span
                                            className={`absolute w-4 h-4 rounded-full ${
                                              isSaleHq ? 'bg-amber-400/25' : 'bg-cyan-400/25'
                                            }`}
                                          />
                                        )}
                                        <span
                                          className={`relative rounded-full border transition-all ${dotSizeClass} ${
                                            isSaleHq ? 'bg-amber-400' : 'bg-cyan-400'
                                          } ${isDarkMode ? 'border-[#0E1824]' : 'border-white'}`}
                                        />
                                      </button>
                                    );
                                  })}

                                  {/* Interactive Hover Tooltip */}
                                  {activeHoveredPoint && (
                                    <div
                                      className={`pointer-events-none absolute z-20 px-2.5 py-2 rounded-lg border shadow-xl text-[11px] whitespace-nowrap ${
                                        isDarkMode
                                          ? 'bg-[#0E1824]/95 border-teal-400/35 text-slate-100 shadow-[0_8px_24px_rgba(4,10,18,0.75)]'
                                          : 'bg-white/95 border-slate-300 text-slate-900 shadow-lg'
                                      }`}
                                      style={{
                                        left: `${Math.min(82, Math.max(18, activeHoveredPoint.xPct))}%`,
                                        top: `${activeHoveredPoint.yPct}%`,
                                        transform:
                                          activeHoveredPoint.yPct < 40
                                            ? 'translate(-50%, 14px)'
                                            : 'translate(-50%, calc(-100% - 10px))',
                                      }}
                                    >
                                      <div className="flex items-center gap-1.5 font-mono font-bold">
                                        <span className={isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}>
                                          {Number(activeHoveredPoint.sale.pricePerUnit).toLocaleString()} Gil
                                        </span>
                                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                                          × {Number(activeHoveredPoint.sale.quantity || 1)}
                                        </span>
                                        <span
                                          className={`px-1 py-0.2 rounded text-[9px] font-bold border ${
                                            activeHoveredPoint.sale.hq
                                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                              : isDarkMode
                                              ? 'bg-slate-800 text-slate-300 border-slate-600/50'
                                              : 'bg-slate-100 text-slate-600 border-slate-300'
                                          }`}
                                        >
                                          {activeHoveredPoint.sale.hq ? 'HQ' : 'NQ'}
                                        </span>
                                      </div>
                                      <div className={`flex items-center gap-2 mt-0.5 text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                        <span>{formatRelativeSaleTime(activeHoveredPoint.sale.timestamp)}</span>
                                        {isMultiWorldScope && activeHoveredPoint.sale.worldName && (
                                          <span className={isDarkMode ? 'text-cyan-300 font-semibold' : 'text-sky-700 font-semibold'}>
                                            · {activeHoveredPoint.sale.worldName}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Chronological X-Axis Labels Aligned Under Baseline */}
                              <div className="flex items-center justify-between pl-[54px] pt-2 text-[9px] font-mono text-slate-500">
                                <span>{formatRelativeSaleTime(chartSales[0]?.timestamp)}</span>
                                <span>{formatRelativeSaleTime(chartSales[chartSales.length - 1]?.timestamp)}</span>
                              </div>
                            </div>
                          ) : (
                            <div className={`py-4 text-center text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>
                              No recent completed sales recorded for {activeScopeDisplayLabel}.
                            </div>
                          )}
                        </div>

                        {/* Sub-Pill Toggle: Active Listings vs Recent Completed Sales */}
                        <div className="pt-1 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-baseline gap-2 min-w-0">
                              <h5 className={`text-xs font-semibold ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}`}>
                                {marketFeedTab === 'listings'
                                  ? 'Current Market Board Listings:'
                                  : 'Recent Completed Sales:'}
                              </h5>
                              {(() => {
                                const rawUpload = Number(marketData?.lastUploadTime);
                                if (!Number.isFinite(rawUpload) || rawUpload <= 0) return null;
                                const uploadMs = rawUpload > 1e12 ? rawUpload : rawUpload * 1000;
                                const exactTitle = new Date(uploadMs).toLocaleString();
                                const diffSec = Math.max(0, Math.floor((Date.now() - uploadMs) / 1000));
                                const relativeText =
                                  diffSec < 60 ? 'just now' : formatRelativeSaleTime(uploadMs);
                                return (
                                  <span
                                    title={`Last uploaded: ${exactTitle}`}
                                    className={`text-[11px] font-normal whitespace-nowrap ${
                                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                    }`}
                                  >
                                    Updated {relativeText}
                                  </span>
                                );
                              })()}
                            </div>

                            <div
                              role="group"
                              aria-label="Market Board feed view"
                              className={`inline-flex items-center p-0.5 rounded-lg border text-[11px] font-semibold ${
                                isDarkMode
                                  ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)]'
                                  : 'bg-slate-100 border-slate-200'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setMarketFeedTab('listings')}
                                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                                  marketFeedTab === 'listings'
                                    ? isDarkMode
                                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                      : 'bg-white text-sky-700 border border-sky-300 shadow-sm'
                                    : isDarkMode
                                    ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                                }`}
                              >
                                Active Listings ({listings.length})
                              </button>
                              <button
                                type="button"
                                onClick={() => setMarketFeedTab('history')}
                                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                                  marketFeedTab === 'history'
                                    ? isDarkMode
                                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                      : 'bg-white text-amber-700 border border-amber-300 shadow-sm'
                                    : isDarkMode
                                    ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                                }`}
                              >
                                Sale History ({validHistoryDesc.length})
                              </button>
                            </div>
                          </div>

                          {marketFeedTab === 'listings' ? (
                            listings.length > 0 ? (
                              <div className="max-h-72 overflow-y-auto themed-select-scroll pr-1">
                                <div className={`divide-y ${modalDivideYClass}`}>
                                  {listings.map((l: any, i: number) => (
                                    <div
                                      key={i}
                                      className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                                    >
                                      <div className="flex items-center gap-2 flex-wrap">
                                        {l.hq && <span className="px-1.5 py-0.2 rounded bg-[#C9A227]/20 text-[#E5C358] font-bold text-[10px]">HQ</span>}
                                        <span className={`font-mono font-bold ${isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}`}>{l.pricePerUnit?.toLocaleString()} Gil</span>
                                        <span className={isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}>× {l.quantity}</span>
                                        {isMultiWorldScope && l.worldName && (
                                          <span
                                            className={`px-1.5 py-0.5 rounded font-semibold text-[10px] border ${
                                              isDarkMode
                                                ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/35'
                                                : 'bg-sky-50 text-sky-700 border-sky-200'
                                            }`}
                                          >
                                            {l.worldName}
                                          </span>
                                        )}
                                      </div>
                                      <div className={isDarkMode ? 'text-[#9494A6]' : 'text-slate-400'}>
                                        Seller: <span className={isDarkMode ? 'text-[#E0E0E6]' : 'text-slate-700'}>{l.retainerName || 'Unknown Seller'}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div className={`py-4 border-t text-center text-xs ${modalDividerClass} ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                No active Market Board listings currently found for {activeScopeDisplayLabel}.
                              </div>
                            )
                          ) : recentSalesTable.length > 0 ? (
                            <div className={`border-t overflow-hidden ${modalDividerClass}`}>
                              <div className="max-h-72 overflow-y-auto themed-select-scroll">
                                <table className="w-full text-xs text-left">
                                  <thead className="sticky top-0 z-10">
                                    <tr className={`border-b text-[10px] uppercase tracking-wider ${modalDividerClass} ${isDarkMode ? 'bg-[#132232] text-slate-400' : 'bg-white text-slate-500'}`}>
                                      <th className="py-2 px-2 font-semibold">Price × Qty</th>
                                      <th className="py-2 px-2 font-semibold">Quality</th>
                                      <th className="py-2 px-2 font-semibold">World</th>
                                      <th className="py-2 px-2 font-semibold text-right">Time Ago</th>
                                    </tr>
                                  </thead>
                                  <tbody className={`divide-y ${modalDivideYClass}`}>
                                    {recentSalesTable.map((sale: any, idx: number) => (
                                      <tr key={`${sale.timestamp}-${idx}`} className={isDarkMode ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'}>
                                        <td className="py-2 px-2 font-mono font-bold whitespace-nowrap">
                                          <span className={isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}>
                                            {Number(sale.pricePerUnit).toLocaleString()} Gil
                                          </span>{' '}
                                          <span className={`font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                            × {Number(sale.quantity || 1)}
                                          </span>
                                        </td>
                                        <td className="py-2 px-2 whitespace-nowrap">
                                          {sale.hq ? (
                                            <span className="px-1.5 py-0.5 rounded bg-[#C9A227]/20 text-[#E5C358] font-bold text-[10px]">
                                              HQ
                                            </span>
                                          ) : (
                                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-600'}`}>
                                              NQ
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-2 px-2 whitespace-nowrap">
                                          {sale.worldName ? (
                                            <span
                                              className={`px-1.5 py-0.5 rounded font-semibold text-[10px] border ${
                                                isDarkMode
                                                  ? 'bg-cyan-950/70 text-cyan-300 border-cyan-500/35'
                                                  : 'bg-sky-50 text-sky-700 border-sky-200'
                                              }`}
                                            >
                                              {sale.worldName}
                                            </span>
                                          ) : (
                                            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>{homeWorld}</span>
                                          )}
                                        </td>
                                        <td className={`py-2 px-2 text-right font-mono whitespace-nowrap ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                          {formatRelativeSaleTime(sale.timestamp)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ) : (
                            <div className={`py-4 border-t text-center text-xs ${modalDividerClass} ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                              No recent completed sales recorded for {activeScopeDisplayLabel}.
                            </div>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

        </div>
        </div>
        </div>
      </div>

      {hoveredLinkedItem && (
        <ItemHoverTooltip
          slot={hoveredLinkedItem.slot}
          anchorRect={hoveredLinkedItem.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};
