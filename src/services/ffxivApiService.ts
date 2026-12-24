import { CofferContentsResult, CofferRewardItem, CraftingUtility, FFXIVItem, GearUpgradePathResult, InventorySlot, ItemCategory, StorageLocation, VendorPurchaseUtility, VerdictType } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { apiFetch, apiFetchWithTimeout, fetchWithTimeout, METADATA_FETCH_TIMEOUT_MS } from './apiConfig';
import { identifyRelicTool, identifyRelicWeapon } from '../utils/relicWeaponData';
import { cacheNpcSellPrice, classifyFFXIVItem, getAuthenticCategory, getNpcSellPrice, hasCachedNpcSellPriceEntry, isActualEquippableGear, isExplicitlyNonUniqueItem, isGenuineMateriaOrCatalyst, isNonItemQuestUnlock, isVendorUnsellableItem } from '../utils/itemClassificationHelper';
import { registerFfxivSortMeta } from '../utils/ffxivBagSorter';
import { lookupCatalogCrossReference, stripFFXIVDescriptionMarkup } from '../utils/catalogCrossReference';
import { extractGarlandActualStats, extractXivapiActualStats, isSoulCrystalItem } from '../utils/actualGearStats';
import { LEVELING_GEAR_BY_ID, findLevelingGearEntryByName } from '../data/levelingGearCatalog';
import { COMMON_FFXIV_PLACE_NAMES, PHOENIX_DOWN_STARTING_VENDORS, mergeAndSortVendors } from '../utils/vendorSortHelper';

// Fast O(1) indexed lookup maps
const ffxivDbById = new Map<number, FFXIVItem>();
const ffxivDbByName = new Map<string, FFXIVItem>();

FFXIV_DATABASE.forEach((rawItem) => {
  if (!rawItem) return;
  const isGear = isActualEquippableGear(rawItem.name, rawItem.category, rawItem.equipLevel, rawItem.description);
  const isNonUnique = isExplicitlyNonUniqueItem(rawItem.name, rawItem.id);
  const isUnsellableDb = isVendorUnsellableItem(
    rawItem.name,
    rawItem.category,
    undefined,
    undefined,
    rawItem.utility?.isUntradable || rawItem.utility?.marketBoard?.isTradable === false,
    rawItem.description
  );
  const item: FFXIVItem = {
    ...rawItem,
    itemLevel: isGear ? rawItem.itemLevel : 0,
    stackSize: !isNonUnique && (rawItem.utility?.isUnique || rawItem.category === 'Gear & Glamour') ? 1 : 999,
    utility: {
      ...rawItem.utility,
      ...(isNonUnique ? { isUnique: false } : {}),
      marketBoard: rawItem.utility?.marketBoard
        ? {
            ...rawItem.utility.marketBoard,
            vendorSellPrice: isUnsellableDb ? 0 : (rawItem.utility.marketBoard.vendorSellPrice || 0),
          }
        : undefined,
    },
  };
  if (item.id) {
    ffxivDbById.set(item.id, item);
  }
  if (item.name) {
    const key = item.name.toLowerCase().trim();
    const existing = ffxivDbByName.get(key);
    if (
      !existing ||
      (existing.category !== 'Gear & Glamour' && item.category === 'Gear & Glamour') ||
      ((existing.itemLevel || 0) <= 1 && (item.itemLevel || 0) > 1)
    ) {
      ffxivDbByName.set(key, item);
    }
  }
});

// In-memory cache for resolved FFXIV items (prevents localStorage quota errors)
const itemMemoryCache = new Map<number, FFXIVItem>();

// Clean up any legacy localStorage cache keys to immediately free up browser storage
try {
  localStorage.removeItem('ffxiv_api_item_cache_v3');
  localStorage.removeItem('ffxiv_api_item_cache_v2');
  localStorage.removeItem('ffxiv_api_item_cache');
} catch {
  // Ignore
}

function getLocalCache(): Record<number, FFXIVItem> {
  const result: Record<number, FFXIVItem> = {};
  itemMemoryCache.forEach((val, key) => {
    result[key] = val;
  });
  return result;
}

function saveToLocalCache(item: FFXIVItem) {
  if (item && item.id && item.name && !item.name.startsWith('Item #')) {
    if (itemMemoryCache.size > 3000) {
      const firstKey = itemMemoryCache.keys().next().value;
      if (firstKey !== undefined) itemMemoryCache.delete(firstKey);
    }
    itemMemoryCache.set(item.id, item);
  }
}

export function getCachedItemMetadata(itemId?: number | null): FFXIVItem | null {
  if (!itemId || itemId <= 0) return null;
  return itemMemoryCache.get(itemId) || null;
}

// Detect legacy generic placeholder icons that should never override real item icons
export function isGenericPlaceholderIcon(url?: string | null): boolean {
  if (!url || url.trim() === '') return true;
  return (
    url.includes('020000/020001.png') ||
    url.includes('020000/020801.png') ||
    url.includes('020000/020501.png') ||
    url.includes('026000/026168.png') ||
    url.includes('065000/065089.png') ||
    url.includes('065000/065088.png') ||
    url.includes('021000/021203') ||
    url.includes('21203.png') ||
    url.includes('031000/031521') ||
    url.includes('files/icons/item/26880.png')
  );
}

// Return empty string when an item does not yet have its official GarlandTools/XIVAPI icon URL
// so FFXIVItemIcon immediately fetches the exact item icon from /api/item/:id or GarlandTools
export function getSmartIconFallback(_name: string, _itemId?: number): string {
  return '';
}

// Category mapping helper
export function mapItemUICategoryToAppCategory(
  categoryInput?: string | number,
  itemName?: string,
  description?: string
): ItemCategory {
  const n = (itemName || '').toLowerCase().trim();

  if (n) {
    const authentic = getAuthenticCategory(
      itemName || '',
      typeof categoryInput === 'string' ? categoryInput : undefined,
      1,
      0,
      description
    );
    if (authentic && authentic !== 'Miscellany & Salvage') {
      return authentic;
    }
  }

  // Handle numeric Lumina ItemUICategory row IDs if passed as numbers or numeric strings
  const numCat =
    typeof categoryInput === 'number'
      ? categoryInput
      : typeof categoryInput === 'string' && /^\d+$/.test(categoryInput.trim())
      ? parseInt(categoryInput.trim(), 10)
      : NaN;
  if (!isNaN(numCat)) {
    // 94 = Orchestrion Roll
    if (numCat === 94) {
      return n.startsWith('faded copy of ') ? 'Crafting Material' : 'Music & Orchestrion';
    }
    // Housing & Furnishing: 57 Furnishing, 64..80 Construction/Roof..Wall-mounted/Rug, 82 Gardening, 95 Painting
    if (numCat === 57 || (numCat >= 64 && numCat <= 80) || numCat === 82 || numCat === 95) {
      return 'Housing & Furnishing';
    }
    // Food & Medicine: 44 Medicine, 46 Meal
    if (numCat === 44 || numCat === 46) {
      return 'Food & Tincture';
    }
    // Materia, Catalyst & Demimateria: 58 Materia, 60 Catalyst, 83 Demimateria
    if (numCat === 58 || numCat === 60 || numCat === 83) {
      return 'Materia & Catalyst';
    }
    // Crafting & Workshop parts: 45 Ingredient, 47..56 Seafood..Part, 59 Crystal, 90..93 Airship, 101..104 Submersible
    if (
      numCat === 45 ||
      (numCat >= 47 && numCat <= 56) ||
      numCat === 59 ||
      (numCat >= 90 && numCat <= 93) ||
      (numCat >= 101 && numCat <= 104)
    ) {
      return 'Crafting Material';
    }
    // Currency
    if (numCat === 100) {
      return 'Currency & Scrip';
    }
    // Miscellany, Other, Minion, Seasonal, Triple Triad
    if (numCat === 61 || numCat === 63 || numCat === 81 || numCat === 85 || numCat === 86) {
      return 'Miscellany & Salvage';
    }
    // Authentic Gear, Arms, Tools, Outfits & Facewear
    if (
      (numCat >= 1 && numCat <= 38) ||
      (numCat >= 40 && numCat <= 43) ||
      numCat === 62 ||
      numCat === 84 ||
      (numCat >= 87 && numCat <= 89) ||
      (numCat >= 96 && numCat <= 99) ||
      (numCat >= 105 && numCat <= 115)
    ) {
      return 'Gear & Glamour';
    }
  }

  const categoryName = typeof categoryInput === 'string' ? categoryInput : '';
  const cat = String(categoryName).toLowerCase();

  if (cat.includes('orchestrion') || cat === 'music & orchestrion') {
    return n.startsWith('faded copy of ') ? 'Crafting Material' : 'Music & Orchestrion';
  }
  if (cat.includes('furnishing') || cat.includes('housing') || cat.includes('tabletop') || cat.includes('wall-mounted') || cat.includes('painting')) {
    return 'Housing & Furnishing';
  }
  if (cat.includes('token') || cat.includes('catalog') || cat.includes('totem')) return 'Raid Totem & Token';
  if (cat.includes('currency') || cat.includes('scrip') || cat.includes('coin') || cat.includes('tomestone') || cat.includes('voucher')) return 'Currency & Scrip';
  if (isGenuineMateriaOrCatalyst(n, categoryInput)) return 'Materia & Catalyst';
  if (cat.includes('meal') || cat.includes('medicine') || cat.includes('potion') || cat.includes('drink')) {
    return 'Food & Tincture';
  }
  if (
    cat.includes('lumber') ||
    cat.includes('metal') ||
    cat.includes('cloth') ||
    cat.includes('leather') ||
    cat.includes('bone') ||
    cat.includes('stone') ||
    cat.includes('reagent') ||
    cat.includes('ingredient') ||
    cat.includes('part') ||
    cat.includes('material') ||
    cat.includes('seafood')
  ) {
    return 'Crafting Material';
  }

  return 'Miscellany & Salvage';
}

export function getItemRarityVisuals(
  itemName: string,
  rawRarity?: string,
  itemLevel?: number,
  isDarkMode: boolean = true
) {
  const relicInfo = identifyRelicWeapon(itemName);
  const relicToolInfo = !relicInfo ? identifyRelicTool(itemName) : null;
  let effectiveRarity = rawRarity || 'common';

  if (relicInfo || relicToolInfo) {
    effectiveRarity = 'relic';
  } else if (rawRarity === 'relic' || (itemName && (itemName.includes('Relic') || itemName.includes('Manderville') || itemName.includes('Resistance') || itemName.includes('Anima') || itemName.includes('Zodiac')))) {
    effectiveRarity = 'relic';
  }

  if (effectiveRarity === 'relic' || relicInfo || relicToolInfo) {
    const label = relicInfo
      ? relicInfo.badgeLabel
      : relicToolInfo
      ? relicToolInfo.badgeLabel
      : 'Relic Tier';
    return {
      effectiveRarity: 'relic',
      relicInfo,
      relicToolInfo,
      badgeClass: isDarkMode
        ? 'bg-fuchsia-950/80 text-fuchsia-300 border border-fuchsia-500/50 shadow-[0_0_10px_rgba(217,70,239,0.3)]'
        : 'bg-fuchsia-100 text-fuchsia-900 border border-fuchsia-300 shadow-xs',
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-fuchsia-950/25 via-[#0B101B] to-[#0B101B] border-fuchsia-500/50 hover:border-fuchsia-400 shadow-[0_0_16px_rgba(217,70,239,0.15)] hover:shadow-[0_0_24px_rgba(217,70,239,0.3)]'
        : 'bg-white border-fuchsia-300 hover:border-fuchsia-400 shadow-sm hover:shadow-md',
      label,
    };
  }

  if (effectiveRarity === 'rare') {
    return {
      effectiveRarity: 'rare',
      badgeClass: isDarkMode
        ? 'bg-blue-950/80 text-cyan-300 border border-cyan-500/40'
        : 'bg-sky-100 text-sky-800 border border-sky-200',
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-blue-950/20 via-[#0B101B] to-[#0B101B] border-blue-500/45 hover:border-cyan-400 shadow-[0_0_15px_rgba(59,130,246,0.12)]'
        : 'bg-white border-blue-200 hover:border-blue-400 shadow-sm',
      label: 'Rare',
    };
  }

  if (effectiveRarity === 'uncommon') {
    return {
      effectiveRarity: 'uncommon',
      badgeClass: isDarkMode
        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
        : 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-emerald-950/20 via-[#0B101B] to-[#0B101B] border-emerald-500/45 hover:border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.12)]'
        : 'bg-white border-emerald-200 hover:border-emerald-400 shadow-sm',
      label: 'Uncommon',
    };
  }

  return {
    effectiveRarity: 'common',
    badgeClass: isDarkMode
      ? 'bg-[#07090E] text-slate-400 border border-cyan-950/80'
      : 'bg-slate-100 text-slate-600 border border-slate-200',
    cardClass: isDarkMode
      ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-cyan-500/50 backdrop-blur-md'
      : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm',
    label: (itemLevel && itemLevel > 1) ? `ilvl ${itemLevel}` : 'Standard',
  };
}

// Map storage locations from Allagan Tools, Dalamud, or CSV
const retainerMap = new Map<string, StorageLocation>();

export interface RetainerPageMeta {
  containerId: number;
  pageKey: string;
  pageIndex: number; // 0..6
  slotOffset: number; // 0, 25, 50, 75, 100, 125, 150
}

// Explicit container ID mapping across all 7 FFXIV retainer pages (175 total slots = 7 pages × 25 slots)
export const RETAINER_PAGE_CONTAINER_MAP: Record<number, RetainerPageMeta> = {
  10000: { containerId: 10000, pageKey: 'RetainerPage1', pageIndex: 0, slotOffset: 0 },   // Slots 1–25
  10001: { containerId: 10001, pageKey: 'RetainerPage2', pageIndex: 1, slotOffset: 25 },  // Slots 26–50
  10002: { containerId: 10002, pageKey: 'RetainerPage3', pageIndex: 2, slotOffset: 50 },  // Slots 51–75
  10003: { containerId: 10003, pageKey: 'RetainerPage4', pageIndex: 3, slotOffset: 75 },  // Slots 76–100
  10004: { containerId: 10004, pageKey: 'RetainerPage5', pageIndex: 4, slotOffset: 100 }, // Slots 101–125
  10005: { containerId: 10005, pageKey: 'RetainerPage6', pageIndex: 5, slotOffset: 125 }, // Slots 126–150
  10006: { containerId: 10006, pageKey: 'RetainerPage7', pageIndex: 6, slotOffset: 150 }, // Slots 151–175
};

export const RETAINER_PAGE_NAME_MAP: Record<string, RetainerPageMeta> = {
  retainerpage1: RETAINER_PAGE_CONTAINER_MAP[10000],
  retainerpage2: RETAINER_PAGE_CONTAINER_MAP[10001],
  retainerpage3: RETAINER_PAGE_CONTAINER_MAP[10002],
  retainerpage4: RETAINER_PAGE_CONTAINER_MAP[10003],
  retainerpage5: RETAINER_PAGE_CONTAINER_MAP[10004],
  retainerpage6: RETAINER_PAGE_CONTAINER_MAP[10005],
  retainerpage7: RETAINER_PAGE_CONTAINER_MAP[10006],
};

export function getRetainerPageInfo(
  rawContainerId?: number | string,
  rawLocation?: string | number
): RetainerPageMeta | null {
  const parsedCid =
    typeof rawContainerId === 'number' && !isNaN(rawContainerId)
      ? rawContainerId
      : typeof rawContainerId === 'string' && /^\d+$/.test(rawContainerId.trim())
        ? parseInt(rawContainerId.trim(), 10)
        : NaN;

  if (!isNaN(parsedCid)) {
    if (RETAINER_PAGE_CONTAINER_MAP[parsedCid]) {
      return RETAINER_PAGE_CONTAINER_MAP[parsedCid];
    }
    if (parsedCid >= 10000 && parsedCid <= 10069) {
      const pageIdx = (parsedCid - 10000) % 7;
      return RETAINER_PAGE_CONTAINER_MAP[10000 + pageIdx];
    }
  }

  if (rawLocation !== undefined && rawLocation !== null && rawLocation !== '') {
    const locStr = String(rawLocation).trim().toLowerCase();
    if (/^\d+$/.test(locStr)) {
      const locCid = parseInt(locStr, 10);
      if (RETAINER_PAGE_CONTAINER_MAP[locCid]) {
        return RETAINER_PAGE_CONTAINER_MAP[locCid];
      }
      if (locCid >= 10000 && locCid <= 10069) {
        const pageIdx = (locCid - 10000) % 7;
        return RETAINER_PAGE_CONTAINER_MAP[10000 + pageIdx];
      }
    }
    const compact = locStr.replace(/[\s_-]+/g, '');
    if (RETAINER_PAGE_NAME_MAP[compact]) {
      return RETAINER_PAGE_NAME_MAP[compact];
    }
  }

  return null;
}

export function resolveExplicitRetainerRef(
  rawRetainerId?: string | number,
  retainerIdToLoc?: Map<string, StorageLocation>
): StorageLocation | null {
  if (rawRetainerId === undefined || rawRetainerId === null || rawRetainerId === '' || rawRetainerId === 0 || rawRetainerId === '0') {
    return null;
  }
  const key = String(rawRetainerId).trim();
  const keyLower = key.toLowerCase();
  if (!keyLower || keyLower === 'null' || keyLower === 'undefined') return null;

  if (retainerIdToLoc?.has(keyLower)) {
    return retainerIdToLoc.get(keyLower)!;
  }

  const directMatch = keyLower.match(/^retainer[\s_-]*([1-9]|10)$/);
  if (directMatch) {
    return `retainer_${directMatch[1]}` as StorageLocation;
  }

  if (/^(?:[1-9]|10)$/.test(keyLower)) {
    return `retainer_${keyLower}` as StorageLocation;
  }

  return null;
}

export interface RetainerSlotStats {
  minSlot: number;
  maxSlot: number;
  hasZeroSlot: boolean;
  pages: Set<number>;
  rawSlots: Set<number>;
  hasDuplicateRawSlot: boolean;
  minExplicitPage: number;
  hasExplicitPageZero: boolean;
}

export function normalizeRetainerSlotIndex(
  slotNum: number,
  pageInfo: RetainerPageMeta | null,
  pageNum: number | undefined,
  meta: RetainerSlotStats | undefined,
  isRetainerVisualSorted: boolean = false
): number {
  let normalizedSlot = slotNum;
  if (!meta) {
    if (!isRetainerVisualSorted && pageInfo && normalizedSlot >= 0 && normalizedSlot < 25) {
      return pageInfo.slotOffset + normalizedSlot;
    }
    return normalizedSlot;
  }

  const usesPerPageSlots =
    meta.maxSlot < 25 ||
    (!meta.hasZeroSlot && meta.minSlot >= 1 && meta.maxSlot <= 25) ||
    meta.hasDuplicateRawSlot;

  if (pageNum !== undefined && !isNaN(pageNum) && usesPerPageSlots && normalizedSlot >= 0 && normalizedSlot <= 25) {
    const pageIdx = meta.hasExplicitPageZero ? pageNum : (meta.minExplicitPage >= 1 ? pageNum - 1 : pageNum);
    if (pageIdx >= 0 && pageIdx < 7) {
      const localSlot = (!meta.hasZeroSlot && meta.maxSlot <= 25 && normalizedSlot >= 1) ? normalizedSlot - 1 : normalizedSlot;
      if (localSlot >= 0 && localSlot < 25) {
        return pageIdx * 25 + localSlot;
      }
    }
  }

  if ((!isRetainerVisualSorted || meta.hasDuplicateRawSlot) && pageInfo) {
    if (meta.maxSlot < 25 && normalizedSlot >= 0 && normalizedSlot < 25) {
      return pageInfo.slotOffset + normalizedSlot;
    }
    if (!meta.hasZeroSlot && meta.minSlot >= 1 && meta.maxSlot <= 25 && normalizedSlot >= 1 && normalizedSlot <= 25) {
      return pageInfo.slotOffset + (normalizedSlot - 1);
    }
    if (meta.hasDuplicateRawSlot && pageInfo.pageIndex >= 1 && normalizedSlot >= 0 && normalizedSlot < 25) {
      return pageInfo.slotOffset + normalizedSlot;
    }
  }

  if (!meta.hasZeroSlot && meta.minSlot >= 1 && meta.maxSlot === 175) {
    return normalizedSlot - 1;
  }

  return normalizedSlot;
}

export function parseStorageLocation(
  rawLocation?: string | number,
  slotIndex?: number,
  rawContainerId?: number | string,
  rawRetainerId?: number | string
): StorageLocation {
  // Normalize slot index if numeric
  const slot = typeof slotIndex === 'number' ? slotIndex : typeof slotIndex === 'string' ? parseInt(slotIndex, 10) : NaN;
  const hasSlot = !isNaN(slot);

  // Normalize container ID only if explicitly provided and non-empty
  const parsedRawContainerId =
    typeof rawContainerId === 'number' && !isNaN(rawContainerId)
      ? rawContainerId
      : typeof rawContainerId === 'string' && /^\d+$/.test(rawContainerId.trim())
        ? parseInt(rawContainerId.trim(), 10)
        : NaN;
  const parsedLocAsContainerId =
    isNaN(parsedRawContainerId) &&
    typeof rawLocation === 'string' &&
    /^\d+$/.test(rawLocation.trim()) &&
    parseInt(rawLocation.trim(), 10) >= 1000
      ? parseInt(rawLocation.trim(), 10)
      : NaN;
  const containerId = !isNaN(parsedRawContainerId) ? parsedRawContainerId : parsedLocAsContainerId;
  const explicitRetainerLoc = resolveExplicitRetainerRef(rawRetainerId);

  // 1. Check explicit named Container or Retainer location strings FIRST
  // (Crucial so "glamour_dresser", "armoire", "armory_chest", "saddlebag", and "retainer_1..10" are never overridden by containerId=0)
  if (rawLocation !== undefined && rawLocation !== null && rawLocation !== '') {
    const locStr = String(rawLocation).trim().toLowerCase();

    if (locStr === 'glamour_dresser' || locStr.includes('glamour') || locStr.includes('dresser') || locStr.includes('mirage') || locStr.includes('prismbox')) {
      return 'glamour_dresser';
    }
    if (locStr === 'armoire' || locStr.includes('armoire') || locStr.includes('cabinet')) {
      return 'armoire';
    }
    if (locStr === 'armory_chest' || locStr.includes('armour') || locStr.includes('armory')) {
      return 'armory_chest';
    }
    if (locStr === 'saddlebag' || locStr.includes('saddle') || locStr.includes('chocobo') || locStr.includes('csb')) {
      return 'saddlebag';
    }
    if (locStr === 'fc_chest' || locStr.includes('free company') || locStr.includes('freecompany') || locStr.includes('company chest')) {
      return 'fc_chest';
    }
    if (
      locStr === 'retainer_equipped' ||
      locStr === 'retainer equipped' ||
      locStr === 'retainer_equipped_items' ||
      locStr === 'retainerequippeditems'
    ) {
      return 'retainer_equipped';
    }
    if (locStr === 'equipped' || locStr === 'gear_equipped' || locStr.includes('currently_equipped')) {
      return 'equipped';
    }
    if (locStr === 'inventory_1' || locStr === 'inventory_2' || locStr === 'inventory_3' || locStr === 'inventory_4') {
      return locStr as StorageLocation;
    }

    // RetainerPage1..7 (10000..10006; all 7 physical pages belong to their parent retainer, slots 1..175)
    if (/^retainer[\s_-]*page[\s_-]*([1-7])$/i.test(locStr)) {
      if (explicitRetainerLoc) {
        return explicitRetainerLoc;
      }
      if (!isNaN(containerId) && containerId >= 10000 && containerId <= 10069) {
        const retainerIndex = Math.floor((containerId - 10000) / 7) + 1;
        return `retainer_${Math.min(10, Math.max(1, retainerIndex))}` as StorageLocation;
      }
      return 'retainer_1';
    }

    // Exact match for retainer_1 .. retainer_10 or "Retainer 1" .. "Retainer 10"
    const exactRetainerMatch = locStr.match(/retainer[\s_-]*([0-9]+)|^r([0-9]+)$/i);
    if (exactRetainerMatch) {
      const num = parseInt(exactRetainerMatch[1] || exactRetainerMatch[2], 10);
      if (num >= 1 && num <= 10) {
        return `retainer_${num}` as StorageLocation;
      }
    }
  }

  // 2. High-range and standard Container IDs (Dalamud / Lumina / Official FFXIV InventoryType Enums)
  if (!isNaN(containerId)) {
    // Equipped Gear (InventoryType.EquippedItems = 1000) and Retainer Equipped Gear (10007)
    if (containerId === 1000) {
      return 'equipped';
    }
    if (containerId === 10007) {
      return 'retainer_equipped';
    }
    // Saddlebag Enums: 2000 (SaddleBag0), 2001 (SaddleBag1), 2002 (PremiumSaddleBag0), 2003 (PremiumSaddleBag1), 4000..4100
    if ((containerId >= 2000 && containerId <= 2005) || (containerId >= 4000 && containerId <= 4100)) {
      return 'saddlebag';
    }
    // Armoury Chest Enums: 3200..3500 (3200 OffHand, 3201 Head, ..., 3300 Rings, 3400 SoulCrystal, 3500 MainHand)
    if (containerId >= 3200 && containerId <= 3500) {
      return 'armory_chest';
    }
    // Retainer pages 10000..10006 (RetainerPage1..7) and 10000..10069 across retainers 1..10
    if (RETAINER_PAGE_CONTAINER_MAP[containerId] || (containerId >= 10000 && containerId <= 10069)) {
      if (explicitRetainerLoc) {
        return explicitRetainerLoc;
      }
      const retainerIndex = Math.floor((containerId - 10000) / 7) + 1; // 1..10
      const locKey = `retainer_${Math.min(10, Math.max(1, retainerIndex))}` as StorageLocation;
      return locKey;
    }
    // Free Company Chest: 20000..20004
    if (containerId >= 20000 && containerId <= 20004) {
      return 'fc_chest';
    }
    // Player Inventory Bags 1..4 (InventoryType.Inventory1 = 0, Inventory2 = 1, Inventory3 = 2, Inventory4 = 3)
    if (containerId === 3) return 'inventory_4';
    if (containerId === 2) return 'inventory_3';
    if (containerId === 1) return 'inventory_2';
    if (containerId === 0) return 'inventory_1';
    if (containerId === 4) return 'inventory_4';
  }

  // 3. String & Named Container matching
  if (rawLocation !== undefined && rawLocation !== null && rawLocation !== '') {
    const locStr = String(rawLocation).trim().toLowerCase();

    // Equipped Gear keywords
    if (
      locStr === 'equipped' ||
      locStr.startsWith('equip') ||
      locStr === 'gear_equipped' ||
      locStr.includes('currently_equipped')
    ) {
      return 'equipped';
    }

    // Saddlebag keywords
    if (
      locStr.includes('saddle') ||
      locStr.includes('chocobo') ||
      locStr.includes('csb')
    ) {
      return 'saddlebag';
    }

    // Armoury Chest keywords
    if (
      locStr.includes('armour') ||
      locStr.includes('armory') ||
      locStr.includes('armory_chest') ||
      locStr.includes('armoury_chest')
    ) {
      return 'armory_chest';
    }

    // Glamour Dresser & Armoire
    if (locStr.includes('armoire') || locStr.includes('cabinet')) {
      return 'armoire';
    }
    if (locStr.includes('glamour') || locStr.includes('dresser') || locStr.includes('mirage') || locStr.includes('glam')) {
      return 'glamour_dresser';
    }

    // Free Company Chest
    if (
      locStr.includes('fc') ||
      locStr.includes('free company') ||
      locStr.includes('freecompany') ||
      locStr.includes('company chest') ||
      locStr.includes('companychest')
    ) {
      return 'fc_chest';
    }

    // Retainers 1 through 10 regex/keyword check
    const retainerMatch = locStr.match(/retainer[\s_-]*([0-9]+)|^r([0-9]+)$/i);
    if (retainerMatch) {
      const num = parseInt(retainerMatch[1] || retainerMatch[2], 10);
      if (num >= 1 && num <= 10) {
        return `retainer_${num}` as StorageLocation;
      }
    }

    if (locStr.startsWith('retainer') || locStr.includes('retainer:') || locStr.includes('retainer')) {
      if (!retainerMap.has(locStr)) {
        const nextNum = (retainerMap.size % 10) + 1;
        const nextRetainer: StorageLocation = `retainer_${nextNum}` as StorageLocation;
        retainerMap.set(locStr, nextRetainer);
      }
      return retainerMap.get(locStr) || 'retainer_1';
    }

    // Explicit Bag / Inventory Tab checks:
    // BAG 4
    if (
      locStr.includes('inventory4') ||
      locStr.includes('inventory 4') ||
      locStr.includes('inventory_4') ||
      locStr.includes('inventory-4') ||
      locStr.includes('bag4') ||
      locStr.includes('bag 4') ||
      locStr.includes('bag_4') ||
      locStr.includes('bag-4') ||
      locStr.includes('page4') ||
      locStr.includes('page 4') ||
      locStr.includes('page_4') ||
      locStr.includes('page-4') ||
      locStr.includes('tab4') ||
      locStr.includes('tab 4') ||
      locStr.includes('tab_4') ||
      locStr.includes('tab-4') ||
      locStr.includes('inv4') ||
      locStr.includes('inv 4') ||
      locStr.includes('inv_4') ||
      locStr.includes('inv-4') ||
      locStr === '4'
    ) {
      return 'inventory_4';
    }

    // BAG 3
    if (
      locStr.includes('inventory3') ||
      locStr.includes('inventory 3') ||
      locStr.includes('inventory_3') ||
      locStr.includes('inventory-3') ||
      locStr.includes('bag3') ||
      locStr.includes('bag 3') ||
      locStr.includes('bag_3') ||
      locStr.includes('bag-3') ||
      locStr.includes('page3') ||
      locStr.includes('page 3') ||
      locStr.includes('page_3') ||
      locStr.includes('page-3') ||
      locStr.includes('tab3') ||
      locStr.includes('tab 3') ||
      locStr.includes('tab_3') ||
      locStr.includes('tab-3') ||
      locStr.includes('inv3') ||
      locStr.includes('inv 3') ||
      locStr.includes('inv_3') ||
      locStr.includes('inv-3') ||
      locStr === '3'
    ) {
      return 'inventory_3';
    }

    // BAG 2
    if (
      locStr.includes('inventory2') ||
      locStr.includes('inventory 2') ||
      locStr.includes('inventory_2') ||
      locStr.includes('inventory-2') ||
      locStr.includes('bag2') ||
      locStr.includes('bag 2') ||
      locStr.includes('bag_2') ||
      locStr.includes('bag-2') ||
      locStr.includes('page2') ||
      locStr.includes('page 2') ||
      locStr.includes('page_2') ||
      locStr.includes('page-2') ||
      locStr.includes('tab2') ||
      locStr.includes('tab 2') ||
      locStr.includes('tab_2') ||
      locStr.includes('tab-2') ||
      locStr.includes('inv2') ||
      locStr.includes('inv 2') ||
      locStr.includes('inv_2') ||
      locStr.includes('inv-2') ||
      locStr === '2'
    ) {
      return 'inventory_2';
    }

    // BAG 1
    if (
      locStr.includes('inventory1') ||
      locStr.includes('inventory 1') ||
      locStr.includes('inventory_1') ||
      locStr.includes('inventory-1') ||
      locStr.includes('bag1') ||
      locStr.includes('bag 1') ||
      locStr.includes('bag_1') ||
      locStr.includes('bag-1') ||
      locStr.includes('page1') ||
      locStr.includes('page 1') ||
      locStr.includes('page_1') ||
      locStr.includes('page-1') ||
      locStr.includes('tab1') ||
      locStr.includes('tab 1') ||
      locStr.includes('tab_1') ||
      locStr.includes('tab-1') ||
      locStr.includes('inv1') ||
      locStr.includes('inv 1') ||
      locStr.includes('inv_1') ||
      locStr.includes('inv-1') ||
      locStr === '1' ||
      locStr === '0'
    ) {
      if (hasSlot) {
        if (slot >= 105) return 'inventory_4';
        if (slot >= 70) return 'inventory_3';
        if (slot >= 35) return 'inventory_2';
      }
      return 'inventory_1';
    }

    // If numeric value passed as string or number
    const num = typeof rawLocation === 'number' ? rawLocation : parseInt(locStr, 10);
    if (!isNaN(num) && String(num) === locStr) {
      if (num === 4) return 'inventory_4';
      if (num === 3) return 'inventory_3';
      if (num === 2) return 'inventory_2';
      if (num === 1 || num === 0) return 'inventory_1';
    }
  }

  // 3. Fallback to 0-indexed Dalamud ContainerId (0 = Inventory1, 1 = Inventory2, 2 = Inventory3, 3 = Inventory4)
  if (!isNaN(containerId)) {
    if (containerId === 3) return 'inventory_4';
    if (containerId === 2) return 'inventory_3';
    if (containerId === 1) return 'inventory_2';
    if (containerId === 0) return 'inventory_1';
    if (containerId === 4) return 'inventory_4';
  }

  // 4. Global Slot Disambiguation (e.g. slots 0..139 across normal inventory bags of 35 items each)
  if (hasSlot) {
    // Check global slot index (0..139 or 1..140)
    if (slot >= 105) return 'inventory_4';
    if (slot >= 70) return 'inventory_3';
    if (slot >= 35) return 'inventory_2';
    if (slot >= 0) return 'inventory_1';
  }

  return 'inventory_1';
}

// Helper to determine FFXIV expansion from Item Level
export function getExpansionFromItemLevel(ilvl: number): 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail' {
  if (ilvl <= 135) return 'A Realm Reborn';
  if (ilvl <= 275) return 'Heavensward';
  if (ilvl <= 405) return 'Stormblood';
  if (ilvl <= 535) return 'Shadowbringers';
  if (ilvl <= 665) return 'Endwalker';
  return 'Dawntrail';
}

// Master FFXIV expansion and patch version resolver
export function getExpansionAndPatchForItem(
  name: string = '',
  itemLevel: number = 1,
  equipLevel: number = 0,
  explicitPatch?: string | number
): { expansion: 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail'; patchVersion: string } {
  // 1. Relic weapon & DoH/DoL relic tool check - 100% authentic historic metadata
  const relicInfo = identifyRelicWeapon(name);
  if (relicInfo) {
    return {
      expansion: relicInfo.expansion,
      patchVersion: relicInfo.patchVersion,
    };
  }
  const relicToolInfo = identifyRelicTool(name);
  if (relicToolInfo) {
    return {
      expansion: relicToolInfo.expansion,
      patchVersion: relicToolInfo.patchVersion,
    };
  }

  const lower = (name || '').toLowerCase().trim();

  // Extract explicit item level inside coffer names like "Sophic Weapon Coffer (IL 255)"
  const cofferIlvlMatch = lower.match(/\(il\s*(\d+)\)/i);
  const effectiveItemLevel = cofferIlvlMatch
    ? Math.max(itemLevel, parseInt(cofferIlvlMatch[1], 10) || itemLevel)
    : itemLevel;

  // Expansion Keyword Identifiers
  const isShB =
    lower.includes("law's order") ||
    lower.includes("laws' order") ||
    lower.includes("blade's ") ||
    lower.includes('recollection') ||
    lower.includes('crownsblade') ||
    lower.includes('crowns blade') ||
    lower.includes("crown's blade") ||
    lower.includes('bozja') ||
    lower.includes('zadnor') ||
    lower.includes('forgotten fragment') ||
    lower.startsWith('field notes on ') ||
    lower.includes('memories of the dying') ||
    lower.includes('memory of the dying') ||
    lower.includes('timeworn artifact') ||
    lower.includes('raw emotion') ||
    lower.includes('scalepowder') ||
    lower.includes('resistance') ||
    lower.includes('gunnhildr') ||
    lower.includes('delubrum') ||
    lower.includes('dalriada') ||
    lower.includes('castrum lacus litore') ||
    lower.includes('crystarium') ||
    lower.includes('cryptlurker') ||
    lower.includes('edenchoir') ||
    lower.includes('edenmorn') ||
    lower.includes('edengrace') ||
    lower.includes('edengate') ||
    lower.includes('edenverse') ||
    lower.includes('edenpromise') ||
    lower.includes('neo-ishgardian') ||
    lower.includes('exarchic') ||
    lower.includes('shadowless') ||
    lower.includes('hades totem') ||
    lower.includes('innocence totem') ||
    lower.includes('titania totem') ||
    lower.includes('ruby totem') ||
    lower.includes('emerald totem') ||
    lower.includes('diamond totem') ||
    lower.includes('gwiber') ||
    lower.includes('allegory');

  const isEW =
    lower.includes('manderville') ||
    lower.includes('mandervillous') ||
    lower.includes('lunar envoy') ||
    lower.includes('credendum') ||
    lower.includes("radiant's") ||
    lower.includes('abyssos') ||
    lower.includes('asphodelos') ||
    lower.includes('anabaseios') ||
    lower.includes('blue feather totem') ||
    lower.includes('lynx of ') ||
    lower.includes('windswept archfiend') ||
    lower.includes('dark matter grade 8') ||
    lower.includes('causality') ||
    lower.includes('astronomy') ||
    lower.includes('comedy') ||
    lower.includes('aglaia') ||
    lower.includes('euphrosyne') ||
    lower.includes('thaleia') ||
    lower.includes('moonward') ||
    lower.includes('classical') ||
    lower.includes('rinascita') ||
    lower.includes('diadochos') ||
    lower.includes('hypostatic') ||
    lower.includes('umbral totem') ||
    lower.includes('righteous fire totem');

  const isSB =
    lower.includes('eureka') ||
    lower.includes('anemos') ||
    lower.includes('pagos') ||
    lower.includes('pyros') ||
    lower.includes('hydatos') ||
    lower.includes('physeos') ||
    lower.includes('protean crystal') ||
    lower.includes('byakko totem') ||
    lower.includes('tsukuyomi totem') ||
    lower.includes('suzaku totem') ||
    lower.includes('seiryu totem') ||
    lower.includes('shinryu totem') ||
    lower.includes('lakshmi totem') ||
    lower.includes('susano totem') ||
    lower.includes('blade of revelry') ||
    lower.includes('alphascape') ||
    lower.includes('sigmascape') ||
    lower.includes('deltascape') ||
    lower.includes('omega ') ||
    lower.includes('kamuy') ||
    lower.includes('rabanastre') ||
    lower.includes('ridorana') ||
    lower.includes('orbonne') ||
    lower.includes('scaeven') ||
    lower.includes('lost allagan') ||
    lower.includes('ryumyaku') ||
    lower.includes('mendacity') ||
    lower.includes('genesis') ||
    lower.includes('creation');

  const isHW =
    lower.includes('anima ') ||
    lower.includes('awoken') ||
    lower.includes('hyperconductive') ||
    lower.includes('reconditioned') ||
    lower.includes('sharpened') ||
    lower.endsWith(' lux') ||
    lower.includes('yafaemi') ||
    lower.includes('gordian') ||
    lower.includes('midan') ||
    lower.includes('alexandrian') ||
    lower.includes('sophic ') ||
    lower.includes('sophia totem') ||
    lower.includes('zurvan totem') ||
    lower.includes('sephirot totem') ||
    lower.includes('thordan totem') ||
    lower.includes('nidhogg totem') ||
    lower.includes('bismarck totem') ||
    lower.includes('ravana totem') ||
    lower.includes('lanner') ||
    lower.includes('singing cluster') ||
    lower.includes('crystal sand') ||
    lower.includes('umbrite') ||
    lower.includes('void ark') ||
    lower.includes('dun scaith') ||
    lower.includes('weeping city') ||
    lower.includes('shire ') ||
    lower.includes('lore') ||
    lower.includes('scripture') ||
    lower.includes('esoterics');

  const isARR =
    lower.endsWith(' zeta') ||
    lower.endsWith(' nexus') ||
    lower.endsWith(' novus') ||
    lower.endsWith(' animus') ||
    lower.endsWith(' atma') ||
    lower.endsWith(' zenith') ||
    lower.startsWith('unfinished ') ||
    lower.includes('thavnairian mist') ||
    lower.includes('alexandrite') ||
    lower.includes('trials of the braves') ||
    lower.includes('poetics') ||
    lower.includes('allagan ') ||
    lower.includes('high allagan') ||
    lower.includes('dreadwyrm') ||
    lower.includes('ironworks') ||
    lower.includes('crystal tower') ||
    lower.includes('syrcus') ||
    lower.includes('world of darkness') ||
    lower.includes('labyrinth of the ancients');

  const isDT =
    lower.includes('mnemonics') ||
    lower.includes('mathematics') ||
    lower.includes('heliometry') ||
    lower.includes('aesthetics') ||
    lower.includes('bygone brass') ||
    lower.includes('courtly lover') ||
    lower.includes('aac heavyweight') ||
    lower.includes('heavyweight ') ||
    lower.includes('historia ') ||
    lower.includes('ceremonial ') ||
    lower.includes('aac cruiserweight') ||
    lower.includes('cruiserweight ') ||
    lower.includes('babyface champion') ||
    lower.includes('quetzalli') ||
    lower.includes('dark horse champion') ||
    lower.includes('wings of resolve') ||
    lower.includes('wings of ruin') ||
    lower.includes('wings of radiance') ||
    lower.includes('wings of eternity') ||
    lower.includes('aac light-heavy') ||
    lower.includes('yuweyawata') ||
    lower.includes('mistwake') ||
    lower.includes('meso terminal') ||
    lower.includes('underkeep') ||
    lower.includes('brachyura') ||
    lower.includes('gron slate') ||
    lower.includes('gemdraught') ||
    lower.includes('make it rain campaign mmxxiv') ||
    lower.includes('make it rain campaign mmxxv') ||
    lower.includes('dark matter grade 9') ||
    lower.includes('archeo kingdom') ||
    lower.includes('neo kingdom') ||
    lower.includes("ra'kaznar") ||
    lower.includes('rroneek') ||
    lower.includes('turali') ||
    lower.includes('ponzecake') ||
    lower.includes('goldentail') ||
    lower.includes('maraging steel') ||
    lower.includes('purussaurus') ||
    lower.includes('sterling silver') ||
    effectiveItemLevel >= 690;

  const inferDawntrailPatch = (): string => {
    if (
      lower.includes('courtly lover') ||
      lower.includes('bygone brass') ||
      lower.includes('mnemonics') ||
      lower.includes('heavyweight') ||
      lower.includes('mistwake') ||
      lower.includes('rroneek au gratin') ||
      lower.includes('prune ponzecake') ||
      lower.includes('prune-packed fruitcake') ||
      lower.includes('grade 4 gemdraught') ||
      (effectiveItemLevel >= 770 && effectiveItemLevel <= 795)
    ) {
      return '7.4';
    }
    if (
      lower.includes('meso terminal') ||
      lower.includes("san d'oria") ||
      lower.includes('arkveld') ||
      (effectiveItemLevel >= 755 && effectiveItemLevel < 760)
    ) {
      return '7.3';
    }
    if (lower.includes('occult crescent') || lower.includes('phantom ')) {
      return '7.25';
    }
    if (
      lower.includes('historia ') ||
      lower.includes('ceremonial ') ||
      lower.includes('mathematics') ||
      lower.includes('cruiserweight') ||
      lower.includes('babyface champion') ||
      lower.includes('underkeep') ||
      lower.includes('grade 3 gemdraught') ||
      (effectiveItemLevel >= 740 && effectiveItemLevel <= 765)
    ) {
      return '7.2';
    }
    if (
      lower.includes('wings of radiance') ||
      lower.includes('yuweyawata') ||
      lower.includes('jeuno') ||
      lower.includes('futures rewritten') ||
      lower.includes('make it rain campaign mmxxv') ||
      (effectiveItemLevel === 725 || effectiveItemLevel === 715)
    ) {
      return '7.1';
    }
    if (
      lower.includes('archeo kingdom') ||
      lower.includes('quetzalli') ||
      lower.includes('heliometry') ||
      lower.includes('aac light-heavy') ||
      lower.includes('dark horse champion') ||
      lower.includes('grade 2 gemdraught') ||
      lower.includes('brachyura') ||
      lower.includes('gron slate') ||
      (effectiveItemLevel >= 710 && effectiveItemLevel <= 735)
    ) {
      return '7.05';
    }
    return '7.0';
  };

  // Helper: authentic itemLevel bracket beats stale/default equipLevel=1 or equipLevel=70 fallback
  const ilvlBracketRank =
    effectiveItemLevel > 665
      ? 6
      : effectiveItemLevel > 535
      ? 5
      : effectiveItemLevel > 405
      ? 4
      : effectiveItemLevel > 275
      ? 3
      : effectiveItemLevel > 135
      ? 2
      : effectiveItemLevel > 1
      ? 1
      : 0;

  // 2. Explicit patch provided (e.g. from GarlandTools / official catalog: 5.41, 5.25, 6.0, 7.05, 7.4, 2.0, 3.4)
  if (explicitPatch !== undefined && explicitPatch !== null && explicitPatch !== '') {
    const pStr = String(explicitPatch).trim();
    const pNum = parseFloat(pStr);
    if (!isNaN(pNum)) {
      // CRITICAL SANITIZATION:
      // Remote APIs (XIVAPI/GarlandTools) occasionally return 7.0 for legacy items updated in 7.0.
      // Only sanitize away from 7.0 if authentic keywords, high equipLevel (>1), or lower itemLevel (<=665) indicate an older expansion.
      if (pNum >= 7.0 && !isDT && effectiveItemLevel <= 665) {
        if (isShB || (equipLevel >= 71 && equipLevel <= 80 && ilvlBracketRank <= 4) || (effectiveItemLevel > 405 && effectiveItemLevel <= 535)) {
          return { expansion: 'Shadowbringers', patchVersion: '5.0' };
        }
        if (isEW || (equipLevel >= 81 && equipLevel <= 90 && ilvlBracketRank <= 5) || (effectiveItemLevel > 535 && effectiveItemLevel <= 665)) {
          return { expansion: 'Endwalker', patchVersion: '6.0' };
        }
        if (isSB || (equipLevel >= 61 && equipLevel <= 70 && ilvlBracketRank <= 3) || (effectiveItemLevel > 275 && effectiveItemLevel <= 405)) {
          return { expansion: 'Stormblood', patchVersion: '4.0' };
        }
        if (isHW || (equipLevel >= 51 && equipLevel <= 60 && ilvlBracketRank <= 2) || (effectiveItemLevel > 135 && effectiveItemLevel <= 275)) {
          return { expansion: 'Heavensward', patchVersion: '3.0' };
        }
        if (isARR || (equipLevel > 1 && equipLevel <= 50 && ilvlBracketRank <= 1) || (effectiveItemLevel > 1 && effectiveItemLevel <= 135)) {
          return { expansion: 'A Realm Reborn', patchVersion: '2.0' };
        }
      }

      let exp: 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail';
      if (pNum >= 7.0) {
        exp = 'Dawntrail';
        const refined = inferDawntrailPatch();
        return { expansion: exp, patchVersion: refined !== '7.0' ? refined : pStr };
      } else if (pNum >= 6.0) exp = 'Endwalker';
      else if (pNum >= 5.0) exp = 'Shadowbringers';
      else if (pNum >= 4.0) exp = 'Stormblood';
      else if (pNum >= 3.0) exp = 'Heavensward';
      else exp = 'A Realm Reborn';
      return { expansion: exp, patchVersion: pStr };
    }
  }

  // 3. Name-based keyword heuristics (excluding generic effectiveItemLevel >= 690 check so Steps 4/5 handle brackets cleanly)
  if (isShB) return { expansion: 'Shadowbringers', patchVersion: '5.35' };
  if (isEW) return { expansion: 'Endwalker', patchVersion: '6.0' };
  if (isDT) return { expansion: 'Dawntrail', patchVersion: inferDawntrailPatch() };
  if (isSB) return { expansion: 'Stormblood', patchVersion: '4.0' };
  if (isHW) return { expansion: 'Heavensward', patchVersion: '3.0' };
  if (isARR) return { expansion: 'A Realm Reborn', patchVersion: '2.0' };

  // 4. Item Level Bracket (authoritative for food, tinctures, craftables, materias & gear where equipLevel is 0, 1, or fallback 70)
  if (effectiveItemLevel > 665) return { expansion: 'Dawntrail', patchVersion: inferDawntrailPatch() };
  if (effectiveItemLevel > 535) return { expansion: 'Endwalker', patchVersion: '6.0' };
  if (effectiveItemLevel > 405) return { expansion: 'Shadowbringers', patchVersion: '5.0' };
  if (effectiveItemLevel > 275) return { expansion: 'Stormblood', patchVersion: '4.0' };
  if (effectiveItemLevel > 135) return { expansion: 'Heavensward', patchVersion: '3.0' };

  // 5. Equip Level (only when itemLevel didn't already resolve a post-ARR tier)
  if (equipLevel >= 91) return { expansion: 'Dawntrail', patchVersion: inferDawntrailPatch() };
  if (equipLevel >= 81) return { expansion: 'Endwalker', patchVersion: '6.0' };
  if (equipLevel >= 71) return { expansion: 'Shadowbringers', patchVersion: '5.0' };
  if (equipLevel >= 61) return { expansion: 'Stormblood', patchVersion: '4.0' };
  if (equipLevel >= 51) return { expansion: 'Heavensward', patchVersion: '3.0' };
  if (equipLevel > 0 && equipLevel <= 50) return { expansion: 'A Realm Reborn', patchVersion: '2.0' };

  return { expansion: 'A Realm Reborn', patchVersion: '2.0' };
}

// Universal Item Resolver: returns full FFXIVItem with real defaults
export function resolveItemSynchronous(
  itemId: number,
  fallbackName?: string,
  isHQ: boolean = false,
  fallbackIcon?: string,
  fallbackIlvl?: number,
  fallbackCategory?: string | number
): FFXIVItem {
  const hasSpecificName = Boolean(fallbackName && fallbackName.trim() !== '' && !fallbackName.startsWith('Item #'));

  const hasValidFallbackIcon = Boolean(fallbackIcon && !isGenericPlaceholderIcon(fallbackIcon));

  // 1. Instant lookup in pre-indexed database by ID (Unique Primary Key in FFXIV)
  if (itemId && itemId > 0) {
    const idMatch = ffxivDbById.get(itemId);
    if (idMatch) {
      const isGear = isActualEquippableGear(idMatch.name, idMatch.category, idMatch.equipLevel, idMatch.description);
      const validFallbackIlvl =
        fallbackIlvl && fallbackIlvl > 0 && !isSuspectPoisonedIlvl400(fallbackIlvl, idMatch.name)
          ? fallbackIlvl
          : 0;
      const rawCandidateIlvl = validFallbackIlvl > 1 ? validFallbackIlvl : idMatch.itemLevel;
      return {
        ...idMatch,
        id: itemId,
        icon: hasValidFallbackIcon ? fallbackIcon! : (!isGenericPlaceholderIcon(idMatch.icon) ? idMatch.icon : ''),
        itemLevel: isGear ? rawCandidateIlvl : 0,
        canBeHQ: isHQ ? true : idMatch.canBeHQ,
        rarity: idMatch.rarity,
      };
    }
  }

  // 2. Check local memory cache by primary itemId before falling back to name lookup
  if (itemId && itemId > 0) {
    const cached = itemMemoryCache.get(itemId);
    if (cached) {
      const nextName =
        hasSpecificName && cached.name.startsWith('Item #') ? fallbackName! : cached.name;
      const nextIcon =
        hasValidFallbackIcon && isGenericPlaceholderIcon(cached.icon) ? fallbackIcon! : cached.icon;
      const cachedPoisoned400 = isSuspectPoisonedIlvl400(cached.itemLevel, nextName);
      const fallbackPoisoned400 = isSuspectPoisonedIlvl400(fallbackIlvl, nextName);
      const validFallback = fallbackIlvl && fallbackIlvl > 0 && !fallbackPoisoned400 ? fallbackIlvl : 0;
      const nextIlvl =
        validFallback > 0 && (cachedPoisoned400 || (cached.itemLevel || 0) <= 1)
          ? validFallback
          : cachedPoisoned400
          ? 1
          : cached.itemLevel;
      return {
        ...cached,
        name: nextName,
        icon: nextIcon,
        itemLevel: nextIlvl,
        canBeHQ: isHQ ? true : cached.canBeHQ,
      };
    }
  }

  // 3. Instant lookup in pre-indexed database by Name fallback
  if (hasSpecificName) {
    const nameMatch = ffxivDbByName.get(fallbackName!.toLowerCase().trim());
    if (nameMatch) {
      const isGear = isActualEquippableGear(nameMatch.name, nameMatch.category, nameMatch.equipLevel, nameMatch.description);
      const validFallbackIlvl =
        fallbackIlvl && fallbackIlvl > 0 && !isSuspectPoisonedIlvl400(fallbackIlvl, nameMatch.name)
          ? fallbackIlvl
          : 0;
      const rawCandidateIlvl = validFallbackIlvl > 1 ? validFallbackIlvl : nameMatch.itemLevel;
      return {
        ...nameMatch,
        id: (itemId && itemId > 0) ? itemId : nameMatch.id,
        icon: hasValidFallbackIcon ? fallbackIcon! : (!isGenericPlaceholderIcon(nameMatch.icon) ? nameMatch.icon : ''),
        itemLevel: isGear ? rawCandidateIlvl : 0,
        canBeHQ: isHQ ? true : nameMatch.canBeHQ,
        rarity: nameMatch.rarity,
      };
    }
  }

  let cleanName = fallbackName;
  if (!cleanName || cleanName.toLowerCase() === 'false' || cleanName.toLowerCase() === 'true' || cleanName.toLowerCase() === 'null') {
    cleanName = `Item #${itemId}`;
  }

  const levelingMatch =
    (itemId && itemId > 0 ? LEVELING_GEAR_BY_ID.get(itemId) : undefined) ||
    (hasSpecificName ? findLevelingGearEntryByName(cleanName) : undefined);

  const category = levelingMatch
    ? 'Gear & Glamour'
    : fallbackCategory
    ? mapItemUICategoryToAppCategory(fallbackCategory, cleanName)
    : mapItemUICategoryToAppCategory(undefined, cleanName);

  const icon = hasValidFallbackIcon
    ? fallbackIcon!
    : levelingMatch?.iconUrl
    ? levelingMatch.iconUrl
    : getSmartIconFallback(cleanName, itemId);

  const rawIlvlForMeta =
    levelingMatch?.itemLevel ||
    (fallbackIlvl && fallbackIlvl > 0 && !isSuspectPoisonedIlvl400(fallbackIlvl, cleanName)
      ? fallbackIlvl
      : 1);
  const nameLowerForEquip = cleanName.toLowerCase();
  const namedEquipLevel =
    nameLowerForEquip.includes('archeo kingdom') ||
    nameLowerForEquip.includes('neo kingdom') ||
    nameLowerForEquip.includes('quetzalli') ||
    nameLowerForEquip.includes('courtly lover') ||
    nameLowerForEquip.includes('bygone brass') ||
    nameLowerForEquip.includes('grand champion') ||
    nameLowerForEquip.includes('historia') ||
    nameLowerForEquip.includes('ceremonial') ||
    nameLowerForEquip.includes('aac light-heavy') ||
    nameLowerForEquip.includes('aac cruiserweight') ||
    nameLowerForEquip.includes('aac heavyweight')
      ? 100
      : nameLowerForEquip.includes('credendum')
      ? 90
      : nameLowerForEquip.includes('cryptlurker')
      ? 80
      : nameLowerForEquip.includes('scaevan')
      ? 70
      : nameLowerForEquip.includes('shire ')
      ? 60
      : nameLowerForEquip.includes('ironworks')
      ? 50
      : 0;
  const defaultEquipLevel =
    levelingMatch?.equipLevel ||
    (category === 'Gear & Glamour'
      ? namedEquipLevel > 0
        ? namedEquipLevel
        : rawIlvlForMeta >= 690
        ? 100
        : rawIlvlForMeta >= 560
        ? 90
        : rawIlvlForMeta >= 430
        ? 80
        : rawIlvlForMeta >= 290
        ? 70
        : rawIlvlForMeta >= 150
        ? 60
        : rawIlvlForMeta >= 50
        ? 50
        : 1
      : 0);
  const expAndPatch = getExpansionAndPatchForItem(cleanName, rawIlvlForMeta, defaultEquipLevel);
  const isGearForIlvl = isActualEquippableGear(cleanName, category, defaultEquipLevel);
  const defaultIlvl = isGearForIlvl ? rawIlvlForMeta : 0;

  const nLower = cleanName.toLowerCase();
  const hasUntradableKeyword =
    nLower.includes('totem') ||
    nLower.includes('feather') ||
    nLower.includes('scrip') ||
    nLower.includes('poetics') ||
    nLower.includes('nuts') ||
    nLower.includes('voucher') ||
    nLower.includes('tomestone') ||
    nLower.includes('potsherd') ||
    nLower.includes('shield') ||
    nLower.includes('armband') ||
    nLower.includes('aetherpool') ||
    nLower.includes('-trimmed sack') ||
    nLower.includes('-haloed sack') ||
    nLower.includes('field notes') ||
    nLower.includes('crystal sand') ||
    nLower.includes('raw emotion') ||
    nLower.includes('singing cluster') ||
    nLower.includes('meteorite') ||
    nLower.includes('unidentified') ||
    nLower.includes('manderville');

  const cls = classifyFFXIVItem(
    cleanName,
    typeof fallbackCategory === 'string' ? fallbackCategory : category,
    rawIlvlForMeta,
    defaultEquipLevel,
    !hasUntradableKeyword,
    isHQ
  );
  const cachedTradable = getCachedItemTradability(itemId, cleanName);
  const isTradable =
    cachedTradable !== null
      ? cachedTradable && !cls.isUntradable
      : !hasUntradableKeyword && !cls.isUntradable && !cls.relicInfo;

  let fallbackVerdict: any = 'raid_exchange';
  let fallbackVerdictLabel = 'In-game Item';
  let fallbackVerdictReason = `Auto-cataloged item (${category}).`;

  if (category === 'Gear & Glamour') {
    fallbackVerdict = 'gc_turnin';
    fallbackVerdictLabel = isTradable ? 'Equipment / GC Seals' : 'Expert Delivery / Glamour';
    fallbackVerdictReason = isTradable ? 'Wearable equipment — can be traded, sold, or turned in for Grand Company Seals.' : 'Untradable gear — turn in for GC Seals, place in Glamour Dresser, or desynthesize.';
  } else if (category === 'Relic Weapon Material') {
    fallbackVerdict = 'relic_essential';
    fallbackVerdictLabel = 'Relic Weapon Step';
    fallbackVerdictReason = 'Essential progression component for FFXIV Relic Weapons.';
  } else if (category === 'Raid Totem & Token') {
    fallbackVerdict = 'raid_exchange';
    fallbackVerdictLabel = 'Raid Token / Exchange';
    fallbackVerdictReason = 'Exchangeable at endgame raid vendors for weapons, gear, or mounts.';
  } else if (category === 'Currency & Scrip') {
    fallbackVerdict = 'currency_token';
    fallbackVerdictLabel = 'Currency & Scrip';
    fallbackVerdictReason = 'In-game exchange currency for crafters, gatherers, or endgame vendors.';
  } else if (category === 'Food & Tincture') {
    fallbackVerdict = 'food_buff';
    fallbackVerdictLabel = 'Consumable Buff';
    fallbackVerdictReason = 'Provides stat enhancements or raiding buffs.';
  } else if (category === 'Materia & Catalyst') {
    fallbackVerdict = 'materia_meld';
    fallbackVerdictLabel = 'Materia / Melding';
    fallbackVerdictReason = 'Used for advanced gear melding and equipment stat customization.';
  } else if (category === 'Music & Orchestrion') {
    fallbackVerdict = 'collectible';
    fallbackVerdictLabel = 'Orchestrion Music Roll';
    fallbackVerdictReason = 'Use to add this track to your Orchestrion List, or sell duplicates on the Market Board.';
  } else if (category === 'Housing & Furnishing') {
    fallbackVerdict = 'furnish';
    fallbackVerdictLabel = 'Housing & Furnishing';
    fallbackVerdictReason = 'Place inside a private house, apartment, or Free Company estate.';
  } else if (category === 'Crafting Material') {
    fallbackVerdict = isTradable ? 'high_value_craft' : 'raid_exchange';
    fallbackVerdictLabel = isTradable ? 'Crafting / Market' : 'Untradable Material';
    fallbackVerdictReason = isTradable ? 'Crafting ingredient used across Disciple of the Hand recipes.' : 'Untradable crafting material.';
  } else {
    fallbackVerdict = isTradable ? 'sell_market' : 'safe_vendor';
    fallbackVerdictLabel = isTradable ? 'Market Tradable' : 'Miscellany';
    fallbackVerdictReason = isTradable ? 'Tradable miscellaneous item.' : 'General inventory asset.';
  }

  const relicInfo = identifyRelicWeapon(cleanName);
  if (relicInfo) {
    fallbackVerdict = 'glamour_priority';
    fallbackVerdictLabel = relicInfo.badgeLabel;
    fallbackVerdictReason = `${relicInfo.series} Relic Weapon (${relicInfo.expansion} Patch ${relicInfo.patchVersion}). Stage ${relicInfo.step}/${relicInfo.totalSteps}: ${relicInfo.stepName}.`;
  }

  const isUniqueItem = isExplicitlyNonUniqueItem(cleanName, itemId)
    ? false
    : Boolean(cls.isUnique || relicInfo);

  const item: FFXIVItem = {
    id: itemId,
    name: cleanName,
    icon,
    itemLevel: defaultIlvl,
    equipLevel: defaultEquipLevel,
    rarity: relicInfo ? 'relic' : 'common',
    category,
    description: relicInfo ? `${relicInfo.series} Relic Weapon (${relicInfo.stepName}) for ${relicInfo.baseJob}.` : `Tracked in-game item (ID: ${itemId}).`,
    stackSize: category === 'Gear & Glamour' || isUniqueItem ? 1 : 999,
    canBeHQ: isHQ,
    utility: {
      expansion: expAndPatch.expansion,
      patchVersion: expAndPatch.patchVersion,
      verdict: fallbackVerdict,
      verdictLabel: fallbackVerdictLabel,
      verdictReason: fallbackVerdictReason,
      isUnique: isUniqueItem,
      isGlamourEligible: Boolean(relicInfo || category === 'Gear & Glamour'),
      isArmoireEligible: false,
      isUntradable: !isTradable,
      marketBoard: {
        isTradable: relicInfo ? false : isTradable,
        marketEstimateGil: 0,
        vendorSellPrice: getNpcSellPrice({
          id: itemId,
          name: cleanName,
          category,
          utility: {
            expansion: expAndPatch.expansion,
            verdict: fallbackVerdict,
            verdictLabel: fallbackVerdictLabel,
            verdictReason: fallbackVerdictReason,
            isUntradable: !isTradable,
            marketBoard: {
              isTradable: relicInfo ? false : isTradable,
              marketEstimateGil: 0,
              vendorSellPrice: 0,
            },
          },
        }),
        isLiveUniversalis: false,
      },
    },
  };

  return item;
}

// Fetch live item details from GarlandTools / XIVAPI + Universalis asynchronously
export async function fetchLiveItemData(itemId: number, itemName?: string, dataCenter = 'North-America'): Promise<Partial<FFXIVItem> | null> {
  try {
    let resolvedId = itemId;
    let resolvedName = itemName || '';
    let resolvedIcon = '';
    let resolvedIlvl: number | null = null;
    let resolvedEquipLevel: number | null = null;
    let resolvedCategoryName: string | undefined = undefined;
    let resolvedDescription = '';
    let canBeHq = false;
    let vendorPrice = 0;

    // 1. Check if item exists in curated database (preferring canonical itemId match first)
    const hasSpecificName = Boolean(itemName && itemName.trim() !== '' && !itemName.startsWith('Item #'));
    const idMatch = itemId ? FFXIV_DATABASE.find((i) => i.id === itemId) : null;
    if (idMatch && idMatch.icon && !isGenericPlaceholderIcon(idMatch.icon) && (!hasSpecificName || idMatch.name.toLowerCase() === itemName!.toLowerCase())) {
      return idMatch;
    }

    const nameMatch = hasSpecificName ? FFXIV_DATABASE.find((i) => i.name.toLowerCase() === itemName!.toLowerCase()) : null;
    if (nameMatch && nameMatch.icon && !isGenericPlaceholderIcon(nameMatch.icon)) return nameMatch;

    // 2. Query GarlandTools Direct Item Doc or Search API (Fast, comprehensive, official CDN icons)
    let garlandFetched = false;
    if (resolvedId && resolvedId > 100) {
      try {
        const gtDocRes = await fetchWithTimeout(
          `https://www.garlandtools.org/db/doc/item/en/3/${resolvedId}.json`,
          {},
          METADATA_FETCH_TIMEOUT_MS
        );
        if (gtDocRes.ok) {
          const gtDoc = await gtDocRes.json();
          if (gtDoc && gtDoc.item) {
            const itemObj = gtDoc.item;
            resolvedName = itemObj.name || resolvedName;
            if (itemObj.icon) {
              resolvedIcon = `https://www.garlandtools.org/files/icons/item/${itemObj.icon}.png`;
            }
            if (typeof itemObj.ilvl === 'number') {
              resolvedIlvl = itemObj.ilvl;
            }
            if (itemObj.category !== undefined) {
              resolvedCategoryName = String(itemObj.category);
            }
            if (typeof itemObj.elvl === 'number' && Number(itemObj.slot) > 0) {
              resolvedEquipLevel = itemObj.elvl;
            } else {
              resolvedEquipLevel = 0;
            }
            if (typeof itemObj.description === 'string') {
              resolvedDescription = itemObj.description;
            }
            garlandFetched = true;
          }
        }
      } catch (e) {
        // Fall back to search
      }
    }

    if (!garlandFetched && itemName && itemName.length > 2) {
      try {
        const gtSearchRes = await fetchWithTimeout(
          `https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(itemName)}&lang=en&type=item`,
          {},
          METADATA_FETCH_TIMEOUT_MS
        );
        if (gtSearchRes.ok) {
          const gtData = await gtSearchRes.json();
          if (Array.isArray(gtData) && gtData.length > 0) {
            const targetLower = itemName.toLowerCase();
            const scoreGt = (x: any) => {
              const xName = (x?.obj?.n || '').toLowerCase();
              const xIlvl = Number(x?.obj?.l || 1);
              let score = 0;
              if (xName === targetLower) score += 100;
              if (xIlvl > 1) score += 25;
              if (!xName.includes('coffer') && !xName.includes('attire')) score += 10;
              return score;
            };
            const first = [...gtData].sort((a, b) => scoreGt(b) - scoreGt(a))[0];
            const obj = first.obj || {};
            resolvedId = Number(first.id || obj.i) || resolvedId;
            resolvedName = first.value || obj.n || resolvedName;
            if (obj.c) {
              resolvedIcon = `https://www.garlandtools.org/files/icons/item/${obj.c}.png`;
            }
            if (typeof obj.l === 'number') {
              resolvedIlvl = obj.l;
            }
            if (typeof obj.e === 'number') {
              resolvedEquipLevel = obj.e;
            }
            garlandFetched = true;
          }
        }
      } catch (e) {
        // Garland search fallback
      }
    }

    // 3. Query XIVAPI by ID or Search
    if (!garlandFetched || !resolvedIcon || resolvedIlvl === null) {
      try {
        let xivData: any = null;
        if (resolvedId && resolvedId > 100) {
          const res = await fetchWithTimeout(
            `https://xivapi.com/Item/${resolvedId}?columns=ID,Name,Icon,LevelItem,LevelEquip,Rarity,ItemUICategory,PriceLow,PriceMid,CanBeHq,Description`,
            { headers: { Accept: 'application/json' } },
            METADATA_FETCH_TIMEOUT_MS
          );
          if (res.ok) {
            xivData = await res.json();
          }
        }

        if (!xivData && resolvedName && resolvedName.length > 2) {
          const searchRes = await fetchWithTimeout(
            `https://xivapi.com/search?indexes=Item&string=${encodeURIComponent(resolvedName)}&columns=ID,Name,Icon,LevelItem,LevelEquip,ItemUICategory.Name&limit=8`,
            {},
            METADATA_FETCH_TIMEOUT_MS
          );
          if (searchRes.ok) {
            const searchJson = await searchRes.json();
            if (Array.isArray(searchJson.Results) && searchJson.Results.length > 0) {
              const targetLower = resolvedName.toLowerCase();
              const scoreXiv = (r: any) => {
                const rName = (r?.Name || '').toLowerCase();
                const rUiCat = (r?.ItemUICategory?.Name || '').toLowerCase();
                const rIlvl = Number(r?.LevelItem || 1);
                let score = 0;
                if (rName === targetLower) score += 100;
                if (rUiCat !== 'outfits' && !rName.includes('coffer')) score += 40;
                if (rIlvl > 1) score += 25;
                return score;
              };
              const bestMatch = [...searchJson.Results].sort((a, b) => scoreXiv(b) - scoreXiv(a))[0];
              if (bestMatch?.ID) {
                const fullRes = await fetchWithTimeout(
                  `https://xivapi.com/Item/${bestMatch.ID}?columns=ID,Name,Icon,LevelItem,LevelEquip,Rarity,ItemUICategory,PriceLow,PriceMid,CanBeHq,Description`,
                  { headers: { Accept: 'application/json' } },
                  METADATA_FETCH_TIMEOUT_MS
                );
                xivData = fullRes.ok ? await fullRes.json() : bestMatch;
              }
            }
          }
        }

        if (xivData) {
          resolvedId = Number(xivData.ID) || resolvedId;
          resolvedName = xivData.Name || resolvedName;
          if (xivData.Icon) {
            const p = xivData.Icon;
            resolvedIcon = p.startsWith('http') ? p : `https://xivapi.com${p.startsWith('/') ? '' : '/'}${p}`;
          }
          if (typeof xivData.LevelItem === 'number') {
            resolvedIlvl = xivData.LevelItem;
          }
          if (typeof xivData.LevelEquip === 'number') {
            resolvedEquipLevel = xivData.LevelEquip;
          }
          resolvedCategoryName = xivData.ItemUICategory?.Name;
          resolvedDescription = stripFFXIVDescriptionMarkup(xivData.Description || '');
          canBeHq = !!xivData.CanBeHq;
          vendorPrice = xivData.PriceLow || 0;
        }
      } catch (e) {
        // Ignore XIVAPI fetch errors
      }
    }

    const cleanedDescription = stripFFXIVDescriptionMarkup(resolvedDescription);
    const crossRef = lookupCatalogCrossReference(resolvedId, resolvedName || itemName);
    const category = mapItemUICategoryToAppCategory(resolvedCategoryName, resolvedName || itemName, cleanedDescription);
    const rawFinalIlvl = resolvedIlvl !== null ? resolvedIlvl : 1;
    const finalEquip = category === 'Gear & Glamour' ? (resolvedEquipLevel !== null ? resolvedEquipLevel : 1) : 0;
    const finalIcon = resolvedIcon || getSmartIconFallback(resolvedName || itemName || '', resolvedId);
    const expansion = crossRef?.expansion || getExpansionFromItemLevel(rawFinalIlvl);
    const isGear = category === 'Gear & Glamour';
    const isGearForIlvl = isActualEquippableGear(resolvedName || itemName, category, finalEquip, cleanedDescription);
    const finalIlvl = isGearForIlvl ? rawFinalIlvl : 0;

    // Query Universalis ONLY for tradable items (skip known untradable items)
    let marketPrice = 0;
    let isTradable = false;
    let isLiveUniversalis = false;

    const n = (resolvedName || itemName || '').toLowerCase();
    const isUntradableKeyword =
      n.includes('totem') ||
      n.includes('feather') ||
      n.includes('scrip') ||
      n.includes('poetics') ||
      n.includes('nuts') ||
      n.includes('voucher') ||
      n.includes('coin') ||
      n.includes('tomestone') ||
      n.includes('potsherd') ||
      n.includes('shield') ||
      n.includes('armband') ||
      n.includes('aetherpool') ||
      n.includes('-trimmed sack') ||
      n.includes('-haloed sack') ||
      n.includes('field notes') ||
      n.includes('memory of') ||
      n.includes('soul of the') ||
      n.includes('crystal sand') ||
      n.includes('raw emotion') ||
      n.includes('singing cluster') ||
      n.includes('meteorite') ||
      n.includes('holosleeve') ||
      n.includes('recording') ||
      n.includes('unidentified') ||
      n.includes('manderville') ||
      n.includes('dark matter');

    const clsCheck = classifyFFXIVItem(
      resolvedName || itemName || '',
      resolvedCategoryName || category,
      rawFinalIlvl,
      finalEquip,
      !isUntradableKeyword,
      canBeHq,
      true,
      crossRef?.patchVersion,
      cleanedDescription
    );

    if (!isUntradableKeyword && !clsCheck.isUntradable && resolvedId && resolvedId > 100) {
      try {
        const proxyRes = await apiFetch(`/api/market/price?itemId=${resolvedId}&world=${encodeURIComponent(dataCenter)}`).catch(() => null);
        if (proxyRes && proxyRes.ok) {
          const uniData = await proxyRes.json();
          if (uniData && uniData.unavailableReason !== 'not_on_market' && uniData.isTradable !== false) {
            const liveVal = Math.round(uniData.minPrice || uniData.currentAveragePrice || uniData.averagePrice || 0);
            isTradable = true;
            if (liveVal > 0) {
              marketPrice = liveVal;
              isLiveUniversalis = true;
            }
          }
        }
      } catch (e) {
        // Untradable or offline
      }
    }

    const isUniqueLive = isExplicitlyNonUniqueItem(resolvedName || itemName, resolvedId)
      ? false
      : Boolean(clsCheck.isUnique);

    const partialItem: Partial<FFXIVItem> = {
      id: resolvedId,
      name: resolvedName || itemName || `Item #${resolvedId}`,
      icon: finalIcon,
      itemLevel: finalIlvl,
      equipLevel: finalEquip,
      uiCategory: resolvedCategoryName || undefined,
      category,
      stackSize: isGear || isUniqueLive ? 1 : 999,
      canBeHQ: canBeHq,
      description:
        cleanedDescription ||
        crossRef?.descriptionFallback ||
        clsCheck.enhancedDescription ||
        `${resolvedCategoryName || category} · ${expansion}`,
      utility: {
        expansion,
        patchVersion: crossRef?.patchVersion || clsCheck.patchVersion,
        tradeIns: crossRef?.tradeIns,
        ...(crossRef?.vendors ? { vendors: crossRef.vendors } : {}),
        quests: crossRef?.quests,
        verdict: isGear ? 'gc_turnin' : (isTradable ? 'high_value_craft' : 'raid_exchange'),
        verdictLabel: crossRef
          ? crossRef.sourceLabel
          : isGear
          ? (isTradable ? 'Grand Company Supply / Market' : 'Expert Delivery / Glamour')
          : (clsCheck.isUntradable || isUntradableKeyword
            ? (clsCheck.actionLabel || 'Untradable Token')
            : (isTradable ? 'Market Tradable' : (clsCheck.actionLabel || 'In-game Asset'))),
        verdictReason: crossRef
          ? crossRef.utilityReason
          : isGear
          ? (isTradable && marketPrice > 0
            ? `Active on Market Board (${marketPrice.toLocaleString()} Gil) & GC turn-in.`
            : isTradable
            ? 'Wearable equipment — tradable on Market Board or GC turn-in.'
            : 'Untradable gear — turn in for GC Seals, place in Glamour Dresser, or desynthesize.')
          : (isTradable && marketPrice > 0
            ? `Active on Market Board (${marketPrice.toLocaleString()} Gil)`
            : isTradable
            ? 'Tradable item on the Market Board.'
            : (clsCheck.actionDetail || `${resolvedCategoryName || category} · ${expansion}`)),
        isUnique: isUniqueLive,
        isUntradable: clsCheck.isUntradable || !isTradable,
        marketBoard: {
          isTradable: !clsCheck.isUntradable && isTradable,
          marketEstimateGil: isLiveUniversalis ? marketPrice : 0,
          vendorSellPrice: isVendorUnsellableItem(
            resolvedName || itemName,
            category,
            clsCheck.sourceCategory,
            clsCheck.sourceBadge,
            clsCheck.isUntradable || !isTradable,
            cleanedDescription
          )
            ? 0
            : (vendorPrice || 0),
          isLiveUniversalis,
        },
      },
    };

    // Cache locally
    if (partialItem.id) {
      saveToLocalCache({
        ...resolveItemSynchronous(partialItem.id, partialItem.name),
        ...partialItem,
      } as FFXIVItem);
    }

    return partialItem;
  } catch (e) {
    console.warn(`Failed live sync for item ${itemId}:`, e);
    return null;
  }
}

const inflightNpcSellPriceRequests = new Map<number, Promise<number>>();
const resolvedZeroNpcPriceIds = new Set<number>();

/**
 * Fetches an item's NPC vendor sell price (`PriceLow`) from backend item metadata,
 * XIVAPI, or GarlandTools when missing from local cache, and caches it for the session.
 */
export async function fetchItemNpcSellPrice(itemId: number, itemName?: string): Promise<number> {
  if (itemName && isVendorUnsellableItem(itemName)) {
    return 0;
  }
  if (!itemId || itemId <= 0) {
    return getNpcSellPrice({ id: itemId, name: itemName });
  }

  const localPrice = getNpcSellPrice({ id: itemId, name: itemName });
  if (localPrice > 0) return localPrice;
  if (resolvedZeroNpcPriceIds.has(itemId)) return 0;

  const existing = inflightNpcSellPriceRequests.get(itemId);
  if (existing) return existing;

  const task = (async () => {
    let resolvedPrice = 0;
    let confirmedZeroFromBackend = false;

    // 1. Backend /api/item/:id proxy (returns XIVAPI/GarlandTools PriceLow)
    try {
      const res = await apiFetchWithTimeout(`/api/item/${itemId}`, {}, METADATA_FETCH_TIMEOUT_MS);
      if (res.ok) {
        const data = await res.json();
        const candidate = Number(
          data?.vendorSellPrice ?? data?.PriceLow ?? data?.utility?.marketBoard?.vendorSellPrice ?? 0
        );
        if (Number.isFinite(candidate) && candidate > 0) {
          resolvedPrice = Math.round(candidate);
        } else if (
          data?.name &&
          typeof data.name === 'string' &&
          !data.name.startsWith('Item #') &&
          (data?.verifiedLevelItem === true || typeof data?.isUntradable === 'boolean')
        ) {
          confirmedZeroFromBackend = true;
        }
      }
    } catch {
      // Fall through to public XIVAPI / GarlandTools lookup
    }

    // 2. Direct XIVAPI v2 Item sheet PriceLow lookup
    if (resolvedPrice <= 0 && !confirmedZeroFromBackend) {
      try {
        const res = await fetchWithTimeout(
          `https://v2.xivapi.com/api/sheet/Item/${itemId}?fields=PriceLow,Name`,
          { headers: { Accept: 'application/json' } },
          METADATA_FETCH_TIMEOUT_MS
        );
        if (res.ok) {
          const data = await res.json();
          const priceLow = Number(data?.fields?.PriceLow ?? 0);
          if (Number.isFinite(priceLow) && priceLow > 0) {
            resolvedPrice = Math.round(priceLow);
          }
        }
      } catch {
        // Fall through to GarlandTools / XIVAPI v1
      }
    }

    // 3. GarlandTools direct item doc sell_price fallback
    if (resolvedPrice <= 0 && !confirmedZeroFromBackend) {
      try {
        const res = await fetchWithTimeout(
          `https://www.garlandtools.org/db/doc/item/en/3/${itemId}.json`,
          {},
          METADATA_FETCH_TIMEOUT_MS
        );
        if (res.ok) {
          const data = await res.json();
          const sellPrice = Number(data?.item?.sell_price ?? 0);
          if (Number.isFinite(sellPrice) && sellPrice > 0) {
            resolvedPrice = Math.round(sellPrice);
          }
        }
      } catch {
        // Ignore Garland fallback errors
      }
    }

    // 4. XIVAPI v1 PriceLow fallback
    if (resolvedPrice <= 0 && !confirmedZeroFromBackend) {
      try {
        const res = await fetchWithTimeout(
          `https://xivapi.com/Item/${itemId}?columns=ID,PriceLow`,
          { headers: { Accept: 'application/json' } },
          METADATA_FETCH_TIMEOUT_MS
        );
        if (res.ok) {
          const data = await res.json();
          const priceLow = Number(data?.PriceLow ?? 0);
          if (Number.isFinite(priceLow) && priceLow > 0) {
            resolvedPrice = Math.round(priceLow);
          }
        }
      } catch {
        // Ignore XIVAPI v1 errors
      }
    }

    if (resolvedPrice > 0) {
      cacheNpcSellPrice(itemId, itemName, resolvedPrice);
    } else {
      resolvedZeroNpcPriceIds.add(itemId);
    }

    return resolvedPrice;
  })().finally(() => {
    inflightNpcSellPriceRequests.delete(itemId);
  });

  inflightNpcSellPriceRequests.set(itemId, task);
  return task;
}

const inflightBatchNpcPriceIds = new Set<number>();

/**
 * Batch pre-fetches missing NPC vendor sell prices (`PriceLow`) for visible items,
 * persisting resolved values (and confirmed 0s) in localStorage so subsequent loads
 * display `NPC: X Gil` and `Vendor > MB` badges immediately.
 */
export async function batchFetchNpcSellPrices(
  items: Array<{ id: number; name?: string }>
): Promise<Record<number, number>> {
  const result: Record<number, number> = {};
  if (!Array.isArray(items) || items.length === 0) return result;

  const nameById = new Map<number, string>();
  const targetIds: number[] = [];
  const seen = new Set<number>();

  for (const entry of items) {
    const id = Number(entry?.id || 0);
    if (!Number.isInteger(id) || id <= 0 || id >= 500000 || seen.has(id)) continue;
    seen.add(id);

    const itemName = entry?.name || '';
    if (itemName && isVendorUnsellableItem(itemName)) continue;

    const existing = getNpcSellPrice({ id, name: itemName });
    if (existing > 0) continue;

    if (
      resolvedZeroNpcPriceIds.has(id) ||
      hasCachedNpcSellPriceEntry(id) ||
      inflightBatchNpcPriceIds.has(id)
    ) {
      continue;
    }

    if (itemName) nameById.set(id, itemName);
    targetIds.push(id);
  }

  if (targetIds.length === 0) return result;

  targetIds.forEach((id) => inflightBatchNpcPriceIds.add(id));

  try {
    const CHUNK_SIZE = 50;
    for (let i = 0; i < targetIds.length; i += CHUNK_SIZE) {
      const chunk = targetIds.slice(i, i + CHUNK_SIZE);
      const unresolvedInChunk = new Set<number>(chunk);

      // 1. Try backend batch item resolver first (fast if cached on server)
      try {
        const res = await apiFetch('/api/items/resolve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: chunk }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.items && typeof data.items === 'object') {
            Object.entries(data.items).forEach(([idStr, rawItem]: [string, any]) => {
              const id = Number(idStr);
              if (id > 0 && rawItem && typeof rawItem.isUntradable === 'boolean') {
                cacheItemTradability(id, !rawItem.isUntradable);
              }
              const price = Number(
                rawItem?.vendorSellPrice ??
                  rawItem?.PriceLow ??
                  rawItem?.utility?.marketBoard?.vendorSellPrice ??
                  0
              );
              if (Number.isFinite(price) && price > 0) {
                const rounded = Math.round(price);
                const resolvedName =
                  typeof rawItem?.name === 'string' && rawItem.name
                    ? rawItem.name
                    : nameById.get(id);
                cacheNpcSellPrice(id, resolvedName, rounded);
                result[id] = rounded;
                unresolvedInChunk.delete(id);
              }
            });
          }
        }
      } catch {
        // Fall through to direct XIVAPI v2 batch PriceLow lookup
      }

      // 2. Direct XIVAPI v2 multi-row lookup for any IDs missing vendorSellPrice
      const remaining = Array.from(unresolvedInChunk);
      if (remaining.length > 0) {
        try {
          const res = await fetchWithTimeout(
            `https://v2.xivapi.com/api/sheet/Item?rows=${remaining.join(',')}&fields=PriceLow,Name,IsUntradable`,
            { headers: { Accept: 'application/json' } },
            METADATA_FETCH_TIMEOUT_MS
          );
          if (res.ok) {
            const data = await res.json();
            const rows = Array.isArray(data?.rows) ? data.rows : [];
            rows.forEach((row: any) => {
              const rowId = Number(row?.row_id || 0);
              if (!rowId) return;
              if (row?.fields && typeof row.fields.IsUntradable === 'boolean') {
                cacheItemTradability(rowId, !row.fields.IsUntradable);
              }
              const rawPrice = Number(row?.fields?.PriceLow ?? 0);
              const rowName =
                typeof row?.fields?.Name === 'string' && row.fields.Name
                  ? row.fields.Name
                  : nameById.get(rowId);
              if (Number.isFinite(rawPrice) && rawPrice > 0) {
                const rounded = Math.round(rawPrice);
                cacheNpcSellPrice(rowId, rowName, rounded);
                result[rowId] = rounded;
              } else if (row?.fields && 'PriceLow' in row.fields && rawPrice === 0) {
                resolvedZeroNpcPriceIds.add(rowId);
                cacheNpcSellPrice(rowId, rowName, 0);
              }
            });
          }
        } catch {
          // Ignore transient XIVAPI v2 batch errors
        }
      }
    }
  } finally {
    targetIds.forEach((id) => inflightBatchNpcPriceIds.delete(id));
  }

  return result;
}

const CRAFT_JOB_BY_ID: Record<number, string> = {
  8: 'CRP',
  9: 'BSM',
  10: 'ARM',
  11: 'GSM',
  12: 'LTW',
  13: 'WVR',
  14: 'ALC',
  15: 'CUL',
  16: 'MIN',
  17: 'BTN',
  18: 'FSH',
};

interface GarlandItemAcquisitionMeta {
  description: string;
  patch?: number | string;
  uiCategoryId?: number;
  isUntradable?: boolean;
  isUnique?: boolean;
  canBeHQ?: boolean;
  vendorSellPrice?: number;
  actionLabel?: string;
  sourceSummary?: string;
  tradeIns?: FFXIVItem['utility']['tradeIns'];
  vendors?: FFXIVItem['utility']['vendors'];
  quests?: FFXIVItem['utility']['quests'];
}

const garlandAcquisitionCache = new Map<number, GarlandItemAcquisitionMeta | null>();

async function fetchGarlandItemAcquisition(itemId: number): Promise<GarlandItemAcquisitionMeta | null> {
  if (!itemId || itemId <= 0) return null;
  if (garlandAcquisitionCache.has(itemId)) {
    return garlandAcquisitionCache.get(itemId) || null;
  }

  try {
    const res = await fetchWithTimeout(
      `https://www.garlandtools.org/db/doc/item/en/3/${itemId}.json`,
      {},
      METADATA_FETCH_TIMEOUT_MS
    );
    if (!res.ok) {
      garlandAcquisitionCache.set(itemId, null);
      return null;
    }
    const data = await res.json();
    const it = data?.item;
    if (!it || !it.name) {
      garlandAcquisitionCache.set(itemId, null);
      return null;
    }

    const partials: any[] = Array.isArray(data.partials) ? data.partials : [];
    const npcById = new Map<string, string>();
    const npcObjById = new Map<string, any>();
    const instanceNames: string[] = [];
    const questEntries: { name: string; location?: string }[] = [];
    const itemById = new Map<string, string>();

    for (const p of partials) {
      const pType = p?.type;
      const pId = String(p?.id || p?.obj?.i || '');
      const obj = p?.obj;
      if (!obj) continue;
      if (pType === 'npc' && pId && obj.n) {
        npcById.set(pId, obj.n);
        npcObjById.set(pId, obj);
        if (obj.i) npcObjById.set(String(obj.i), obj);
      } else if (pType === 'instance' && obj.n && !instanceNames.includes(obj.n)) {
        instanceNames.push(obj.n);
      } else if (pType === 'quest' && obj.n) {
        questEntries.push({ name: obj.n, location: obj.l });
      } else if (pType === 'item' && pId && obj.n) {
        itemById.set(pId, obj.n);
      }
    }

    const tradeIns: NonNullable<FFXIVItem['utility']['tradeIns']> = [];
    const seenTradeKeys = new Set<string>();
    const tradeCurrencyShops: string[] = [];
    if (Array.isArray(it.tradeCurrency)) {
      for (const tc of it.tradeCurrency.slice(0, 4)) {
        const shopName = tc?.shop || 'Token Exchange';
        const npcIds: any[] = Array.isArray(tc?.npcs) ? tc.npcs : [];
        const npcName = npcIds.map((nid) => npcById.get(String(nid))).find(Boolean) || '';
        tradeCurrencyShops.push(npcName ? `${shopName} (${npcName})` : shopName);
        const listings: any[] = Array.isArray(tc?.listings) ? tc.listings.slice(0, 10) : [];
        for (const listing of listings) {
          const rewardId = listing?.item?.[0]?.id ? String(listing.item[0].id) : '';
          const rewardName = itemById.get(rewardId) || shopName;
          const currencyId = listing?.currency?.[0]?.id ? String(listing.currency[0].id) : '';
          const currencyName = itemById.get(currencyId) || it.name;
          const costAmt = Number(listing?.currency?.[0]?.amount || 1);
          const dedupeKey = `${shopName}|${npcName}|${rewardName}|${costAmt}`.toLowerCase();
          if (seenTradeKeys.has(dedupeKey)) continue;
          seenTradeKeys.add(dedupeKey);
          tradeIns.push({
            shopName,
            npc: npcName || 'Exchange Vendor',
            location: instanceNames[0] ? `From ${instanceNames[0]}` : 'Regional Token Vendor',
            costsCount: costAmt,
            costCurrency: currencyName || undefined,
            rewardItem: rewardName,
            category: 'Gear',
          });
        }
      }
    }

    const tradeShopLabels: string[] = [];
    if (Array.isArray(it.tradeShops)) {
      for (const ts of it.tradeShops.slice(0, 3)) {
        const shopName = ts?.shop || 'Vendor Exchange';
        const npcIds: any[] = Array.isArray(ts?.npcs) ? ts.npcs : [];
        const npcName = npcIds.map((nid) => npcById.get(String(nid))).find(Boolean) || '';
        const firstListing = Array.isArray(ts?.listings) ? ts.listings[0] : null;
        const currencyId = firstListing?.currency?.[0]?.id ? String(firstListing.currency[0].id) : '';
        const currencyName = itemById.get(currencyId);
        const costAmt = Number(firstListing?.currency?.[0]?.amount || 1);
        const label = npcName ? `${shopName} (${npcName})` : shopName;
        tradeShopLabels.push(currencyName ? `${label} · ${costAmt}x ${currencyName}` : label);
        const dedupeKey = `${shopName}|${npcName}|${it.name}|${costAmt}`.toLowerCase();
        if (!seenTradeKeys.has(dedupeKey)) {
          seenTradeKeys.add(dedupeKey);
          tradeIns.push({
            shopName,
            npc: npcName || 'Exchange Vendor',
            location:
              instanceNames[0] ||
              (shopName && !currencyName?.toLowerCase().includes(shopName.toLowerCase())
                ? shopName
                : 'Regional Exchange Vendor'),
            costsCount: costAmt,
            costCurrency: currencyName || undefined,
            rewardItem: it.name,
            category: 'Other',
          });
        }
      }
    }

    const vendorNpcs: string[] = Array.isArray(it.vendors)
      ? it.vendors.map((vid: any) => npcById.get(String(vid))).filter((v: any): v is string => Boolean(v))
      : [];

    const rawPrice = typeof it.price === 'number' && it.price > 0 ? it.price : 0;
    const gilPurchasePrice = itemId === 4570 ? 250 : rawPrice;
    let vendorPurchases: NonNullable<FFXIVItem['utility']['vendors']> = [];
    if (gilPurchasePrice > 0 && Array.isArray(it.vendors) && it.vendors.length > 0) {
      const vendorObjs = it.vendors
        .map((vid: any) => npcObjById.get(String(vid)))
        .filter((obj: any) => Boolean(obj && obj.n));
      const missingPlaceIds = Array.from(
        new Set<number>(
          vendorObjs
            .flatMap((obj: any) => [Number(obj.l || 0), Number(obj.a || 0)])
            .filter((pid: number) => Number.isInteger(pid) && pid > 0 && !clientPlaceNameCache[pid])
        )
      );
      if (missingPlaceIds.length > 0) {
        await resolveClientPlaceNamesBatch(missingPlaceIds);
      }
      const rawVendorList: VendorPurchaseUtility[] = vendorObjs.map((obj: any) => {
        const lId = Number(obj.l || 0);
        const aId = Number(obj.a || 0);
        const zone = (lId > 0 ? clientPlaceNameCache[lId] : undefined) || 'Unknown Zone';
        const rawSub = aId > 0 ? clientPlaceNameCache[aId] : undefined;
        const subArea = rawSub && rawSub.toLowerCase() !== zone.toLowerCase() ? rawSub : undefined;
        const coords =
          Array.isArray(obj.c) && obj.c.length >= 2
            ? `(X: ${Number(obj.c[0]).toFixed(1)}, Y: ${Number(obj.c[1]).toFixed(1)})`
            : undefined;
        const location = [zone, subArea ? `(${subArea})` : '', coords || '']
          .filter(Boolean)
          .join(' ');
        return {
          npc: String(obj.n).trim(),
          ...(obj.t ? { shopName: String(obj.t).trim() } : {}),
          zone,
          ...(subArea ? { subArea } : {}),
          ...(coords ? { coords } : {}),
          location,
          gilCost: gilPurchasePrice,
        };
      });
      vendorPurchases = mergeAndSortVendors(
        rawVendorList,
        itemId === 4570 ? PHOENIX_DOWN_STARTING_VENDORS : undefined
      );
    } else if (itemId === 4570) {
      vendorPurchases = PHOENIX_DOWN_STARTING_VENDORS;
    }

    const craftRecipes: string[] = Array.isArray(it.craft)
      ? it.craft
          .map((c: any) => {
            const job = CRAFT_JOB_BY_ID[Number(c?.job)];
            const lvl = c?.lvl;
            return job ? `${job} Lv.${lvl || 1}` : null;
          })
          .filter((x: any): x is string => Boolean(x))
      : [];

    const ingredientOfCount =
      it.ingredient_of && typeof it.ingredient_of === 'object'
        ? Object.keys(it.ingredient_of).length
        : 0;

    const questList: NonNullable<FFXIVItem['utility']['quests']> = questEntries.slice(0, 4).map((q) => ({
      questName: q.name,
      type: 'SideQuest',
      location: q.location,
    }));

    const parts: string[] = [];
    let actionLabel: string | undefined;

    if (tradeCurrencyShops.length > 0) {
      actionLabel = 'Token Exchange';
      parts.push(`Exchange at ${tradeCurrencyShops[0]}`);
      if (instanceNames.length > 0) {
        parts.push(`Drops in ${instanceNames.slice(0, 2).join(', ')}`);
      }
    } else {
      if (instanceNames.length > 0) {
        actionLabel = actionLabel || 'Duty / Trial Drop';
        parts.push(`Drops in ${instanceNames.slice(0, 2).join(', ')}`);
      }
      if (tradeShopLabels.length > 0) {
        actionLabel = actionLabel || 'Vendor Exchange';
        parts.push(`Exchanged at ${tradeShopLabels[0]}`);
      }
    }

    if (craftRecipes.length > 0) {
      actionLabel = actionLabel || `Craft (${craftRecipes[0]})`;
      parts.push(`Craftable (${craftRecipes.slice(0, 2).join(', ')})`);
    }
    if (Array.isArray(it.nodes) && it.nodes.length > 0) {
      actionLabel = actionLabel || 'Gathering Node';
      parts.push(`Gathered from ${it.nodes.length} field node${it.nodes.length > 1 ? 's' : ''}`);
    }
    if (vendorNpcs.length > 0) {
      actionLabel = actionLabel || 'NPC Vendor';
      parts.push(`Sold by ${vendorNpcs.slice(0, 2).join(', ')}`);
    } else if (Array.isArray(it.vendors) && it.vendors.length > 0 && parts.length === 0) {
      actionLabel = actionLabel || 'NPC Vendor';
      parts.push(`Sold by ${it.vendors.length} NPC vendor${it.vendors.length > 1 ? 's' : ''}`);
    }
    if (ingredientOfCount > 0) {
      if (!actionLabel) actionLabel = 'Crafting Ingredient';
      parts.push(`Used in ${ingredientOfCount} recipe${ingredientOfCount > 1 ? 's' : ''}`);
    }
    if (questEntries.length > 0) {
      if (!actionLabel) actionLabel = 'Quest Reward';
      parts.push(`Quest: ${questEntries[0].name}${questEntries[0].location ? ` (${questEntries[0].location})` : ''}`);
    }
    if (parts.length === 0 && Array.isArray(it.ventures) && it.ventures.length > 0) {
      actionLabel = 'Retainer Venture';
      parts.push('Obtained via Retainer Ventures');
    }
    if (parts.length === 0 && it.desynth) {
      actionLabel = 'Desynthesis';
      parts.push('Eligible for Desynthesis');
    }

    const meta: GarlandItemAcquisitionMeta = {
      description: stripFFXIVDescriptionMarkup(it.description || ''),
      patch: it.patch,
      uiCategoryId: typeof it.category === 'number' ? it.category : undefined,
      isUntradable: it.unlistable === 1 || it.tradeable === 0,
      isUnique: it.unique === 1,
      canBeHQ: Boolean(it.hq),
      vendorSellPrice: typeof it.sell_price === 'number' ? it.sell_price : 0,
      actionLabel,
      sourceSummary: parts.length > 0 ? parts.join(' · ') : undefined,
      tradeIns: tradeIns.length > 0 ? tradeIns : undefined,
      vendors: vendorPurchases.length > 0 ? vendorPurchases : undefined,
      quests: questList.length > 0 ? questList : undefined,
    };

    garlandAcquisitionCache.set(itemId, meta);
    return meta;
  } catch {
    return null;
  }
}

interface RawSearchCandidate {
  id: number;
  name: string;
  icon: string;
  rawIlvl: number;
  equipLevel: number;
  equipSlotCategory?: number;
  hasEquipSlot: boolean;
  uiCategory?: string;
  classJobCategory?: string;
  description: string;
  patch?: string | number;
  isUntradable?: boolean;
  isUnique?: boolean;
  canBeHQ?: boolean;
  vendorSellPrice?: number;
  rarity?: FFXIVItem['rarity'];
}

// Live Search: searches online XIVAPI v2 + GarlandTools with real descriptions & acquisition notes
export async function searchFFXIVItemsOnline(query: string): Promise<FFXIVItem[]> {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) return [];

  const results: FFXIVItem[] = [];
  const seenIds = new Set<number>();

  // 1. First check local curated database (enrich with cross-ref & clean markup if needed)
  const localMatches = FFXIV_DATABASE.filter(
    (i) => i.name.toLowerCase().includes(trimmed.toLowerCase()) || i.id.toString() === trimmed
  );
  for (const item of localMatches) {
    const crossRef = lookupCatalogCrossReference(item.id, item.name);
    const cleanedDesc = stripFFXIVDescriptionMarkup(item.description);
    results.push({
      ...item,
      description: cleanedDesc || crossRef?.descriptionFallback || item.description,
      utility: {
        ...item.utility,
        tradeIns: item.utility.tradeIns || crossRef?.tradeIns,
        quests: item.utility.quests || crossRef?.quests,
        verdictReason:
          item.utility.verdictReason &&
          !item.utility.verdictReason.startsWith('Resolved from')
            ? item.utility.verdictReason
            : crossRef?.utilityReason || item.utility.verdictReason,
      },
    });
    seenIds.add(item.id);
  }

  // 2. Query XIVAPI v2 (includes Description, ItemUICategory.Name, Icon, IsUntradable, LevelItem)
  //    and GarlandTools search (includes patch version and broad fuzzy matching) in parallel
  const candidatesById = new Map<number, RawSearchCandidate>();
  const escapedQuery = trimmed.replace(/"/g, '');

  const xivV2Promise = (async () => {
    try {
      const v2Url = `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(`Name~"${escapedQuery}"`)}&fields=Name,Icon,LevelItem.value,LevelEquip,EquipSlotCategory,Rarity,ItemUICategory.Name,Description,IsUntradable,IsUnique,PriceLow,CanBeHq,ClassJobCategory.Name&limit=15`;
      const res = await fetchWithTimeout(v2Url, {}, METADATA_FETCH_TIMEOUT_MS);
      if (!res.ok) return;
      const json = await res.json();
      const rows = Array.isArray(json?.results) ? json.results : [];
      for (const row of rows) {
        const id = Number(row?.row_id);
        const f = row?.fields;
        if (!id || seenIds.has(id) || !f?.Name) continue;
        const iconPath = f.Icon?.path_hr1 || f.Icon?.path || '';
        const icon = iconPath
          ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
          : '';
        const rawIlvl = typeof f.LevelItem?.value === 'number' ? f.LevelItem.value : 1;
        const equipSlotId =
          typeof f.EquipSlotCategory?.row_id === 'number'
            ? f.EquipSlotCategory.row_id
            : typeof f.EquipSlotCategory?.value === 'number'
            ? f.EquipSlotCategory.value
            : 0;
        const rawEquip = typeof f.LevelEquip === 'number' ? f.LevelEquip : 0;
        candidatesById.set(id, {
          id,
          name: f.Name,
          icon,
          rawIlvl,
          equipLevel: equipSlotId > 0 ? rawEquip : 0,
          equipSlotCategory: equipSlotId,
          hasEquipSlot: equipSlotId > 0,
          uiCategory: f.ItemUICategory?.fields?.Name || undefined,
          classJobCategory: f.ClassJobCategory?.fields?.Name || undefined,
          description: stripFFXIVDescriptionMarkup(f.Description || ''),
          isUntradable: Boolean(f.IsUntradable),
          isUnique: Boolean(f.IsUnique),
          canBeHQ: Boolean(f.CanBeHq),
          vendorSellPrice: typeof f.PriceLow === 'number' ? f.PriceLow : 0,
          rarity: f.Rarity === 7 ? 'relic' : f.Rarity >= 3 ? 'rare' : 'common',
        });
      }
    } catch {
      // Ignore XIVAPI v2 search errors
    }
  })();

  const garlandSearchPromise = (async () => {
    try {
      const gtRes = await fetchWithTimeout(
        `https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(trimmed)}&lang=en&type=item`,
        {},
        METADATA_FETCH_TIMEOUT_MS
      );
      if (!gtRes.ok) return;
      const gtData = await gtRes.json();
      if (!Array.isArray(gtData)) return;
      for (const entry of gtData.slice(0, 15)) {
        const id = Number(entry.id || entry.obj?.i);
        if (!id || seenIds.has(id)) continue;
        const obj = entry.obj || {};
        const existing = candidatesById.get(id);
        const gtPatch = obj.patch || (typeof obj.p === 'number' ? obj.p : undefined);
        if (existing) {
          if (gtPatch !== undefined && existing.patch === undefined) {
            existing.patch = gtPatch;
          }
          if (obj.unique === 1 && !existing.isUnique) {
            existing.isUnique = true;
          }
        } else {
          const name = entry.value || obj.n || `Item #${id}`;
          const icon = obj.c
            ? `https://www.garlandtools.org/files/icons/item/${obj.c}.png`
            : '';
          candidatesById.set(id, {
            id,
            name,
            icon,
            rawIlvl: typeof obj.l === 'number' ? obj.l : 1,
            equipLevel: typeof obj.e === 'number' ? obj.e : 0,
            hasEquipSlot: typeof obj.e === 'number' && obj.e > 0,
            description: '',
            patch: gtPatch,
            isUnique: obj.unique === 1,
          });
        }
      }
    } catch {
      // Ignore GarlandTools search errors
    }
  })();

  await Promise.all([xivV2Promise, garlandSearchPromise]);

  // Sort candidates so exact/prefix matches appear first before enriching top results
  const lowerQuery = trimmed.toLowerCase();
  const candidates = Array.from(candidatesById.values())
    .sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      const aScore = (aName === lowerQuery ? 100 : aName.startsWith(lowerQuery) ? 50 : 0) + (a.description ? 10 : 0);
      const bScore = (bName === lowerQuery ? 100 : bName.startsWith(lowerQuery) ? 50 : 0) + (b.description ? 10 : 0);
      return bScore - aScore;
    })
    .slice(0, 15);

  // 3. Enrich top 12 remote candidates with GarlandTools item docs (cached) for acquisition, vendor & patch details
  const enrichmentIds = candidates.slice(0, 12).map((c) => c.id);
  const garlandMetaMap = new Map<number, GarlandItemAcquisitionMeta | null>();
  await Promise.all(
    enrichmentIds.map(async (id) => {
      const meta = await fetchGarlandItemAcquisition(id);
      garlandMetaMap.set(id, meta);
    })
  );

  for (const cand of candidates) {
    if (seenIds.has(cand.id)) continue;
    const crossRef = lookupCatalogCrossReference(cand.id, cand.name);
    const garlandMeta = garlandMetaMap.get(cand.id) || null;

    const effectiveUiCat = cand.uiCategory || garlandMeta?.uiCategoryId;
    const rawDescription =
      cand.description ||
      garlandMeta?.description ||
      crossRef?.descriptionFallback ||
      '';
    const cleanedDesc = stripFFXIVDescriptionMarkup(rawDescription);

    const category = mapItemUICategoryToAppCategory(effectiveUiCat, cand.name, cleanedDesc);
    const patchSource = garlandMeta?.patch ?? cand.patch ?? crossRef?.patchVersion;
    const expAndPatch = getExpansionAndPatchForItem(
      cand.name,
      cand.rawIlvl,
      cand.equipLevel,
      patchSource
    );
    const effectiveExpansion = crossRef?.expansion || expAndPatch.expansion;
    const effectivePatch = crossRef?.patchVersion || expAndPatch.patchVersion;

    const relicInfo = identifyRelicWeapon(cand.name);
    const isGearForIlvl = isActualEquippableGear(
      cand.name,
      typeof effectiveUiCat === 'string' ? effectiveUiCat : category,
      cand.equipLevel,
      cleanedDesc
    );
    const itemLevel = isGearForIlvl || cand.hasEquipSlot ? cand.rawIlvl : 0;

    const effectiveUntradable =
      cand.isUntradable !== undefined
        ? cand.isUntradable
        : garlandMeta?.isUntradable !== undefined
        ? garlandMeta.isUntradable
        : crossRef?.isUntradable;

    const cls = classifyFFXIVItem(
      cand.name,
      typeof effectiveUiCat === 'string' ? effectiveUiCat : category,
      cand.rawIlvl,
      cand.equipLevel,
      effectiveUntradable !== undefined ? !effectiveUntradable : !relicInfo,
      cand.canBeHQ ?? garlandMeta?.canBeHQ ?? true,
      true,
      effectivePatch,
      cleanedDesc
    );

    const isUniqueItem = isExplicitlyNonUniqueItem(cand.name, cand.id)
      ? false
      : Boolean(cand.isUnique || garlandMeta?.isUnique || cls.isUnique || relicInfo);
    const isUntradableFinal = Boolean(relicInfo || effectiveUntradable || cls.isUntradable);

    const uiCatLabel =
      typeof effectiveUiCat === 'string' && effectiveUiCat.trim()
        ? effectiveUiCat.trim()
        : category;

    // Build real tooltip description (never "Final Fantasy XIV item (...)")
    const finalDescription =
      cleanedDesc ||
      cls.enhancedDescription ||
      `${uiCatLabel} introduced in ${effectiveExpansion} (Patch ${effectivePatch}).`;

    // Build meaningful acquisition & utility verdict (never "Resolved from FFXIV online catalog.")
    const hasSpecificClassSource =
      cls.sourceCategory !== 'miscellany' &&
      cls.actionDetail &&
      !cls.actionDetail.toLowerCase().startsWith('standard inventory item');

    const verdictLabel = relicInfo
      ? relicInfo.badgeLabel
      : crossRef
      ? crossRef.sourceLabel
      : garlandMeta?.actionLabel
      ? garlandMeta.actionLabel
      : hasSpecificClassSource
      ? cls.actionLabel
      : uiCatLabel;

    const verdictReason = relicInfo
      ? `${relicInfo.series} Relic Weapon (${relicInfo.expansion} Patch ${relicInfo.patchVersion}). Stage ${relicInfo.step}/${relicInfo.totalSteps}: ${relicInfo.stepName}.`
      : crossRef
      ? crossRef.utilityReason
      : garlandMeta?.sourceSummary
      ? garlandMeta.sourceSummary
      : hasSpecificClassSource
      ? `${cls.sourceOrigin} — ${cls.actionDetail}`
      : `${uiCatLabel} · ${effectiveExpansion} (Patch ${effectivePatch})`;

    const item: FFXIVItem = {
      id: cand.id,
      name: cand.name,
      icon: cand.icon || getSmartIconFallback(cand.name, cand.id),
      itemLevel,
      equipLevel: cand.equipLevel,
      ...(typeof cand.equipSlotCategory === 'number' ? { equipSlotCategory: cand.equipSlotCategory } : {}),
      uiCategory: typeof effectiveUiCat === 'string' ? effectiveUiCat : undefined,
      classJobCategory: cand.classJobCategory,
      rarity: relicInfo ? 'relic' : cand.rarity || 'common',
      category,
      description: finalDescription,
      stackSize: category === 'Gear & Glamour' || isUniqueItem ? 1 : 999,
      canBeHQ: cand.canBeHQ ?? garlandMeta?.canBeHQ ?? true,
      utility: {
        expansion: effectiveExpansion,
        patchVersion: effectivePatch,
        sourceOrigin: crossRef?.sourceLabel || garlandMeta?.actionLabel || cls.sourceOrigin,
        sourceBadge: cls.sourceBadge,
        actionLabel: verdictLabel,
        actionDetail: verdictReason,
        tradeIns: crossRef?.tradeIns || garlandMeta?.tradeIns,
        ...(crossRef?.vendors || garlandMeta?.vendors
          ? { vendors: crossRef?.vendors || garlandMeta?.vendors }
          : {}),
        quests: crossRef?.quests || garlandMeta?.quests,
        verdict: relicInfo
          ? 'glamour_priority'
          : isUntradableFinal
          ? category === 'Gear & Glamour'
            ? 'gc_turnin'
            : 'raid_exchange'
          : category === 'Gear & Glamour'
          ? 'gc_turnin'
          : 'high_value_craft',
        verdictLabel,
        verdictReason,
        isUnique: isUniqueItem,
        isGlamourEligible: Boolean(relicInfo || category === 'Gear & Glamour'),
        isArmoireEligible: Boolean(cls.isArmoireEligible),
        isUntradable: isUntradableFinal,
        marketBoard: {
          isTradable: !isUntradableFinal,
          marketEstimateGil: 0,
          vendorSellPrice: isVendorUnsellableItem(
            cand.name,
            category,
            cls.sourceCategory,
            cls.sourceBadge,
            isUntradableFinal,
            finalDescription
          )
            ? 0
            : cand.vendorSellPrice ?? garlandMeta?.vendorSellPrice ?? 0,
          isLiveUniversalis: false,
        },
      },
    };

    results.push(item);
    seenIds.add(cand.id);
    saveToLocalCache(item);
  }

  return results;
}

// Batch resolve items from our server proxy with Garland fallback
export async function batchResolveItemsFromServer(itemIds: number[]): Promise<Record<number, Partial<FFXIVItem>>> {
  if (!itemIds || itemIds.length === 0) return {};
  const unique = Array.from(new Set(itemIds.filter((id) => id && id > 0)));
  if (unique.length === 0) return {};

  const resolvedMap: Record<number, Partial<FFXIVItem>> = {};

  try {
    const res = await apiFetch('/api/items/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: unique }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.items) {
        Object.entries(data.items).forEach(([idStr, rawItem]: [string, any]) => {
          const id = Number(idStr);
          const name = rawItem.name || `Item #${id}`;
          if (name.startsWith('Item #')) return; // Do not accept unresolved names
          if (Array.isArray(rawItem.sortTuple) && rawItem.sortTuple.length === 4) {
            registerFfxivSortMeta(id, rawItem.sortTuple as [number, number, number, number]);
            resolvedSortMetaIds.add(id);
          }
          const cleanedRawDesc = stripFFXIVDescriptionMarkup(rawItem.description);
          const crossRef = lookupCatalogCrossReference(id, name);
          const effectiveDesc = cleanedRawDesc || crossRef?.descriptionFallback || '';
          const cat = mapItemUICategoryToAppCategory(
            rawItem.uiCategory || rawItem.category,
            name,
            effectiveDesc
          );
          const icon = rawItem.icon || getSmartIconFallback(name, id);
          const rawIlvl = rawItem.itemLevel || (Array.isArray(rawItem.sortTuple) ? rawItem.sortTuple[3] : 0) || 1;
          const equipLevel = cat === 'Gear & Glamour' ? (rawItem.equipLevel || 0) : 0;
          const expAndPatch = getExpansionAndPatchForItem(name, rawIlvl, equipLevel, rawItem.patchVersion || rawItem.patch || crossRef?.patchVersion);
          const isGearForIlvl = isActualEquippableGear(name, cat, equipLevel, effectiveDesc);
          const ilvl = isGearForIlvl ? rawIlvl : 0;

          const rawIsTradable =
            rawItem.isUntradable !== undefined ? !Boolean(rawItem.isUntradable) : undefined;
          const cls = classifyFFXIVItem(
            name,
            rawItem.uiCategory || cat,
            rawIlvl,
            equipLevel,
            rawIsTradable,
            rawItem.canBeHQ ?? true,
            true,
            rawItem.patchVersion || rawItem.patch || crossRef?.patchVersion,
            effectiveDesc
          );
          const isUntradable = Boolean(rawItem.isUntradable || cls.isUntradable);
          const isUniqueItem = isExplicitlyNonUniqueItem(name, id)
            ? false
            : Boolean(rawItem.isUnique || cls.isUnique);

          const itemObj: Partial<FFXIVItem> = {
            id,
            name,
            icon,
            itemLevel: ilvl,
            equipLevel,
            ...(typeof rawItem.equipSlotCategory === 'number' ? { equipSlotCategory: rawItem.equipSlotCategory } : {}),
            uiCategory: rawItem.uiCategory,
            classJobCategory: rawItem.classJobCategory,
            dyeCount: typeof rawItem.dyeCount === 'number' ? rawItem.dyeCount : undefined,
            rarity: rawItem.rarity || 'common',
            category: cat,
            description:
              effectiveDesc ||
              cls.enhancedDescription ||
              `${rawItem.uiCategory || cat} · ${expAndPatch.expansion} (Patch ${expAndPatch.patchVersion})`,
            canBeHQ: rawItem.canBeHQ ?? true,
            stackSize: cat === 'Gear & Glamour' || isUniqueItem ? 1 : 999,
            ...(rawItem.actualStats ? { actualStats: rawItem.actualStats } : {}),
            utility: {
              expansion: crossRef?.expansion || expAndPatch.expansion,
              patchVersion: crossRef?.patchVersion || expAndPatch.patchVersion,
              tradeIns: crossRef?.tradeIns,
              quests: crossRef?.quests,
              verdict: cat === 'Gear & Glamour' ? 'gc_turnin' : (isUntradable ? 'raid_exchange' : 'high_value_craft'),
              verdictLabel: crossRef ? crossRef.sourceLabel : cat === 'Gear & Glamour' ? 'Gear / GC Seals' : cls.actionLabel,
              verdictReason: crossRef
                ? crossRef.utilityReason
                : `${cls.sourceOrigin} — ${cls.actionDetail}`,
              isUnique: isUniqueItem,
              isUntradable,
              marketBoard: {
                isTradable: !isUntradable,
                marketEstimateGil: 0,
                vendorSellPrice: isVendorUnsellableItem(
                  name,
                  cat,
                  cls.sourceCategory,
                  cls.sourceBadge,
                  isUntradable,
                  effectiveDesc
                )
                  ? 0
                  : (rawItem.vendorSellPrice || 0),
                isLiveUniversalis: false,
              },
            },
          };
          resolvedMap[id] = itemObj;
          saveToLocalCache(itemObj as FFXIVItem);
        });
      }
    }
  } catch (e) {
    console.warn('[Item Resolver] Server batch resolve error:', e);
  }

  // Client-side fallback for any IDs still missing
  const missingIds = unique.filter((id) => !resolvedMap[id]);
  if (missingIds.length > 0) {
    await Promise.all(
      missingIds.slice(0, 30).map(async (id) => {
        try {
          const gRes = await fetchWithTimeout(
            `https://www.garlandtools.org/db/doc/item/en/3/${id}.json`,
            {},
            METADATA_FETCH_TIMEOUT_MS
          );
          if (gRes.ok) {
            const gData = await gRes.json();
            if (gData && gData.item && gData.item.name) {
              const it = gData.item;
              const name = it.name;
              const iconNum = it.icon;
              const icon = iconNum ? `https://www.garlandtools.org/files/icons/item/${iconNum}.png` : getSmartIconFallback(name, id);
              const rawIlvl = it.ilvl || 1;
              const equipLevel = Number(it.slot) > 0 ? (it.elvl || 1) : 0;
              const cleanedGtDesc = stripFFXIVDescriptionMarkup(it.description);
              const crossRef = lookupCatalogCrossReference(id, name);
              const effectiveDesc = cleanedGtDesc || crossRef?.descriptionFallback || '';
              const cat = mapItemUICategoryToAppCategory(it.category ?? (Number(it.slot) > 0 ? 'Gear & Glamour' : undefined), name, effectiveDesc);
              const expAndPatch = getExpansionAndPatchForItem(name, rawIlvl, equipLevel, it.patch || crossRef?.patchVersion);
              const isGearForIlvl = isActualEquippableGear(name, cat, equipLevel, effectiveDesc);
              const ilvl = isGearForIlvl ? rawIlvl : 0;
              const gtUntradable = it.unlistable === 1 || it.tradeable === 0;
              const cls = classifyFFXIVItem(name, it.category ?? cat, rawIlvl, equipLevel, !gtUntradable, Boolean(it.hq), true, it.patch || crossRef?.patchVersion, effectiveDesc);
              const isUntradable = gtUntradable || cls.isUntradable;
              const isUniqueItem = isExplicitlyNonUniqueItem(name, id)
                ? false
                : Boolean(it.unique === 1 || cls.isUnique);

              const actualStats = extractGarlandActualStats(it, isSoulCrystalItem({ name }));

              const itemObj: Partial<FFXIVItem> = {
                id,
                name,
                icon,
                itemLevel: ilvl,
                equipLevel,
                rarity: it.rarity >= 3 ? 'rare' : 'common',
                category: cat,
                description:
                  effectiveDesc ||
                  cls.enhancedDescription ||
                  `${cat} · ${expAndPatch.expansion} (Patch ${expAndPatch.patchVersion})`,
                canBeHQ: Boolean(it.hq),
                stackSize: cat === 'Gear & Glamour' || isUniqueItem ? 1 : 999,
                ...(actualStats ? { actualStats } : {}),
                utility: {
                  expansion: crossRef?.expansion || expAndPatch.expansion,
                  patchVersion: crossRef?.patchVersion || expAndPatch.patchVersion,
                  tradeIns: crossRef?.tradeIns,
                  quests: crossRef?.quests,
                  verdict: cat === 'Gear & Glamour' ? 'gc_turnin' : (isUntradable ? 'raid_exchange' : 'high_value_craft'),
                  verdictLabel: crossRef ? crossRef.sourceLabel : cat === 'Gear & Glamour' ? 'Gear / GC Seals' : cls.actionLabel,
                  verdictReason: crossRef
                    ? crossRef.utilityReason
                    : `${cls.sourceOrigin} — ${cls.actionDetail}`,
                  isUnique: isUniqueItem,
                  isUntradable,
                  marketBoard: {
                    isTradable: !isUntradable,
                    marketEstimateGil: 0,
                    vendorSellPrice: isVendorUnsellableItem(
                      name,
                      cat,
                      cls.sourceCategory,
                      cls.sourceBadge,
                      isUntradable,
                      effectiveDesc
                    )
                      ? 0
                      : (it.sell_price || 0),
                    isLiveUniversalis: false,
                  },
                },
              };
              resolvedMap[id] = itemObj;
              saveToLocalCache(itemObj as FFXIVItem);
            }
          }
        } catch {
          // Ignore Garland fallback errors
        }
      })
    );
  }

  return resolvedMap;
}

// Background batch enrichment for inventory items with session deduplication
const enrichedSlotIds = new Set<string>();
const resolvedSortMetaIds = new Set<number>();
const verifiedIlvlItemIds = new Set<number>();

export function hasVerifiedItemLevel(itemId: number): boolean {
  return verifiedIlvlItemIds.has(itemId);
}

export function isSuspectPoisonedIlvl400(itemLevel?: number | null, name?: string | null): boolean {
  return (itemLevel || 0) === 400 && !/\b(scaevan|omega|fae|voeburtite)\b/i.test(name || '');
}

export function isSlotMissingCanonicalLevelItem(slot: InventorySlot): boolean {
  if (!slot || !slot.item) return false;
  const item = slot.item;
  const isGlamOrGearContainer =
    slot.location === 'armoire' ||
    slot.location === 'glamour_dresser' ||
    slot.location === 'armory_chest' ||
    item.category === 'Gear & Glamour';
  if (!isGlamOrGearContainer) return false;
  if ((item.uiCategory || '').toLowerCase() === 'outfits') return false;
  if (isSuspectPoisonedIlvl400(item.itemLevel, item.name)) {
    return !verifiedIlvlItemIds.has(slot.itemId);
  }
  if ((item.itemLevel || 0) > 1) return false;
  return !verifiedIlvlItemIds.has(slot.itemId);
}

export async function enrichInventoryItems(
  slots: InventorySlot[],
  onUpdate: (updatedSlots: InventorySlot[]) => void,
  dataCenter = 'North-America'
) {
  if (!slots || slots.length === 0) return;

  // Filter slots that haven't been successfully enriched with real names, canonical LevelItem, or sort metadata
  const uncheckedSlots = slots.filter((slot) => {
    if (!slot || !slot.id || !slot.item) return false;
    // Always re-check slots that still have placeholder "Item #" names or missing icons
    if (!slot.item.name || slot.item.name.startsWith('Item #')) return true;
    if (isGenericPlaceholderIcon(slot.item.icon)) return true;
    if (isSlotMissingCanonicalLevelItem(slot)) return true;
    if (
      (slot.location === 'saddlebag' || slot.location.startsWith('retainer_') || slot.location === 'armory_chest') &&
      !resolvedSortMetaIds.has(slot.itemId)
    ) {
      return true;
    }
    return !enrichedSlotIds.has(slot.id);
  });
  if (uncheckedSlots.length === 0) return;

  // Mark valid named slots as checked
  slots.forEach((s) => {
    if (s?.id && s.item?.name && !s.item.name.startsWith('Item #')) {
      enrichedSlotIds.add(s.id);
    }
  });

  let hasImmediateFixes = false;
  const immediateSlots = slots.map((slot) => {
    if (!slot || !slot.item) return slot;
    const { item } = slot;
    const hasSpecificName = item.name && item.name.trim() !== '' && !item.name.startsWith('Item #');

    // 1. Instant local database / memory cache check by primary itemId FIRST
    let dbMatch: FFXIVItem | undefined = undefined;
    if (slot.itemId && slot.itemId > 0) {
      dbMatch = ffxivDbById.get(slot.itemId) || itemMemoryCache.get(slot.itemId);
    }
    // 2. Fallback to lookup by Name only when no canonical ID match exists
    if (!dbMatch && hasSpecificName) {
      const nameCandidate = ffxivDbByName.get(item.name.toLowerCase().trim());
      if (nameCandidate && (!slot.itemId || slot.itemId <= 0 || nameCandidate.id === slot.itemId || (nameCandidate.itemLevel || 0) > 1)) {
        dbMatch = nameCandidate;
      }
    }

    if (dbMatch) {
      const isPlaceholderName = !item.name || item.name.startsWith('Item #');
      const hasValidExistingIcon = Boolean(item.icon && !isGenericPlaceholderIcon(item.icon));
      const bestIcon = hasValidExistingIcon ? item.icon : (!isGenericPlaceholderIcon(dbMatch.icon) ? dbMatch.icon : '');
      const realId = (slot.itemId && slot.itemId > 0) ? slot.itemId : dbMatch.id;
      const itemHasPoisoned400 = isSuspectPoisonedIlvl400(item.itemLevel, item.name);
      const bestIlvl =
        !itemHasPoisoned400 && item.itemLevel && item.itemLevel > 1
          ? item.itemLevel
          : dbMatch.itemLevel;
      if (bestIlvl > 1 && !isSuspectPoisonedIlvl400(bestIlvl, item.name)) {
        verifiedIlvlItemIds.add(realId);
      }
      const currentVendorPrice = getNpcSellPrice(item);
      const dbVendorPrice = getNpcSellPrice(dbMatch);
      const bestVendorPrice = Math.max(currentVendorPrice, dbVendorPrice);
      const isMismatched =
        isPlaceholderName ||
        item.icon !== bestIcon ||
        item.category !== dbMatch.category ||
        itemHasPoisoned400 ||
        (bestIlvl > 1 && item.itemLevel !== bestIlvl) ||
        (currentVendorPrice === 0 && bestVendorPrice > 0);

      if (isMismatched) {
        hasImmediateFixes = true;
        return {
          ...slot,
          itemId: realId,
          item: {
            ...item,
            ...dbMatch,
            id: realId,
            icon: bestIcon,
            itemLevel: bestIlvl,
            equipLevel: Math.max(item.equipLevel || 0, dbMatch.equipLevel || 0),
            uiCategory: dbMatch.uiCategory || item.uiCategory,
            canBeHQ: slot.isHQ ? true : dbMatch.canBeHQ,
            utility: {
              ...dbMatch.utility,
              ...item.utility,
              isUntradable: Boolean(dbMatch.utility?.isUntradable || item.utility?.isUntradable),
              marketBoard: (() => {
                const untradable = Boolean(
                  dbMatch.utility?.isUntradable ||
                  item.utility?.isUntradable ||
                  dbMatch.utility?.marketBoard?.isTradable === false
                );
                const keepLive = !untradable && Boolean(item.utility?.marketBoard?.isLiveUniversalis);
                return {
                  ...dbMatch.utility.marketBoard,
                  ...(item.utility?.marketBoard || {}),
                  isTradable: untradable ? false : (dbMatch.utility.marketBoard?.isTradable ?? true),
                  marketEstimateGil: keepLive ? (item.utility?.marketBoard?.marketEstimateGil || 0) : 0,
                  vendorSellPrice: bestVendorPrice,
                  isLiveUniversalis: keepLive,
                };
              })(),
            },
          },
        };
      }
    }
    return slot;
  });

  if (hasImmediateFixes) {
    onUpdate(immediateSlots);
  }

  const currentWorkingSlots = hasImmediateFixes ? immediateSlots : slots;
  
  // Identify all slots that are missing names (Item #...), missing/placeholder icons, missing canonical LevelItem (e.g., cached ilvl 1 Armoire/Glamour items), missing uiCategory, or need container sortTuple resolution
  const slotsNeedingServerResolve = currentWorkingSlots.filter((slot) => {
    if (!slot || !slot.item) return false;
    const { item } = slot;
    const isUnnamed = !item.name || item.name.startsWith('Item #');
    const isMissingIcon = isGenericPlaceholderIcon(item.icon);
    const needsCategoryVerify =
      !item.uiCategory &&
      (item.itemLevel <= 1 ||
        item.category === 'Miscellany & Salvage' ||
        (item.category === 'Gear & Glamour' && (item.equipLevel || 0) <= 1));
    const needsJobCategoryForGear =
      (!item.classJobCategory || !item.uiCategory) &&
      (item.category === 'Gear & Glamour' || Boolean(slot.armorySlot)) &&
      (slot.location === 'armory_chest' ||
        slot.location.startsWith('inventory_') ||
        slot.location === 'saddlebag' ||
        slot.location.startsWith('retainer_'));
    const needsEquipLevelBackfill =
      item.category === 'Gear & Glamour' && (item.itemLevel || 0) >= 50 && (item.equipLevel || 0) <= 1;
    const needsIlvlBackfill = isSlotMissingCanonicalLevelItem(slot);
    const needsSortMeta =
      (slot.location === 'saddlebag' || slot.location.startsWith('retainer_') || slot.location === 'armory_chest') &&
      !resolvedSortMetaIds.has(slot.itemId);
    return isUnnamed || isMissingIcon || needsCategoryVerify || needsJobCategoryForGear || needsEquipLevelBackfill || needsIlvlBackfill || needsSortMeta;
  });

  if (slotsNeedingServerResolve.length > 0) {
    const uniqueIdsToResolve = Array.from(new Set(slotsNeedingServerResolve.map((s) => s.itemId)));
    const CHUNK_SIZE = 100;
    const accumulatedResolved: Record<number, Partial<FFXIVItem>> = {};

    for (let i = 0; i < uniqueIdsToResolve.length; i += CHUNK_SIZE) {
      const chunkIds = uniqueIdsToResolve.slice(i, i + CHUNK_SIZE);
      const resolvedBatch = await batchResolveItemsFromServer(chunkIds);
      Object.assign(accumulatedResolved, resolvedBatch);
      chunkIds.forEach((id) => {
        if (resolvedBatch[id]) {
          verifiedIlvlItemIds.add(id);
        }
      });

      if (Object.keys(resolvedBatch).length > 0) {
        let batchMutatedFields = false;
        const updatedAfterBatch = currentWorkingSlots.map((slot) => {
          const resolved = accumulatedResolved[slot.itemId];
          if (resolved && resolved.name && !resolved.name.startsWith('Item #')) {
            const nextId = resolved.id || slot.itemId;
            const nextName = resolved.name;
            const nextIcon = resolved.icon || slot.item.icon;
            const nextCategory = resolved.category || slot.item.category;
            const nextUiCategory = resolved.uiCategory ?? slot.item.uiCategory;
            const nextClassJobCategory = resolved.classJobCategory ?? slot.item.classJobCategory;
            const nextEquipSlotCategory = resolved.equipSlotCategory ?? slot.item.equipSlotCategory;
            const nextIlvl =
              typeof resolved.itemLevel === 'number' && resolved.itemLevel > 0
                ? resolved.itemLevel
                : slot.item.itemLevel;
            const nextEquip = resolved.equipLevel ?? slot.item.equipLevel;
            const nextUntradable = Boolean(
              resolved.utility?.isUntradable ||
              resolved.utility?.marketBoard?.isTradable === false ||
              slot.item.utility?.isUntradable
            );
            const prevUntradable = Boolean(slot.item.utility?.isUntradable);

            if (
              slot.itemId !== nextId ||
              slot.item.name !== nextName ||
              slot.item.icon !== nextIcon ||
              slot.item.category !== nextCategory ||
              slot.item.uiCategory !== nextUiCategory ||
              slot.item.classJobCategory !== nextClassJobCategory ||
              slot.item.equipSlotCategory !== nextEquipSlotCategory ||
              slot.item.itemLevel !== nextIlvl ||
              slot.item.equipLevel !== nextEquip ||
              prevUntradable !== nextUntradable
            ) {
              batchMutatedFields = true;
            }

            return {
              ...slot,
              itemId: nextId,
              item: {
                ...slot.item,
                ...resolved,
                itemLevel: nextIlvl,
                utility: {
                  ...slot.item.utility,
                  ...(resolved.utility || {}),
                  marketBoard: (() => {
                    const untradable = nextUntradable;
                    const keepLive = !untradable && Boolean(slot.item.utility?.marketBoard?.isLiveUniversalis);
                    return {
                      ...slot.item.utility?.marketBoard,
                      ...(resolved.utility?.marketBoard || {}),
                      isTradable: untradable ? false : (resolved.utility?.marketBoard?.isTradable ?? true),
                      marketEstimateGil: keepLive ? (slot.item.utility?.marketBoard?.marketEstimateGil || 0) : 0,
                      isLiveUniversalis: keepLive,
                    };
                  })(),
                },
              },
            };
          }
          return slot;
        });
        if (batchMutatedFields) {
          onUpdate(updatedAfterBatch);
        }
        currentWorkingSlots.splice(0, currentWorkingSlots.length, ...updatedAfterBatch);
      }
    }
  }

  // Find slots that still need remote enrichment
  const slotsToEnrich = currentWorkingSlots.filter((slot) => {
    if (!slot || !slot.item) return false;
    const { item } = slot;

    const hasMissingIcon = isGenericPlaceholderIcon(item.icon);
    const isGear = item.category === 'Gear & Glamour';
    const hasSuspectIlvl =
      isGear &&
      ((isSuspectPoisonedIlvl400(item.itemLevel, item.name) && !verifiedIlvlItemIds.has(slot.itemId)) ||
        (item.itemLevel <= 1 &&
          (item.uiCategory || '').toLowerCase() !== 'outfits' &&
          !verifiedIlvlItemIds.has(slot.itemId)));

    return hasMissingIcon || hasSuspectIlvl;
  });

  if (slotsToEnrich.length === 0) return;

  const updatedSlotsMap = new Map<string, InventorySlot>();

  // Process in small batches of 5 items
  for (let i = 0; i < Math.min(slotsToEnrich.length, 25); i += 5) {
    const chunk = slotsToEnrich.slice(i, i + 5);
    await Promise.all(
      chunk.map(async (slot) => {
        try {
          const liveData = await fetchLiveItemData(slot.itemId, slot.item.name, dataCenter);
          if (liveData) {
            verifiedIlvlItemIds.add(liveData.id || slot.itemId);
            const enrichedSlot: InventorySlot = {
              ...slot,
              itemId: liveData.id || slot.itemId,
              item: {
                ...slot.item,
                ...liveData,
                utility: {
                  ...slot.item.utility,
                  ...(liveData.utility || {}),
                  marketBoard: (() => {
                    const untradable = Boolean(
                      liveData.utility?.isUntradable ||
                      liveData.utility?.marketBoard?.isTradable === false ||
                      slot.item.utility?.isUntradable
                    );
                    const liveHasNewPrice = !untradable && Boolean(liveData.utility?.marketBoard?.isLiveUniversalis);
                    const existingLivePrice = !untradable && Boolean(slot.item.utility?.marketBoard?.isLiveUniversalis);
                    return {
                      ...slot.item.utility?.marketBoard,
                      ...(liveData.utility?.marketBoard || {}),
                      isTradable: untradable ? false : (liveData.utility?.marketBoard?.isTradable ?? true),
                      marketEstimateGil: liveHasNewPrice
                        ? (liveData.utility?.marketBoard?.marketEstimateGil || 0)
                        : existingLivePrice
                          ? (slot.item.utility?.marketBoard?.marketEstimateGil || 0)
                          : 0,
                      isLiveUniversalis: liveHasNewPrice || existingLivePrice,
                    };
                  })(),
                },
              },
            };
            updatedSlotsMap.set(slot.id, enrichedSlot);
          }
        } catch (e) {
          // Ignore individual sync errors
        }
      })
    );
  }

  if (updatedSlotsMap.size > 0) {
    const finalSlots = currentWorkingSlots.map((s) => updatedSlotsMap.get(s.id) || s);
    onUpdate(finalSlots);
  }
}

// Helper to extract items from any nested or multi-container payload (Bags, Saddlebag, Retainers, Armory, etc.)
export function extractAllInventoryItems(payload: any): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  const collected: any[] = [];

  const containerSections = [
    { keys: ['saddleBag', 'saddlebag', 'SaddleBag', 'Saddlebag', 'chocoboSaddleBag', 'chocoboSaddlebag', 'ChocoboSaddleBag', 'ChocoboSaddlebag', 'chocobo', 'Chocobo', 'csb', 'CSB', 'saddleBags', 'SaddleBags'], defaultLoc: 'saddlebag' },
    { keys: ['armouryChest', 'armoryChest', 'ArmouryChest', 'ArmoryChest', 'armoury', 'armory', 'Armoury', 'Armory', 'equipment', 'Equipment', 'gear', 'Gear'], defaultLoc: 'armory_chest' },
    { keys: ['freeCompany', 'FreeCompany', 'fcChest', 'FcChest', 'fcInventory', 'companyChest'], defaultLoc: 'fc_chest' },
    { keys: ['glamourDresser', 'GlamourDresser', 'glamour_dresser', 'glamour', 'Glamour', 'dresser', 'Dresser', 'miragePrismBox', 'mirageBox', 'prismBox', 'PrismBox'], defaultLoc: 'glamour_dresser' },
    { keys: ['armoire', 'Armoire', 'cabinet', 'Cabinet'], defaultLoc: 'armoire' },
    { keys: ['inventory', 'Inventory', 'mainInventory', 'MainInventory', 'bags', 'Bags', 'playerInventory', 'bagItems'], defaultLoc: 'inventory_1' },
    { keys: ['bag0', 'Bag0', 'inv0', 'Inv0', 'tab0', 'Tab0', 'page0', 'Page0'], defaultLoc: 'inventory_1' },
    { keys: ['bag1', 'Bag1', 'inv1', 'Inv1', 'tab1', 'Tab1', 'page1', 'Page1'], defaultLoc: 'inventory_1' },
    { keys: ['bag2', 'Bag2', 'inv2', 'Inv2', 'tab2', 'Tab2', 'page2', 'Page2'], defaultLoc: 'inventory_2' },
    { keys: ['bag3', 'Bag3', 'inv3', 'Inv3', 'tab3', 'Tab3', 'page3', 'Page3'], defaultLoc: 'inventory_3' },
    { keys: ['bag4', 'Bag4', 'inv4', 'Inv4', 'tab4', 'Tab4', 'page4', 'Page4'], defaultLoc: 'inventory_4' },
    { keys: ['saddleBag0', 'SaddleBag0', 'saddlebag0', 'saddle0', 'Saddle0'], defaultLoc: 'saddlebag' },
    { keys: ['saddleBag1', 'SaddleBag1', 'saddlebag1', 'saddle1', 'Saddle1'], defaultLoc: 'saddlebag' },
  ];

  const processedKeys = new Set([
    'character', 'Character', 'player', 'Player', 'playerName', 'PlayerName',
    'world', 'World', 'server', 'Server', 'worldName', 'WorldName',
    'timestamp', 'Timestamp', 'receivedAt', 'type', 'Type', 'channel', 'Channel',
    'equipped', 'Equipped', 'equippedGear', 'EquippedGear',
    'retainerNames', 'RetainerNames', 'data', 'payload'
  ]);

  // 1. Process container sections
  for (const section of containerSections) {
    for (const key of section.keys) {
      if (Array.isArray(payload[key])) {
        processedKeys.add(key);
        for (const item of payload[key]) {
          if (item && typeof item === 'object') {
            const rawSlot = typeof item.slot === 'number' ? item.slot : typeof item.Slot === 'number' ? item.Slot : undefined;
            let computedLoc = item.location || item.Location || item.container || item.Container || item.bag || item.Bag;
            if (!computedLoc) {
              if (section.defaultLoc === 'inventory_1' && typeof rawSlot === 'number') {
                if (rawSlot >= 105) computedLoc = 'inventory_4';
                else if (rawSlot >= 70) computedLoc = 'inventory_3';
                else if (rawSlot >= 35) computedLoc = 'inventory_2';
                else computedLoc = 'inventory_1';
              } else {
                computedLoc = section.defaultLoc;
              }
            }
            collected.push({
              ...item,
              location: computedLoc,
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      }
    }
  }

  // 2. Process retainers (all 7 pages: 10000..10006 / RetainerPage1..7 -> slots 0..174)
  const retainerKeys = ['retainers', 'Retainers', 'retainerItems', 'RetainerItems', 'retainerInventory', 'RetainerInventory'];
  const isRetainerPageOnlyLabel = (val: unknown): boolean => {
    if (val === undefined || val === null || val === '') return false;
    const s = String(val).trim().toLowerCase();
    return /^retainer[\s_-]*page[\s_-]*[1-7]$/i.test(s) || (/^\d+$/.test(s) && Number(s) >= 10000 && Number(s) <= 10069);
  };
  const collectRetainerContainerItems = (retObj: any, defaultLoc: string, defaultName: string, defaultRetainerId?: string | number) => {
    const parentRetId = retObj?.retainerId ?? retObj?.RetainerId ?? retObj?.retainer_id ?? retObj?.id ?? retObj?.Id ?? defaultRetainerId;
    const directItems = Array.isArray(retObj)
      ? retObj
      : Array.isArray(retObj?.items)
        ? retObj.items
        : Array.isArray(retObj?.Items)
          ? retObj.Items
          : Array.isArray(retObj?.inventory)
            ? retObj.inventory
            : [];

    for (const item of directItems) {
      if (item && typeof item === 'object') {
        const rawItemLoc = item.location || item.Location;
        const resolvedItemLoc = !rawItemLoc || isRetainerPageOnlyLabel(rawItemLoc) ? defaultLoc : rawItemLoc;
        const pageInfo = getRetainerPageInfo(
          item.containerId ?? item.ContainerId ?? item.container_id ?? item.inventoryType ?? item.InventoryType,
          rawItemLoc
        );
        collected.push({
          ...item,
          retainerId: item.retainerId ?? item.RetainerId ?? item.retainer_id ?? parentRetId,
          retainerName: item.retainerName || item.RetainerName || defaultName,
          location: resolvedItemLoc,
          containerId: item.containerId ?? item.ContainerId ?? item.container_id ?? item.inventoryType ?? item.InventoryType ?? pageInfo?.containerId,
          armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
        });
      }
    }

    const retEquippedItems =
      retObj?.equipped ||
      retObj?.Equipped ||
      retObj?.equippedGear ||
      retObj?.EquippedGear ||
      retObj?.retainerEquipped ||
      retObj?.RetainerEquipped;
    if (Array.isArray(retEquippedItems)) {
      for (const eqItem of retEquippedItems) {
        if (eqItem && typeof eqItem === 'object') {
          const rName = eqItem.retainerName || eqItem.RetainerName || defaultName;
          collected.push({
            ...eqItem,
            retainerId: eqItem.retainerId ?? eqItem.RetainerId ?? eqItem.retainer_id ?? parentRetId ?? defaultLoc,
            retainerName: rName,
            containerLabel: eqItem.containerLabel || eqItem.ContainerLabel || (rName ? `${rName} (Equipped)` : undefined),
            location: 'retainer_equipped',
            containerId: eqItem.containerId ?? eqItem.ContainerId ?? 10007,
            armorySlot: eqItem.armorySlot || eqItem.ArmorySlot || eqItem.compartment || eqItem.Compartment,
          });
        }
      }
    }

    const pages = retObj?.pages || retObj?.Pages;
    if (Array.isArray(pages)) {
      pages.forEach((pageData: any, pageIdx: number) => {
        const pageItems = Array.isArray(pageData)
          ? pageData
          : Array.isArray(pageData?.items)
            ? pageData.items
            : Array.isArray(pageData?.Items)
              ? pageData.Items
              : [];
        const pageCid = pageData?.containerId ?? pageData?.ContainerId ?? (pageIdx < 7 ? 10000 + pageIdx : undefined);
        for (const item of pageItems) {
          if (item && typeof item === 'object') {
            const rawSlot = item.slot ?? item.Slot ?? item.slotIndex ?? item.SlotIndex;
            const parsedSlot = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
            const normalizedPageSlot = !isNaN(parsedSlot) && parsedSlot >= 0 && parsedSlot < 25 ? pageIdx * 25 + parsedSlot : rawSlot;
            const rawItemLoc = item.location || item.Location;
            const resolvedItemLoc = !rawItemLoc || isRetainerPageOnlyLabel(rawItemLoc) ? defaultLoc : rawItemLoc;
            collected.push({
              ...item,
              slot: normalizedPageSlot ?? item.slot,
              page: item.page ?? item.Page ?? pageIdx,
              containerId: item.containerId ?? item.ContainerId ?? item.container_id ?? item.inventoryType ?? item.InventoryType ?? pageCid,
              retainerId: item.retainerId ?? item.RetainerId ?? item.retainer_id ?? parentRetId,
              retainerName: item.retainerName || item.RetainerName || defaultName,
              location: resolvedItemLoc,
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      });
    } else if (retObj && typeof retObj === 'object' && !Array.isArray(retObj)) {
      // Support page1..page7, RetainerPage1..7, retainer_page_1..7, and container IDs 10000..10006
      for (let pageIdx = 0; pageIdx < 7; pageIdx++) {
        const pNum = pageIdx + 1;
        const cidKey = String(10000 + pageIdx);
        const pageVal =
          retObj[`page${pNum}`] ||
          retObj[`Page${pNum}`] ||
          retObj[`retainerPage${pNum}`] ||
          retObj[`RetainerPage${pNum}`] ||
          retObj[`retainer_page_${pNum}`] ||
          retObj[`Retainer_Page_${pNum}`] ||
          retObj[cidKey] ||
          pages?.[`page${pNum}`] ||
          pages?.[`Page${pNum}`] ||
          pages?.[`retainerPage${pNum}`] ||
          pages?.[`RetainerPage${pNum}`] ||
          pages?.[`retainer_page_${pNum}`] ||
          pages?.[cidKey] ||
          pages?.[String(pNum)] ||
          pages?.[String(pageIdx)];
        const pageItems = Array.isArray(pageVal)
          ? pageVal
          : Array.isArray(pageVal?.items)
            ? pageVal.items
            : Array.isArray(pageVal?.Items)
              ? pageVal.Items
              : [];
        for (const item of pageItems) {
          if (item && typeof item === 'object') {
            const rawSlot = item.slot ?? item.Slot ?? item.slotIndex ?? item.SlotIndex;
            const parsedSlot = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
            const normalizedPageSlot = !isNaN(parsedSlot) && parsedSlot >= 0 && parsedSlot < 25 ? pageIdx * 25 + parsedSlot : rawSlot;
            const rawItemLoc = item.location || item.Location;
            const resolvedItemLoc = !rawItemLoc || isRetainerPageOnlyLabel(rawItemLoc) ? defaultLoc : rawItemLoc;
            collected.push({
              ...item,
              slot: normalizedPageSlot ?? item.slot,
              page: item.page ?? item.Page ?? pageIdx,
              containerId: item.containerId ?? item.ContainerId ?? item.container_id ?? item.inventoryType ?? item.InventoryType ?? (10000 + pageIdx),
              retainerId: item.retainerId ?? item.RetainerId ?? item.retainer_id ?? parentRetId,
              retainerName: item.retainerName || item.RetainerName || defaultName,
              location: resolvedItemLoc,
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      }
    }
  };

  for (let p = 1; p <= 7; p++) {
    const cidKey = String(10000 + (p - 1));
    for (const k of [`retainerPage${p}`, `RetainerPage${p}`, `retainer_page_${p}`, `Retainer_Page_${p}`, cidKey]) {
      if (Array.isArray(payload[k])) {
        processedKeys.add(k);
        for (const item of payload[k]) {
          if (item && typeof item === 'object') {
            const rawSlot = item.slot ?? item.Slot ?? item.slotIndex ?? item.SlotIndex;
            const parsedSlot = typeof rawSlot === 'number' ? rawSlot : (rawSlot !== undefined && !isNaN(parseInt(String(rawSlot), 10))) ? parseInt(String(rawSlot), 10) : NaN;
            const normalizedPageSlot = !isNaN(parsedSlot) && parsedSlot >= 0 && parsedSlot < 25 ? (p - 1) * 25 + parsedSlot : rawSlot;
            collected.push({
              ...item,
              slot: normalizedPageSlot ?? item.slot,
              page: item.page ?? item.Page ?? (p - 1),
              containerId: item.containerId ?? item.ContainerId ?? item.container_id ?? item.inventoryType ?? item.InventoryType ?? (10000 + (p - 1)),
              location: item.location || item.Location || 'retainer_1',
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      }
    }
  }

  for (const rKey of retainerKeys) {
    if (payload[rKey]) {
      processedKeys.add(rKey);
      if (Array.isArray(payload[rKey])) {
        payload[rKey].forEach((ret: any, rIdx: number) => {
          const retLoc = `retainer_${rIdx + 1}`;
          const rName = ret?.name || ret?.Name || ret?.retainerName || ret?.RetainerName || `Retainer ${rIdx + 1}`;
          const rId = ret?.retainerId ?? ret?.RetainerId ?? ret?.retainer_id ?? ret?.id ?? ret?.Id;
          collectRetainerContainerItems(ret, retLoc, rName, rId);
        });
      } else if (typeof payload[rKey] === 'object') {
        Object.entries(payload[rKey]).forEach(([retName, retData]: [string, any], rIdx: number) => {
          const explicitKeyMatch = retName.trim().toLowerCase().match(/^retainer[\s_-]*([1-9]|10)$/);
          const retLoc = explicitKeyMatch ? `retainer_${explicitKeyMatch[1]}` : `retainer_${rIdx + 1}`;
          const rName =
            (retData && typeof retData === 'object' && (retData.name || retData.Name || retData.retainerName || retData.RetainerName)) ||
            (explicitKeyMatch ? `Retainer ${explicitKeyMatch[1]}` : retName) ||
            `Retainer ${rIdx + 1}`;
          const rId = retData?.retainerId ?? retData?.RetainerId ?? retData?.retainer_id ?? retData?.id ?? retData?.Id;
          collectRetainerContainerItems(retData, retLoc, rName, rId);
        });
      }
    }
  }

  // 3. Generic items / data.items / payload.items
  const genericListKeys = ['items', 'Items', 'slots', 'Slots'];
  let foundDirectItemsList = false;
  for (const gKey of genericListKeys) {
    if (Array.isArray(payload[gKey])) {
      processedKeys.add(gKey);
      foundDirectItemsList = true;
      for (const item of payload[gKey]) {
        if (item && typeof item === 'object') {
          const locStr = String(item.location ?? item.Location ?? '').toLowerCase();
          // Exclude equipped gear from general inventory collection
          if (locStr === 'equipped' || locStr === 'gear_equipped' || locStr.includes('currently_equipped')) {
            continue;
          }
          collected.push({
            ...item,
            armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
          });
        }
      }
    }
  }

  if (!foundDirectItemsList) {
    if (payload.data && typeof payload.data === 'object') {
      const dataItems = extractAllInventoryItems(payload.data);
      collected.push(...dataItems);
    } else if (payload.payload && typeof payload.payload === 'object') {
      const payloadItems = extractAllInventoryItems(payload.payload);
      collected.push(...payloadItems);
    }
  }

  // 4. Any remaining unhandled array properties that look like item arrays
  for (const [key, val] of Object.entries(payload)) {
    if (!processedKeys.has(key) && Array.isArray(val) && val.length > 0) {
      const isItemArray = val.some((it: any) => it && typeof it === 'object' && (it.itemId || it.ItemId || it.id || it.Id || it.name || it.Name));
      if (isItemArray) {
        collected.push(...val);
      }
    }
  }

  return collected;
}

export interface ResolvedItemIconAndId {
  itemId: number;
  iconUrl: string;
  name?: string;
}

const ITEM_NAME_ICON_STORAGE_KEY = 'ffxiv_item_name_icon_cache_v1';
const ITEM_NAME_ICON_CACHE_LIMIT = 400;
const itemNameIconMemoryCache = new Map<string, ResolvedItemIconAndId>();
const inflightItemNameIconLookups = new Map<string, Promise<ResolvedItemIconAndId | null>>();

export function normalizeLookupItemName(rawName?: string | null): string {
  return String(rawName || '')
    .replace(/\s*\(HQ\)\s*$/i, '')
    .replace(/\s*\((?:BiS|Savage|Normal|N|S)\)\s*$/i, '')
    .trim();
}

function inferEquipSlotCategoryForLookup(pieceToken: string): number | null {
  const p = pieceToken.toLowerCase();
  if (/\b(helm|helmet|hat|cap|hairpin|hood|headgear|goggles|calot|mask|circlet|temple chain|beret|crown)\b/i.test(p)) return 3;
  if (/\b(cuirass|coat|jacket|surcoat|shirt|bliaud|cloak|jerkin|longcoat|robe|tunic|doublet|vest|mail|hauberk|armor)\b/i.test(p)) return 4;
  if (/\b(gauntlets|gloves|clawtips|armguards|halfgloves|mitts|bracers|vambraces|wristguards|cuffs)\b/i.test(p)) return 5;
  if (/\b(breeches|brais|trousers|hose|gaskins|halfslops|pantaloons|bottoms|tights|slacks|skirt|chausses)\b/i.test(p)) return 7;
  if (/\b(sabatons|boots|shoes|greaves|sollerets|caligae|slippers|sandals|clogs)\b/i.test(p)) return 8;
  if (/\b(earrings?|ear cuff|earring)\b/i.test(p)) return 9;
  if (/\b(choker|neckband|necklace|ribbon)\b/i.test(p)) return 10;
  if (/\b(wristlet|bracelets?|bangle)\b/i.test(p)) return 11;
  if (/\bring\b/i.test(p)) return 12;
  return null;
}

function readPersistedNameIconCache(): Record<string, ResolvedItemIconAndId> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(ITEM_NAME_ICON_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePersistedNameIconCache(cache: Record<string, ResolvedItemIconAndId>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const keys = Object.keys(cache);
    if (keys.length > ITEM_NAME_ICON_CACHE_LIMIT) {
      const trimmed: Record<string, ResolvedItemIconAndId> = {};
      keys.slice(keys.length - ITEM_NAME_ICON_CACHE_LIMIT).forEach((k) => {
        trimmed[k] = cache[k];
      });
      window.localStorage.setItem(ITEM_NAME_ICON_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    window.localStorage.setItem(ITEM_NAME_ICON_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota or restricted storage errors
  }
}

export function getCachedItemIconAndIdByName(rawName?: string | null): ResolvedItemIconAndId | null {
  const cleanName = normalizeLookupItemName(rawName);
  if (!cleanName || cleanName.startsWith('Item #')) return null;
  const key = cleanName.toLowerCase();

  const mem = itemNameIconMemoryCache.get(key);
  if (mem && mem.iconUrl && !isGenericPlaceholderIcon(mem.iconUrl)) {
    return mem;
  }

  const localDbMatch = ffxivDbByName.get(key);
  if (localDbMatch && localDbMatch.icon && !isGenericPlaceholderIcon(localDbMatch.icon)) {
    const entry: ResolvedItemIconAndId = {
      itemId: Number(localDbMatch.id || 0),
      iconUrl: localDbMatch.icon,
      name: localDbMatch.name,
    };
    itemNameIconMemoryCache.set(key, entry);
    return entry;
  }

  const levelingMatch = findLevelingGearEntryByName(cleanName);
  if (levelingMatch && levelingMatch.iconUrl && !isGenericPlaceholderIcon(levelingMatch.iconUrl)) {
    const entry: ResolvedItemIconAndId = {
      itemId: levelingMatch.id,
      iconUrl: levelingMatch.iconUrl,
      name: levelingMatch.name,
    };
    itemNameIconMemoryCache.set(key, entry);
    return entry;
  }

  const persisted = readPersistedNameIconCache();
  const stored = persisted[key];
  if (stored && stored.iconUrl && !isGenericPlaceholderIcon(stored.iconUrl)) {
    const entry: ResolvedItemIconAndId = {
      itemId: Number(stored.itemId || 0),
      iconUrl: stored.iconUrl,
      name: stored.name || cleanName,
    };
    itemNameIconMemoryCache.set(key, entry);
    return entry;
  }

  return null;
}

export function evictCachedItemIconByName(rawName?: string | null): void {
  const cleanName = normalizeLookupItemName(rawName);
  if (!cleanName) return;
  const key = cleanName.toLowerCase();
  itemNameIconMemoryCache.delete(key);
  const persisted = readPersistedNameIconCache();
  if (persisted[key]) {
    delete persisted[key];
    writePersistedNameIconCache(persisted);
  }
}

export function cacheResolvedItemIconAndId(
  rawName: string,
  resolved: ResolvedItemIconAndId
): void {
  const cleanName = normalizeLookupItemName(rawName);
  if (!cleanName || !resolved?.iconUrl || isGenericPlaceholderIcon(resolved.iconUrl)) return;
  const key = cleanName.toLowerCase();
  const numericId = Number(resolved.itemId || 0);
  const entry: ResolvedItemIconAndId = {
    itemId: numericId,
    iconUrl: resolved.iconUrl,
    name: resolved.name || cleanName,
  };
  itemNameIconMemoryCache.set(key, entry);

  const persisted = readPersistedNameIconCache();
  persisted[key] = entry;
  writePersistedNameIconCache(persisted);

  if (numericId > 0) {
    const baseId = numericId > 1000000 ? numericId % 1000000 : numericId;
    const memItem = itemMemoryCache.get(baseId);
    if (memItem && (!memItem.icon || isGenericPlaceholderIcon(memItem.icon))) {
      itemMemoryCache.set(baseId, { ...memItem, icon: resolved.iconUrl });
    }
  }
}

const inflightItemIdIconLookups = new Map<number, Promise<ResolvedItemIconAndId | null>>();

export async function resolveItemIconByIdDirect(
  itemId: number,
  rawName?: string,
  failedUrls?: Set<string>
): Promise<ResolvedItemIconAndId | null> {
  const baseId = itemId > 1000000 ? itemId % 1000000 : itemId;
  if (!Number.isInteger(baseId) || baseId <= 0) return null;

  const cleanHintName = normalizeLookupItemName(rawName);
  const isUsableUrl = (url?: string | null): url is string =>
    Boolean(url && !isGenericPlaceholderIcon(url) && !(failedUrls && failedUrls.has(url)));

  const inflight = inflightItemIdIconLookups.get(baseId);
  if (inflight) {
    const res = await inflight;
    if (res && isUsableUrl(res.iconUrl)) return res;
  }

  const task = (async (): Promise<ResolvedItemIconAndId | null> => {
    // 1. Server-side /api/item/:id proxy (when backend server is active)
    try {
      const apiRes = await apiFetchWithTimeout(`/api/item/${baseId}`, {}, METADATA_FETCH_TIMEOUT_MS);
      if (apiRes.ok) {
        const ct = apiRes.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const itemObj = await apiRes.json();
          if (itemObj && isUsableUrl(itemObj.icon)) {
            const resolvedName = String(itemObj.name || cleanHintName || `Item #${baseId}`).trim();
            const resolved: ResolvedItemIconAndId = {
              itemId: baseId,
              iconUrl: itemObj.icon,
              name: resolvedName,
            };
            cacheResolvedItemIconAndId(resolvedName, resolved);
            if (cleanHintName && cleanHintName.toLowerCase() !== resolvedName.toLowerCase()) {
              cacheResolvedItemIconAndId(cleanHintName, resolved);
            }
            return resolved;
          }
        }
      }
    } catch {
      // Fall through to direct XIVAPI v2
    }

    // 2. Direct XIVAPI v2 sheet lookup (complete through Patch 7.4+ with crisp _hr1 icons)
    try {
      const v2Res = await fetchWithTimeout(
        `https://v2.xivapi.com/api/sheet/Item/${baseId}?fields=Icon,Name`,
        { headers: { Accept: 'application/json' } },
        METADATA_FETCH_TIMEOUT_MS
      );
      if (v2Res.ok) {
        const v2Json = await v2Res.json();
        const fields = v2Json?.fields;
        const iconPath = fields?.Icon?.path_hr1 || fields?.Icon?.path || '';
        const iconUrl = iconPath
          ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
          : '';
        if (isUsableUrl(iconUrl)) {
          const resolvedName =
            typeof fields?.Name === 'string' && fields.Name.trim()
              ? fields.Name.trim()
              : cleanHintName || `Item #${baseId}`;
          const resolved: ResolvedItemIconAndId = {
            itemId: baseId,
            iconUrl,
            name: resolvedName,
          };
          cacheResolvedItemIconAndId(resolvedName, resolved);
          if (cleanHintName && cleanHintName.toLowerCase() !== resolvedName.toLowerCase()) {
            cacheResolvedItemIconAndId(cleanHintName, resolved);
          }
          return resolved;
        }
      }
    } catch {
      // Fall through to GarlandTools
    }

    // 3. Direct GarlandTools item doc fallback
    try {
      const gtRes = await fetchWithTimeout(
        `https://www.garlandtools.org/db/doc/item/en/3/${baseId}.json`,
        {},
        METADATA_FETCH_TIMEOUT_MS
      );
      if (gtRes.ok) {
        const gtJson = await gtRes.json();
        const it = gtJson?.item;
        const iconNum = Number(it?.icon || 0);
        if (iconNum > 0) {
          const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
          const padded = String(iconNum).padStart(6, '0');
          const v2Asset = `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`;
          const gtAsset = `https://www.garlandtools.org/files/icons/item/${iconNum}.png`;
          const chosenUrl = isUsableUrl(v2Asset) ? v2Asset : isUsableUrl(gtAsset) ? gtAsset : '';
          if (chosenUrl) {
            const resolvedName =
              typeof it?.name === 'string' && it.name.trim()
                ? it.name.trim()
                : cleanHintName || `Item #${baseId}`;
            const resolved: ResolvedItemIconAndId = {
              itemId: baseId,
              iconUrl: chosenUrl,
              name: resolvedName,
            };
            cacheResolvedItemIconAndId(resolvedName, resolved);
            if (cleanHintName && cleanHintName.toLowerCase() !== resolvedName.toLowerCase()) {
              cacheResolvedItemIconAndId(cleanHintName, resolved);
            }
            return resolved;
          }
        }
      }
    } catch {
      // Ignore
    }

    return null;
  })();

  inflightItemIdIconLookups.set(baseId, task);
  try {
    return await task;
  } finally {
    inflightItemIdIconLookups.delete(baseId);
  }
}

export async function resolveItemIconAndIdByName(
  rawName: string,
  failedUrls?: Set<string>
): Promise<ResolvedItemIconAndId | null> {
  const cleanName = normalizeLookupItemName(rawName);
  if (!cleanName || cleanName.length < 2 || cleanName.startsWith('Item #') || isNonItemQuestUnlock(cleanName)) {
    return null;
  }

  const isUsableUrl = (url?: string | null): url is string =>
    Boolean(url && !isGenericPlaceholderIcon(url) && !(failedUrls && failedUrls.has(url)));

  const cached = getCachedItemIconAndIdByName(cleanName);
  if (cached) {
    if (isUsableUrl(cached.iconUrl)) return cached;
    evictCachedItemIconByName(cleanName);
  }

  const key = cleanName.toLowerCase();
  const inflight = inflightItemNameIconLookups.get(key);
  if (inflight) {
    const res = await inflight;
    if (res && isUsableUrl(res.iconUrl)) return res;
  }

  const promise = (async (): Promise<ResolvedItemIconAndId | null> => {
    try {
      // 1. Server-side /api/item-search proxy (checks server cache, XIVAPI v2, GarlandTools)
      try {
        const searchRes = await apiFetchWithTimeout(
          `/api/item-search?name=${encodeURIComponent(cleanName)}`,
          {},
          METADATA_FETCH_TIMEOUT_MS
        );
        if (searchRes.ok) {
          const ct = searchRes.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const payload = await searchRes.json();
            const itemObj = payload?.item;
            if (itemObj && isUsableUrl(itemObj.icon)) {
              const resolved: ResolvedItemIconAndId = {
                itemId: Number(itemObj.id || 0),
                iconUrl: itemObj.icon,
                name: itemObj.name || cleanName,
              };
              cacheResolvedItemIconAndId(cleanName, resolved);
              return resolved;
            }
          }
        }
      } catch {
        // Continue to direct XIVAPI v2 / GarlandTools fallbacks
      }

      // 2. Direct XIVAPI v2 name search (crisp _hr1 icons, prefers equippable gear)
      try {
        const escaped = cleanName.replace(/"/g, '');
        const v2Res = await fetchWithTimeout(
          `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(`Name~"${escaped}"`)}&fields=Name,Icon,EquipSlotCategory.row_id,LevelItem.value,ItemUICategory.Name&limit=8`,
          {},
          METADATA_FETCH_TIMEOUT_MS
        );
        if (v2Res.ok) {
          const v2Json = await v2Res.json();
          const list = Array.isArray(v2Json?.results) ? v2Json.results : [];
          if (list.length > 0) {
            const scored = [...list].sort((a: any, b: any) => {
              const scoreEntry = (r: any) => {
                const rName = String(r?.fields?.Name || '').toLowerCase();
                const rUiCat = String(r?.fields?.ItemUICategory?.fields?.Name || '').toLowerCase();
                const rSlot = Number(r?.fields?.EquipSlotCategory?.row_id || r?.fields?.EquipSlotCategory?.value || 0);
                const rIlvl = Number(r?.fields?.LevelItem?.value || 1);
                let s = 0;
                if (rName === key) s += 100;
                if (rSlot > 0 && rUiCat !== 'outfits') s += 50;
                if (rIlvl > 1) s += 25;
                if (rUiCat !== 'outfits' && !rName.includes('coffer')) s += 10;
                return s;
              };
              return scoreEntry(b) - scoreEntry(a);
            });
            const found = scored[0];
            const iconPath = found?.fields?.Icon?.path_hr1 || found?.fields?.Icon?.path || '';
            if (iconPath) {
              const iconUrl = `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`;
              if (isUsableUrl(iconUrl)) {
                const resolved: ResolvedItemIconAndId = {
                  itemId: Number(found?.row_id || 0),
                  iconUrl,
                  name: found?.fields?.Name || cleanName,
                };
                cacheResolvedItemIconAndId(cleanName, resolved);
                return resolved;
              }
            }
          }
        }
      } catch {
        // Continue to slot-aware XIVAPI v2 / GarlandTools fallback
      }

      // 2b. Slot-aware XIVAPI v2 fallback for set pieces whose noun differs across roles
      try {
        const setRoleMatch = cleanName.match(/^(.+?)\s+([A-Za-z][A-Za-z'\s-]+?)\s+of\s+(Fending|Maiming|Striking|Aiming|Scouting|Healing|Casting|Slaying)$/i);
        if (setRoleMatch) {
          const prefixTokens = setRoleMatch[1].trim();
          const pieceToken = setRoleMatch[2].trim();
          const roleToken = setRoleMatch[3].trim();
          const slotCat = inferEquipSlotCategoryForLookup(`${prefixTokens} ${pieceToken}`);
          const words = cleanName.replace(/\bof\s+\w+$/i, '').trim().split(/\s+/);
          const candidatePrefix = words.length >= 2 ? words.slice(0, Math.min(2, words.length - 1)).join(' ').replace(/"/g, '') : prefixTokens.replace(/"/g, '');
          if (slotCat && candidatePrefix.length >= 3) {
            const wantsAugmented = /^augmented\b/i.test(cleanName);
            const fallbackQuery = `Name~"${candidatePrefix}" +Name~"of ${roleToken}" +EquipSlotCategory=${slotCat}`;
            const slotRes = await fetchWithTimeout(
              `https://v2.xivapi.com/api/search?sheets=Item&query=${encodeURIComponent(fallbackQuery)}&fields=Name,Icon,EquipSlotCategory.row_id,LevelItem.value,ItemUICategory.Name&limit=8`,
              {},
              METADATA_FETCH_TIMEOUT_MS
            );
            if (slotRes.ok) {
              const slotJson = await slotRes.json();
              const list = Array.isArray(slotJson?.results) ? slotJson.results : [];
              if (list.length > 0) {
                const scored = [...list].sort((a: any, b: any) => {
                  const scoreSlotEntry = (r: any) => {
                    const rName = String(r?.fields?.Name || '').toLowerCase();
                    const isAug = rName.startsWith('augmented ');
                    let s = Number(r?.fields?.LevelItem?.value || 1);
                    if (wantsAugmented === isAug) s += 1000;
                    if (!rName.includes('ornate ')) s += 500;
                    return s;
                  };
                  return scoreSlotEntry(b) - scoreSlotEntry(a);
                });
                const found = scored[0];
                const iconPath = found?.fields?.Icon?.path_hr1 || found?.fields?.Icon?.path || '';
                if (iconPath) {
                  const iconUrl = `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`;
                  if (isUsableUrl(iconUrl)) {
                    const resolved: ResolvedItemIconAndId = {
                      itemId: Number(found?.row_id || 0),
                      iconUrl,
                      name: found?.fields?.Name || cleanName,
                    };
                    cacheResolvedItemIconAndId(cleanName, resolved);
                    return resolved;
                  }
                }
              }
            }
          }
        }
      } catch {
        // Continue to GarlandTools fallback
      }

      // 3. GarlandTools text search fallback (rendered via XIVAPI v2 _hr1 asset URL)
      try {
        const gtRes = await fetchWithTimeout(
          `https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(cleanName)}&lang=en&type=item`,
          {},
          METADATA_FETCH_TIMEOUT_MS
        );
        if (gtRes.ok) {
          const list = await gtRes.json();
          if (Array.isArray(list) && list.length > 0) {
            const scored = [...list].sort((a: any, b: any) => {
              const scoreGt = (x: any) => {
                const n = String(x?.obj?.n || x?.value || '').toLowerCase();
                const equipLv = Number(x?.obj?.e || 0);
                const ilvl = Number(x?.obj?.l || 1);
                let s = 0;
                if (n === key) s += 100;
                if (equipLv > 0) s += 50;
                if (ilvl > 1) s += 25;
                if (!n.includes('coffer')) s += 10;
                return s;
              };
              return scoreGt(b) - scoreGt(a);
            });
            const found = scored[0];
            const iconNum = Number(found?.obj?.c || 0);
            if (iconNum > 0) {
              const folder = String(Math.floor(iconNum / 1000) * 1000).padStart(6, '0');
              const padded = String(iconNum).padStart(6, '0');
              const v2Asset = `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`;
              const gtAsset = `https://www.garlandtools.org/files/icons/item/${iconNum}.png`;
              const chosenUrl = isUsableUrl(v2Asset) ? v2Asset : isUsableUrl(gtAsset) ? gtAsset : '';
              if (chosenUrl) {
                const resolved: ResolvedItemIconAndId = {
                  itemId: Number(found?.id || found?.obj?.i || 0),
                  iconUrl: chosenUrl,
                  name: found?.obj?.n || found?.value || cleanName,
                };
                cacheResolvedItemIconAndId(cleanName, resolved);
                return resolved;
              }
            }
          }
        }
      } catch {
        // Ignore
      }

      return null;
    } finally {
      inflightItemNameIconLookups.delete(key);
    }
  })();

  inflightItemNameIconLookups.set(key, promise);
  return promise;
}

export async function batchResolveItemIconsAndIdsByName(
  rawNames: string[]
): Promise<Record<string, ResolvedItemIconAndId>> {
  const uniqueNames = new Map<string, string>();
  for (const raw of rawNames) {
    const clean = normalizeLookupItemName(raw);
    if (!clean || clean.length < 2 || clean.startsWith('Item #')) continue;
    const key = clean.toLowerCase();
    if (!uniqueNames.has(key)) {
      uniqueNames.set(key, clean);
    }
  }

  const results: Record<string, ResolvedItemIconAndId> = {};
  const entries = Array.from(uniqueNames.entries());
  await Promise.all(
    entries.map(async ([key, clean]) => {
      const resolved = await resolveItemIconAndIdByName(clean);
      if (resolved) {
        results[key] = resolved;
      }
    })
  );

  return results;
}

const ITEM_TRADABILITY_CACHE_KEY = 'ffxiv_item_tradability_cache_v1';
const ITEM_TRADABILITY_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_TRADABILITY_CACHE_ENTRIES = 2500;
const memoryTradabilityCache = new Map<number, { isTradable: boolean; cachedAt: number }>();
let tradabilityCacheHydrated = false;

function hydrateTradabilityCache(): void {
  if (tradabilityCacheHydrated) return;
  tradabilityCacheHydrated = true;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(ITEM_TRADABILITY_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, { t: boolean; ts: number }>;
    if (!parsed || typeof parsed !== 'object') return;
    const now = Date.now();
    Object.entries(parsed).forEach(([idKey, entry]) => {
      const id = Number(idKey);
      if (
        Number.isInteger(id) &&
        id > 0 &&
        entry &&
        typeof entry.t === 'boolean' &&
        typeof entry.ts === 'number' &&
        now - entry.ts < ITEM_TRADABILITY_TTL_MS
      ) {
        memoryTradabilityCache.set(id, { isTradable: entry.t, cachedAt: entry.ts });
      }
    });
  } catch {
    // Ignore malformed localStorage cache
  }
}

function persistTradabilityCache(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const entries = Array.from(memoryTradabilityCache.entries())
      .sort((a, b) => b[1].cachedAt - a[1].cachedAt)
      .slice(0, MAX_TRADABILITY_CACHE_ENTRIES);
    const out: Record<string, { t: boolean; ts: number }> = {};
    for (const [id, entry] of entries) {
      out[String(id)] = { t: entry.isTradable, ts: entry.cachedAt };
    }
    window.localStorage.setItem(ITEM_TRADABILITY_CACHE_KEY, JSON.stringify(out));
  } catch {
    // Ignore quota errors
  }
}

export function getCachedItemTradability(
  itemId?: number,
  itemName?: string
): boolean | null {
  if (itemId && itemId > 0) {
    const dbMatch = ffxivDbById.get(itemId);
    if (dbMatch) {
      return !(dbMatch.utility?.isUntradable || dbMatch.utility?.marketBoard?.isTradable === false);
    }
    hydrateTradabilityCache();
    const cached = memoryTradabilityCache.get(itemId);
    if (cached) {
      if (Date.now() - cached.cachedAt < ITEM_TRADABILITY_TTL_MS) {
        return cached.isTradable;
      }
      memoryTradabilityCache.delete(itemId);
    }
  }
  const cleanName = itemName?.trim().toLowerCase();
  if (cleanName && !cleanName.startsWith('item #')) {
    const dbNameMatch = ffxivDbByName.get(cleanName);
    if (dbNameMatch) {
      return !(dbNameMatch.utility?.isUntradable || dbNameMatch.utility?.marketBoard?.isTradable === false);
    }
  }
  return null;
}

export function cacheItemTradability(itemId: number, isTradable: boolean): void {
  if (!Number.isInteger(itemId) || itemId <= 0) return;
  hydrateTradabilityCache();
  const existing = memoryTradabilityCache.get(itemId);
  if (existing && existing.isTradable === isTradable && Date.now() - existing.cachedAt < 60 * 60 * 1000) {
    return;
  }
  memoryTradabilityCache.set(itemId, { isTradable, cachedAt: Date.now() });
  persistTradabilityCache();
}

export interface ResolvedItemTradabilityMeta {
  itemId: number;
  isUntradable: boolean;
  vendorSellPrice?: number;
  resolvedItem?: Partial<FFXIVItem>;
}

const inflightTradabilityMetaRequests = new Map<number, Promise<ResolvedItemTradabilityMeta | null>>();

/**
 * Resolves authoritative FFXIV `IsUntradable` status and item metadata from
 * `/api/item/:id`, XIVAPI v2, or GarlandTools for items not yet cached locally.
 */
export async function fetchItemTradabilityAndMetadata(
  itemId: number,
  itemName?: string
): Promise<ResolvedItemTradabilityMeta | null> {
  if (!Number.isInteger(itemId) || itemId <= 0) return null;
  if (itemName && isNonItemQuestUnlock(itemName)) return null;

  const existing = inflightTradabilityMetaRequests.get(itemId);
  if (existing) return existing;

  const task = (async (): Promise<ResolvedItemTradabilityMeta | null> => {
    // 1. Backend /api/item/:id proxy (XIVAPI v2 + GarlandTools + server cache)
    try {
      const res = await apiFetchWithTimeout(`/api/item/${itemId}`, {}, METADATA_FETCH_TIMEOUT_MS);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.isUntradable === 'boolean') {
          const isUntradable = Boolean(data.isUntradable);
          const vendorSellPrice = Number(data.vendorSellPrice ?? 0) || 0;
          cacheItemTradability(itemId, !isUntradable);
          if (vendorSellPrice > 0) {
            cacheNpcSellPrice(itemId, data.name || itemName, Math.round(vendorSellPrice));
          }
          const existing = itemMemoryCache.get(itemId);
          if (existing || data.name) {
            const baseItem = existing || resolveItemSynchronous(itemId, data.name || itemName || `Item #${itemId}`, Boolean(data.canBeHQ), data.icon);
            saveToLocalCache({
              ...baseItem,
              ...data,
              id: itemId,
              utility: {
                ...baseItem.utility,
                ...(data.utility || {}),
                isUntradable,
                marketBoard: {
                  ...baseItem.utility.marketBoard,
                  ...(data.utility?.marketBoard || {}),
                  isTradable: !isUntradable,
                  vendorSellPrice: vendorSellPrice > 0 ? Math.round(vendorSellPrice) : baseItem.utility.marketBoard?.vendorSellPrice || 0,
                },
              },
            });
          }
          return {
            itemId,
            isUntradable,
            vendorSellPrice,
            resolvedItem: data,
          };
        }
      }
    } catch {
      // Fall through to direct XIVAPI v2 / GarlandTools lookup
    }

    // 2. Direct XIVAPI v2 lookup
    try {
      const res = await fetchWithTimeout(
        `https://v2.xivapi.com/api/sheet/Item/${itemId}?fields=Name,Icon,LevelItem.value,LevelEquip,EquipSlotCategory.row_id,Rarity,ItemUICategory.Name,PriceLow,CanBeHq,Description,IsUntradable,IsUnique,ClassJobCategory.Name,DefensePhys,DefenseMag,DamagePhys,DamageMag,Delayms,Block,BlockRate,MateriaSlotCount,IsAdvancedMeldingPermitted,Desynth,BaseParam[].Name,BaseParamValue`,
        { headers: { Accept: 'application/json' } },
        METADATA_FETCH_TIMEOUT_MS
      );
      if (res.ok) {
        const data = await res.json();
        const f = data?.fields;
        if (f && typeof f.IsUntradable === 'boolean') {
          const isUntradable = Boolean(f.IsUntradable);
          const priceLow = Number(f.PriceLow ?? 0) || 0;
          const resolvedName = typeof f.Name === 'string' && f.Name ? f.Name : itemName || `Item #${itemId}`;
          const iconPath = f.Icon?.path_hr1 || f.Icon?.path || '';
          const iconUrl = iconPath
            ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
            : '';
          const cleanedDesc = stripFFXIVDescriptionMarkup(f.Description || '');
          const uiCatName = f.ItemUICategory?.fields?.Name || undefined;
          const category = mapItemUICategoryToAppCategory(uiCatName, resolvedName, cleanedDesc);
          const equipSlotId = Number(f.EquipSlotCategory?.row_id || f.EquipSlotCategory?.value || 0);
          const equipLevel = equipSlotId > 0 ? Number(f.LevelEquip || 0) : 0;
          const rawIlvl = Number(f.LevelItem?.value ?? f.LevelItem ?? 0);
          const isGearForIlvl = isActualEquippableGear(resolvedName, category, equipLevel, cleanedDesc);
          const itemLevel = isGearForIlvl || equipSlotId > 0 ? rawIlvl : 0;
          const isSoulCrystal = isSoulCrystalItem({ name: resolvedName, uiCategory: uiCatName });
          const actualStats = extractXivapiActualStats(f, isSoulCrystal);
          const classJobCategory =
            typeof f.ClassJobCategory?.fields?.Name === 'string' && f.ClassJobCategory.fields.Name.trim()
              ? f.ClassJobCategory.fields.Name.trim()
              : undefined;
          const vendorSellPrice = isVendorUnsellableItem(
            resolvedName,
            category,
            undefined,
            undefined,
            isUntradable,
            cleanedDesc
          )
            ? 0
            : Math.round(priceLow);

          cacheItemTradability(itemId, !isUntradable);
          if (vendorSellPrice > 0) {
            cacheNpcSellPrice(itemId, resolvedName, vendorSellPrice);
          }

          const resolvedPartial: Partial<FFXIVItem> = {
            id: itemId,
            name: resolvedName,
            icon: iconUrl || undefined,
            itemLevel,
            equipLevel,
            equipSlotCategory: equipSlotId,
            uiCategory: uiCatName,
            classJobCategory,
            category,
            description: cleanedDesc || undefined,
            canBeHQ: Boolean(f.CanBeHq),
            actualStats,
            rarity: f.Rarity === 7 ? 'relic' : f.Rarity >= 3 ? 'rare' : 'common',
            utility: {
              isUntradable,
              isUnique: isExplicitlyNonUniqueItem(resolvedName, itemId) ? false : Boolean(f.IsUnique),
              marketBoard: {
                isTradable: !isUntradable,
                marketEstimateGil: 0,
                vendorSellPrice,
              },
            } as FFXIVItem['utility'],
          };
          const baseFallback = resolveItemSynchronous(itemId, resolvedName, Boolean(f.CanBeHq), iconUrl);
          saveToLocalCache({
            ...baseFallback,
            ...resolvedPartial,
            icon: iconUrl || baseFallback.icon,
            description: cleanedDesc || baseFallback.description,
            utility: {
              ...baseFallback.utility,
              ...resolvedPartial.utility,
              marketBoard: {
                ...baseFallback.utility.marketBoard,
                ...resolvedPartial.utility?.marketBoard,
              },
            },
          });

          return {
            itemId,
            isUntradable,
            vendorSellPrice,
            resolvedItem: resolvedPartial,
          };
        }
      }
    } catch {
      // Fall through to GarlandTools
    }

    // 3. Direct GarlandTools fallback
    try {
      const res = await fetchWithTimeout(
        `https://www.garlandtools.org/db/doc/item/en/3/${itemId}.json`,
        {},
        METADATA_FETCH_TIMEOUT_MS
      );
      if (res.ok) {
        const data = await res.json();
        const it = data?.item;
        if (it && it.name) {
          const isUntradable = it.unlistable === 1 || it.tradeable === 0;
          const sellPrice = Math.round(Number(it.sell_price ?? 0) || 0);
          cacheItemTradability(itemId, !isUntradable);
          if (sellPrice > 0) {
            cacheNpcSellPrice(itemId, it.name, sellPrice);
          }
          const isSoulCrystal = isSoulCrystalItem({
            name: it.name,
            uiCategory: Number(it.category) === 62 ? 'Soul Crystal' : undefined,
          });
          const actualStats = extractGarlandActualStats(it, isSoulCrystal);
          const classJobCategory =
            typeof it.jobCategories === 'string' && it.jobCategories.trim() ? it.jobCategories.trim() : undefined;
          const resolvedPartial: Partial<FFXIVItem> = {
            id: itemId,
            name: it.name,
            uiCategory: Number(it.category) === 62 ? 'Soul Crystal' : undefined,
            classJobCategory,
            equipLevel: Number(it.slot) > 0 ? Number(it.elvl || 1) : undefined,
            itemLevel: Number(it.slot) > 0 ? Number(it.ilvl || 1) : undefined,
            description: stripFFXIVDescriptionMarkup(it.description || '') || undefined,
            actualStats,
            utility: {
              isUntradable,
              isUnique: isExplicitlyNonUniqueItem(it.name, itemId) ? false : it.unique === 1,
              marketBoard: {
                isTradable: !isUntradable,
                marketEstimateGil: 0,
                vendorSellPrice: sellPrice,
              },
            } as FFXIVItem['utility'],
          };
          const baseFallback = resolveItemSynchronous(itemId, it.name, Boolean(it.hq));
          saveToLocalCache({
            ...baseFallback,
            ...resolvedPartial,
            description: resolvedPartial.description || baseFallback.description,
            utility: {
              ...baseFallback.utility,
              ...resolvedPartial.utility,
              marketBoard: {
                ...baseFallback.utility.marketBoard,
                ...resolvedPartial.utility?.marketBoard,
              },
            },
          });
          return {
            itemId,
            isUntradable,
            vendorSellPrice: sellPrice,
            resolvedItem: resolvedPartial,
          };
        }
      }
    } catch {
      // Ignore GarlandTools fallback failure
    }

    return null;
  })().finally(() => {
    inflightTradabilityMetaRequests.delete(itemId);
  });

  inflightTradabilityMetaRequests.set(itemId, task);
  return task;
}

const prefetchedRewardMetadataKeys = new Set<string>();

/**
 * Background-fetches and caches item IDs, icons, NPC sell prices, and `IsUntradable`
 * metadata for batches of items (such as visible quest reward badges when expanding a zone).
 */
export async function prefetchItemMetadataBatch(
  entries: Array<{ id?: number; name: string }>
): Promise<void> {
  if (!Array.isArray(entries) || entries.length === 0) return;

  const missingIdNames: string[] = [];
  const candidateById = new Map<number, string>();

  for (const entry of entries) {
    const cleanName = normalizeLookupItemName(entry?.name || '');
    if (!cleanName || cleanName.length < 2 || cleanName.startsWith('Item #') || isNonItemQuestUnlock(cleanName)) continue;

    const dedupeKey = `${entry.id || 0}:${cleanName.toLowerCase()}`;
    if (prefetchedRewardMetadataKeys.has(dedupeKey)) continue;
    prefetchedRewardMetadataKeys.add(dedupeKey);

    let resolvedId = entry.id && entry.id > 0 ? entry.id : 0;
    if (!resolvedId) {
      const cachedNameIcon = getCachedItemIconAndIdByName(cleanName);
      if (cachedNameIcon?.itemId && cachedNameIcon.itemId > 0) {
        resolvedId = cachedNameIcon.itemId;
      }
    }

    if (resolvedId > 0) {
      if (getCachedItemTradability(resolvedId, cleanName) === null || !itemMemoryCache.has(resolvedId)) {
        candidateById.set(resolvedId, cleanName);
      }
    } else if (getCachedItemTradability(undefined, cleanName) === null) {
      missingIdNames.push(cleanName);
    }
  }

  // 1. Resolve missing item IDs & icons in batches
  if (missingIdNames.length > 0) {
    const NAME_BATCH = 12;
    for (let i = 0; i < missingIdNames.length; i += NAME_BATCH) {
      const slice = missingIdNames.slice(i, i + NAME_BATCH);
      const resolvedMap = await batchResolveItemIconsAndIdsByName(slice).catch(() => ({} as Record<string, ResolvedItemIconAndId>));
      Object.values(resolvedMap).forEach((res) => {
        if (res?.itemId > 0) {
          if (getCachedItemTradability(res.itemId, res.name) === null || !itemMemoryCache.has(res.itemId)) {
            candidateById.set(res.itemId, res.name);
          }
        }
      });
    }
  }

  const idsToFetch = Array.from(candidateById.keys()).filter((id) => id > 0 && id < 500000);
  if (idsToFetch.length === 0) return;

  const CHUNK_SIZE = 40;
  for (let i = 0; i < idsToFetch.length; i += CHUNK_SIZE) {
    const chunk = idsToFetch.slice(i, i + CHUNK_SIZE);
    const unresolvedIds = new Set<number>(chunk);

    // 2. Try backend /api/items/resolve batch endpoint first
    try {
      const res = await apiFetch('/api/items/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: chunk }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.items && typeof data.items === 'object') {
          Object.entries(data.items).forEach(([idStr, rawItem]: [string, any]) => {
            const id = Number(idStr);
            if (!id || !rawItem || !rawItem.name || rawItem.name.startsWith('Item #')) return;
            if (typeof rawItem.isUntradable === 'boolean') {
              cacheItemTradability(id, !rawItem.isUntradable);
              unresolvedIds.delete(id);
            }
            const price = Number(rawItem.vendorSellPrice ?? rawItem.PriceLow ?? 0);
            if (Number.isFinite(price) && price > 0) {
              cacheNpcSellPrice(id, rawItem.name, Math.round(price));
            }
            const isUntradable = Boolean(rawItem.isUntradable);
            const fallbackItem = resolveItemSynchronous(id, rawItem.name, false, rawItem.icon);
            saveToLocalCache({
              ...fallbackItem,
              ...rawItem,
              id,
              utility: {
                ...fallbackItem.utility,
                ...(rawItem.utility || {}),
                isUntradable,
                marketBoard: {
                  ...fallbackItem.utility.marketBoard,
                  ...(rawItem.utility?.marketBoard || {}),
                  isTradable: !isUntradable,
                  vendorSellPrice:
                    Number.isFinite(price) && price > 0
                      ? Math.round(price)
                      : fallbackItem.utility.marketBoard?.vendorSellPrice || 0,
                },
              },
            });
          });
        }
      }
    } catch {
      // Fall through to direct XIVAPI v2 batch lookup
    }

    // 3. Direct XIVAPI v2 multi-row fallback for any remaining IDs
    const remaining = Array.from(unresolvedIds);
    if (remaining.length > 0) {
      try {
        const res = await fetchWithTimeout(
          `https://v2.xivapi.com/api/sheet/Item?rows=${remaining.join(',')}&fields=Name,Icon,LevelItem.value,LevelEquip,EquipSlotCategory.row_id,Rarity,ItemUICategory.Name,PriceLow,CanBeHq,Description,IsUntradable,IsUnique,ClassJobCategory.Name,DefensePhys,DefenseMag,DamagePhys,DamageMag,Delayms,Block,BlockRate,MateriaSlotCount,IsAdvancedMeldingPermitted,Desynth,BaseParam[].Name,BaseParamValue`,
          { headers: { Accept: 'application/json' } },
          METADATA_FETCH_TIMEOUT_MS
        );
        if (res.ok) {
          const data = await res.json();
          const rows = Array.isArray(data?.rows) ? data.rows : [];
          rows.forEach((row: any) => {
            const rowId = Number(row?.row_id || 0);
            const f = row?.fields;
            if (!rowId || !f) return;
            const resolvedName =
              typeof f.Name === 'string' && f.Name ? f.Name : candidateById.get(rowId) || `Item #${rowId}`;
            const isUntradable = Boolean(f.IsUntradable);
            if (typeof f.IsUntradable === 'boolean') {
              cacheItemTradability(rowId, !isUntradable);
            }
            const iconPath = f.Icon?.path_hr1 || f.Icon?.path || '';
            const iconUrl = iconPath
              ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(iconPath)}&format=png`
              : '';
            const cleanedDesc = stripFFXIVDescriptionMarkup(f.Description || '');
            const uiCatName = f.ItemUICategory?.fields?.Name || undefined;
            const category = mapItemUICategoryToAppCategory(uiCatName, resolvedName, cleanedDesc);
            const equipSlotId = Number(f.EquipSlotCategory?.row_id || f.EquipSlotCategory?.value || 0);
            const equipLevel = equipSlotId > 0 ? Number(f.LevelEquip || 0) : 0;
            const rawIlvl = Number(f.LevelItem?.value ?? f.LevelItem ?? 0);
            const isGearForIlvl = isActualEquippableGear(resolvedName, category, equipLevel, cleanedDesc);
            const itemLevel = isGearForIlvl || equipSlotId > 0 ? rawIlvl : 0;
            const isSoulCrystal = isSoulCrystalItem({ name: resolvedName, uiCategory: uiCatName });
            const actualStats = extractXivapiActualStats(f, isSoulCrystal);
            const classJobCategory =
              typeof f.ClassJobCategory?.fields?.Name === 'string' && f.ClassJobCategory.fields.Name.trim()
                ? f.ClassJobCategory.fields.Name.trim()
                : undefined;
            const priceLow = Number(f.PriceLow ?? 0) || 0;
            const vendorSellPrice = isVendorUnsellableItem(
              resolvedName,
              category,
              undefined,
              undefined,
              isUntradable,
              cleanedDesc
            )
              ? 0
              : Math.round(priceLow);
            if (vendorSellPrice > 0) {
              cacheNpcSellPrice(rowId, resolvedName, vendorSellPrice);
            }
            const baseFallback = resolveItemSynchronous(rowId, resolvedName, Boolean(f.CanBeHq), iconUrl);
            saveToLocalCache({
              ...baseFallback,
              id: rowId,
              name: resolvedName,
              icon: iconUrl || baseFallback.icon,
              itemLevel,
              equipLevel,
              equipSlotCategory: equipSlotId,
              uiCategory: uiCatName,
              classJobCategory,
              category,
              description: cleanedDesc || baseFallback.description,
              canBeHQ: Boolean(f.CanBeHq),
              actualStats,
              rarity: f.Rarity === 7 ? 'relic' : f.Rarity >= 3 ? 'rare' : 'common',
              utility: {
                ...baseFallback.utility,
                isUntradable,
                isUnique: isExplicitlyNonUniqueItem(resolvedName, rowId) ? false : Boolean(f.IsUnique),
                marketBoard: {
                  ...baseFallback.utility.marketBoard,
                  isTradable: !isUntradable,
                  vendorSellPrice,
                },
              },
            });
          });
        }
      } catch {
        // Ignore transient XIVAPI batch errors
      }
    }
  }
}

const memoryRecipeCache = new Map<number, CraftingUtility[]>();
const inflightRecipeRequests = new Map<number, Promise<CraftingUtility[]>>();

export function getCachedItemRecipes(itemId?: number | null): CraftingUtility[] | null {
  if (!itemId || itemId <= 0) return null;
  return memoryRecipeCache.get(itemId) ?? null;
}

function mapClientCraftTypeToJobAbbr(craftTypeName: string): string {
  const c = (craftTypeName || '').toLowerCase().trim();
  if (c.includes('woodworking')) return 'CRP';
  if (c.includes('smithing')) return 'BSM';
  if (c.includes('armorcraft')) return 'ARM';
  if (c.includes('goldsmithing')) return 'GSM';
  if (c.includes('leatherworking')) return 'LTW';
  if (c.includes('clothcraft')) return 'WVR';
  if (c.includes('alchemy')) return 'ALC';
  if (c.includes('cooking')) return 'CUL';
  return craftTypeName || 'DoH';
}

function normalizeClientXivapiRecipeRow(
  row: any,
  targetItemId: number,
  role: 'result' | 'ingredient'
): CraftingUtility | null {
  const fields = row?.fields;
  if (!fields) return null;
  const resultItemId = Number(fields.ItemResult?.row_id || fields.ItemResult?.value || 0);
  const resultItemName = String(fields.ItemResult?.fields?.Name || '').trim();
  if (!resultItemId || !resultItemName) return null;

  const resultIconPath =
    fields.ItemResult?.fields?.Icon?.path_hr1 || fields.ItemResult?.fields?.Icon?.path || '';
  const resultItemIcon = resultIconPath
    ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(resultIconPath)}&format=png`
    : undefined;
  if (resultItemIcon) {
    cacheResolvedItemIconAndId(resultItemName, {
      itemId: resultItemId,
      iconUrl: resultItemIcon,
      name: resultItemName,
    });
  }

  const rawIngredients = Array.isArray(fields.Ingredient) ? fields.Ingredient : [];
  const rawAmounts = Array.isArray(fields.AmountIngredient) ? fields.AmountIngredient : [];
  const ingredients: { itemId: number; name: string; quantity: number; icon?: string }[] = [];

  for (let i = 0; i < rawIngredients.length; i++) {
    const ing = rawIngredients[i];
    const ingId = Number(ing?.row_id || ing?.value || 0);
    const ingName = String(ing?.fields?.Name || '').trim();
    const qty = Number(rawAmounts[i] || 0);
    const ingIconPath = ing?.fields?.Icon?.path_hr1 || ing?.fields?.Icon?.path || '';
    const ingIcon = ingIconPath
      ? `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(ingIconPath)}&format=png`
      : undefined;
    if (ingId > 0 && ingName && qty > 0) {
      if (ingIcon) {
        cacheResolvedItemIconAndId(ingName, {
          itemId: ingId,
          iconUrl: ingIcon,
          name: ingName,
        });
      }
      ingredients.push({
        itemId: ingId,
        name: ingName,
        quantity: qty,
        ...(ingIcon ? { icon: ingIcon } : {}),
      });
    }
  }

  const amountResult = Math.max(1, Number(fields.AmountResult || 1));
  const targetIngTotal = ingredients
    .filter((ing) => ing.itemId === targetItemId)
    .reduce((sum, ing) => sum + ing.quantity, 0);

  const craftTypeName = String(fields.CraftType?.fields?.Name || '').trim();
  const job = mapClientCraftTypeToJobAbbr(craftTypeName);
  const level = Number(fields.RecipeLevelTable?.fields?.ClassJobLevel || 1);
  const stars = Number(fields.RecipeLevelTable?.fields?.Stars || 0);
  const secretBookId = Number(
    fields.SecretRecipeBook?.row_id || fields.SecretRecipeBook?.value || 0
  );
  const secretBookName = String(fields.SecretRecipeBook?.fields?.Name || '').trim();
  const isMasterRecipe = secretBookId > 0 && Boolean(secretBookName);

  return {
    recipeId: Number(row.row_id || 0),
    recipeName: resultItemName,
    job,
    level,
    stars,
    countNeeded: role === 'ingredient' ? Math.max(1, targetIngTotal) : amountResult,
    resultItemId,
    resultItemName,
    ...(resultItemIcon ? { resultItemIcon } : {}),
    amountResult,
    isMasterRecipe,
    masterRecipeBook: isMasterRecipe ? secretBookName : undefined,
    role,
    ingredients,
  };
}

export async function fetchItemRecipesCached(itemId: number): Promise<CraftingUtility[]> {
  if (!Number.isInteger(itemId) || itemId <= 0) return [];
  const baseId = itemId > 1000000 ? itemId % 1000000 : itemId;
  const cached = memoryRecipeCache.get(baseId);
  if (cached !== undefined) return cached;

  const existing = inflightRecipeRequests.get(baseId);
  if (existing) return existing;

  const task = (async (): Promise<CraftingUtility[]> => {
    try {
      const res = await apiFetchWithTimeout(`/api/item/${baseId}/recipes`, {}, METADATA_FETCH_TIMEOUT_MS);
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          const recipes: CraftingUtility[] = Array.isArray(data?.recipes) ? data.recipes : [];
          for (const rec of recipes) {
            if (rec.resultItemId && rec.resultItemIcon && rec.resultItemName) {
              cacheResolvedItemIconAndId(rec.resultItemName, {
                itemId: rec.resultItemId,
                iconUrl: rec.resultItemIcon,
                name: rec.resultItemName,
              });
            }
            if (Array.isArray(rec.ingredients)) {
              for (const ing of rec.ingredients) {
                if (ing.itemId && ing.icon && ing.name) {
                  cacheResolvedItemIconAndId(ing.name, {
                    itemId: ing.itemId,
                    iconUrl: ing.icon,
                    name: ing.name,
                  });
                }
              }
            }
          }
          if (memoryRecipeCache.size > 1500) {
            const firstKey = memoryRecipeCache.keys().next().value;
            if (firstKey !== undefined) memoryRecipeCache.delete(firstKey);
          }
          memoryRecipeCache.set(baseId, recipes);
          return recipes;
        }
      }
    } catch {
      // Fall through to direct XIVAPI v2 Recipe lookup
    }

    try {
      const fieldsParam =
        'CraftType.Name,RecipeLevelTable.ClassJobLevel,RecipeLevelTable.Stars,ItemResult.Name,ItemResult.Icon,AmountResult,Ingredient[].Name,Ingredient[].Icon,AmountIngredient,SecretRecipeBook.Name';
      const querySheet = async (queryExpr: string, limit: number) => {
        try {
          const url = `https://v2.xivapi.com/api/search?sheets=Recipe&query=${encodeURIComponent(queryExpr)}&fields=${encodeURIComponent(fieldsParam)}&limit=${limit}`;
          const r = await fetchWithTimeout(url, {}, METADATA_FETCH_TIMEOUT_MS);
          if (!r.ok) return [] as any[];
          const json = await r.json();
          return Array.isArray(json?.results) ? json.results : [];
        } catch {
          return [] as any[];
        }
      };

      const [asResultRows, asIngredientRows] = await Promise.all([
        querySheet(`ItemResult=${baseId}`, 10),
        querySheet(`Ingredient[]=${baseId}`, 24),
      ]);

      const byRecipeId = new Map<number, CraftingUtility>();
      for (const row of asResultRows) {
        const normalized = normalizeClientXivapiRecipeRow(row, baseId, 'result');
        if (normalized && normalized.recipeId && normalized.recipeId > 0) {
          byRecipeId.set(normalized.recipeId, normalized);
        }
      }
      for (const row of asIngredientRows) {
        const normalized = normalizeClientXivapiRecipeRow(row, baseId, 'ingredient');
        if (normalized && normalized.recipeId && normalized.recipeId > 0 && !byRecipeId.has(normalized.recipeId)) {
          byRecipeId.set(normalized.recipeId, normalized);
        }
      }

      const recipes = Array.from(byRecipeId.values()).sort((a, b) => {
        if (a.role !== b.role) return a.role === 'result' ? -1 : 1;
        if (a.level !== b.level) return a.level - b.level;
        return a.resultItemName.localeCompare(b.resultItemName);
      });

      if (memoryRecipeCache.size > 1500) {
        const firstKey = memoryRecipeCache.keys().next().value;
        if (firstKey !== undefined) memoryRecipeCache.delete(firstKey);
      }
      memoryRecipeCache.set(baseId, recipes);
      return recipes;
    } catch {
      return [];
    } finally {
      inflightRecipeRequests.delete(baseId);
    }
  })();

  inflightRecipeRequests.set(baseId, task);
  return task;
}

const memoryCofferContentsCache = new Map<number, CofferContentsResult>();
const inflightCofferContentsRequests = new Map<number, Promise<CofferContentsResult>>();

export function cofferRewardToFFXIVItem(reward: CofferRewardItem): FFXIVItem {
  const isGear = isActualEquippableGear(
    reward.name,
    reward.uiCategory || reward.category,
    reward.equipLevel,
    reward.description
  );
  const cls = classifyFFXIVItem(
    reward.name,
    reward.uiCategory || reward.category,
    reward.itemLevel,
    reward.equipLevel,
    !reward.isUntradable,
    false,
    true,
    undefined,
    reward.description,
    reward.equipSlotCategory
  );
  const isNonUnique = isExplicitlyNonUniqueItem(reward.name, reward.id);
  const isUnsellable = isVendorUnsellableItem(
    reward.name,
    cls.authenticCategory,
    cls.sourceCategory,
    cls.sourceBadge,
    reward.isUntradable,
    reward.description
  );
  const effectiveVendor = isUnsellable ? 0 : (reward.vendorSellPrice || 0);
  const derivedVerdict: VerdictType =
    cls.sourceCategory === 'raid' || cls.sourceCategory === 'tomestone'
      ? 'raid_exchange'
      : cls.isGlamourEligible && reward.itemLevel <= 1
      ? 'glamour_priority'
      : cls.authenticCategory === 'Gear & Glamour' && reward.itemLevel >= 50
      ? 'gc_turnin'
      : reward.isUntradable
      ? 'collectible'
      : 'sell_market';
  const derivedVerdictLabel =
    cls.actionLabel ||
    (cls.isArmoireEligible
      ? 'Armoire & Glamour Eligible'
      : cls.isGlamourEligible
      ? 'Equip / Glamour Dresser'
      : 'Equip / Utility');
  return {
    id: reward.id,
    name: reward.name,
    icon: reward.icon,
    itemLevel: isGear || reward.equipSlotCategory > 0 ? reward.itemLevel : 0,
    equipLevel: reward.equipLevel || 0,
    equipSlotCategory: reward.equipSlotCategory || 0,
    uiCategory: reward.uiCategory,
    classJobCategory: reward.classJobCategory,
    dyeCount: reward.dyeCount,
    rarity: reward.rarity || 'common',
    category: cls.authenticCategory || reward.category || 'Gear & Glamour',
    description: reward.description || '',
    stackSize: !isNonUnique && (reward.isUnique || cls.isUnique) ? 1 : 999,
    canBeHQ: Boolean(reward.canBeHQ),
    actualStats: reward.actualStats,
    utility: {
      verdict: derivedVerdict,
      verdictLabel: derivedVerdictLabel,
      verdictReason: cls.actionDetail || cls.actionLabel,
      sourceOrigin: cls.sourceOrigin,
      sourceBadge: cls.sourceBadge,
      actionLabel: cls.actionLabel,
      actionDetail: cls.actionDetail,
      isUnique: isNonUnique ? false : Boolean(reward.isUnique || cls.isUnique),
      isUntradable: Boolean(reward.isUntradable || cls.isUntradable),
      isGlamourEligible: cls.isGlamourEligible,
      isArmoireEligible: cls.isArmoireEligible,
      expansion: cls.expansion || 'A Realm Reborn',
      patchVersion: cls.patchVersion,
      marketBoard: {
        isTradable: !(reward.isUntradable || cls.isUntradable),
        vendorSellPrice: effectiveVendor,
        marketEstimateGil: 0,
      },
    },
  };
}

export function getCachedCofferContents(itemId?: number | null): CofferContentsResult | null {
  if (!itemId || itemId <= 0) return null;
  const baseId = itemId > 1000000 ? itemId % 1000000 : itemId;
  return memoryCofferContentsCache.get(baseId) ?? null;
}

export async function fetchCofferContentsCached(
  itemId: number,
  name?: string,
  description?: string
): Promise<CofferContentsResult> {
  const baseId = itemId > 1000000 ? itemId % 1000000 : itemId;
  if (!Number.isInteger(baseId) || baseId <= 0) {
    return { cofferItemId: 0, isSelectOne: true, items: [] };
  }

  const cached = memoryCofferContentsCache.get(baseId);
  if (cached !== undefined) return cached;

  const existing = inflightCofferContentsRequests.get(baseId);
  if (existing) return existing;

  const task = (async (): Promise<CofferContentsResult> => {
    try {
      const params = new URLSearchParams();
      if (name) params.set('name', name);
      if (description) params.set('description', description);
      const qs = params.toString();
      const res = await apiFetchWithTimeout(
        `/api/item/${baseId}/coffer-contents${qs ? `?${qs}` : ''}`,
        {},
        5000
      );
      if (!res.ok) throw new Error(`Coffer lookup failed: ${res.status}`);
      const data = await res.json();
      const items: CofferRewardItem[] = Array.isArray(data?.items) ? data.items : [];
      const result: CofferContentsResult = {
        cofferItemId: baseId,
        isSelectOne: data?.isSelectOne !== false,
        items,
      };

      for (const reward of items) {
        if (reward.id > 0 && reward.name) {
          const fullItem = cofferRewardToFFXIVItem(reward);
          saveToLocalCache(fullItem);
          cacheItemTradability(reward.id, !reward.isUntradable);
          if (reward.vendorSellPrice > 0) {
            cacheNpcSellPrice(reward.id, reward.name, reward.vendorSellPrice);
          }
        }
      }

      if (memoryCofferContentsCache.size > 500) {
        const firstKey = memoryCofferContentsCache.keys().next().value;
        if (firstKey !== undefined) memoryCofferContentsCache.delete(firstKey);
      }
      memoryCofferContentsCache.set(baseId, result);
      return result;
    } catch {
      return { cofferItemId: baseId, isSelectOne: true, items: [] };
    } finally {
      inflightCofferContentsRequests.delete(baseId);
    }
  })();

  inflightCofferContentsRequests.set(baseId, task);
  return task;
}

const clientPlaceNameCache: Record<number, string> = {
  ...COMMON_FFXIV_PLACE_NAMES,
};

async function resolveClientPlaceNamesBatch(placeIds: number[]): Promise<void> {
  const missing = Array.from(
    new Set(placeIds.filter((p) => Number.isInteger(p) && p > 0 && !clientPlaceNameCache[p]))
  );
  if (missing.length === 0) return;
  const CHUNK_SIZE = 80;
  const chunks: number[][] = [];
  for (let i = 0; i < missing.length; i += CHUNK_SIZE) {
    chunks.push(missing.slice(i, i + CHUNK_SIZE));
  }
  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const res = await fetchWithTimeout(
          `https://v2.xivapi.com/api/sheet/PlaceName?rows=${chunk.join(',')}&fields=Name`,
          { headers: { Accept: 'application/json' } },
          METADATA_FETCH_TIMEOUT_MS
        );
        if (res.ok) {
          const data = await res.json();
          const rows = Array.isArray(data?.rows) ? data.rows : [];
          for (const row of rows) {
            const rid = Number(row?.row_id || 0);
            const pname = String(row?.fields?.Name || '').trim();
            if (rid > 0 && pname) clientPlaceNameCache[rid] = pname;
          }
        }
      } catch {
        // Ignore transient XIVAPI v2 errors
      }
    })
  );
}

const memoryItemVendorsCache = new Map<number, VendorPurchaseUtility[]>();
const inflightItemVendorsRequests = new Map<number, Promise<VendorPurchaseUtility[]>>();

export function getCachedItemVendors(itemId?: number | null): VendorPurchaseUtility[] | null {
  if (!itemId || itemId <= 0) return null;
  const baseId = itemId > 1000000 ? itemId % 1000000 : itemId;
  return memoryItemVendorsCache.get(baseId) ?? null;
}

export async function fetchItemVendorsCached(itemId: number): Promise<VendorPurchaseUtility[]> {
  const baseId = itemId > 1000000 ? itemId % 1000000 : itemId;
  if (!Number.isInteger(baseId) || baseId <= 0) return [];

  const cached = memoryItemVendorsCache.get(baseId);
  if (cached !== undefined) return cached;

  const existing = inflightItemVendorsRequests.get(baseId);
  if (existing) return existing;

  const task = (async (): Promise<VendorPurchaseUtility[]> => {
    let resolved: VendorPurchaseUtility[] = [];
    let resolvedFromServer = false;

    try {
      const res = await apiFetchWithTimeout(`/api/item/${baseId}/vendors`, {}, 5500);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.vendors)) {
          resolved = mergeAndSortVendors(
            data.vendors as VendorPurchaseUtility[],
            baseId === 4570 ? PHOENIX_DOWN_STARTING_VENDORS : undefined
          );
          resolvedFromServer = true;
        }
      }
    } catch {
      // Fall back to direct GarlandTools + XIVAPI v2 lookup
    }

    if (!resolvedFromServer) {
      const garlandMeta = await fetchGarlandItemAcquisition(baseId).catch(() => null);
      if (garlandMeta?.vendors && garlandMeta.vendors.length > 0) {
        resolved = mergeAndSortVendors(
          garlandMeta.vendors,
          baseId === 4570 ? PHOENIX_DOWN_STARTING_VENDORS : undefined
        );
      } else if (baseId === 4570) {
        resolved = PHOENIX_DOWN_STARTING_VENDORS;
      }
    }

    if (memoryItemVendorsCache.size > 500) {
      const firstKey = memoryItemVendorsCache.keys().next().value;
      if (firstKey !== undefined) memoryItemVendorsCache.delete(firstKey);
    }
    memoryItemVendorsCache.set(baseId, resolved);
    return resolved;
  })().finally(() => {
    inflightItemVendorsRequests.delete(baseId);
  });

  inflightItemVendorsRequests.set(baseId, task);
  return task;
}

const memoryGearUpgradePathCache = new Map<number, GearUpgradePathResult>();
const inflightGearUpgradePathRequests = new Map<number, Promise<GearUpgradePathResult>>();

export function getCachedGearUpgradePath(itemId?: number | null): GearUpgradePathResult | null {
  if (!itemId || itemId <= 0) return null;
  const baseId = itemId > 1000000 ? itemId % 1000000 : itemId;
  return memoryGearUpgradePathCache.get(baseId) ?? null;
}

function cacheLinkedRewardItem(reward?: CofferRewardItem | null) {
  if (!reward || reward.id <= 0 || !reward.name) return;
  const fullItem = cofferRewardToFFXIVItem(reward);
  saveToLocalCache(fullItem);
  cacheItemTradability(reward.id, !reward.isUntradable);
  if (reward.vendorSellPrice > 0) {
    cacheNpcSellPrice(reward.id, reward.name, reward.vendorSellPrice);
  }
}

export async function fetchGearUpgradePathCached(itemId: number): Promise<GearUpgradePathResult> {
  const baseId = itemId > 1000000 ? itemId % 1000000 : itemId;
  if (!Number.isInteger(baseId) || baseId <= 0) {
    return { itemId: 0, upgradeTarget: null, upgradedFrom: null };
  }

  const cached = memoryGearUpgradePathCache.get(baseId);
  if (cached !== undefined) return cached;

  const existing = inflightGearUpgradePathRequests.get(baseId);
  if (existing) return existing;

  const task = (async (): Promise<GearUpgradePathResult> => {
    try {
      const res = await apiFetchWithTimeout(`/api/item/${baseId}/upgrade-path`, {}, 5000);
      if (!res.ok) throw new Error(`Upgrade path lookup failed: ${res.status}`);
      const data = await res.json();
      const result: GearUpgradePathResult = {
        itemId: baseId,
        upgradeTarget: data?.upgradeTarget || null,
        upgradedFrom: data?.upgradedFrom || null,
      };

      cacheLinkedRewardItem(result.upgradeTarget?.item);
      cacheLinkedRewardItem(result.upgradedFrom?.item);

      if (memoryGearUpgradePathCache.size > 500) {
        const firstKey = memoryGearUpgradePathCache.keys().next().value;
        if (firstKey !== undefined) memoryGearUpgradePathCache.delete(firstKey);
      }
      memoryGearUpgradePathCache.set(baseId, result);
      return result;
    } catch {
      return { itemId: baseId, upgradeTarget: null, upgradedFrom: null };
    } finally {
      inflightGearUpgradePathRequests.delete(baseId);
    }
  })();

  inflightGearUpgradePathRequests.set(baseId, task);
  return task;
}

const memoryLinkedItemsByNameCache = new Map<string, CofferRewardItem>();
const inflightLinkedItemsByNameRequests = new Map<string, Promise<Record<string, CofferRewardItem>>>();

export function getCachedRelicLinkedItems(names: string[]): Record<string, CofferRewardItem> {
  const result: Record<string, CofferRewardItem> = {};
  for (const rawName of names) {
    const key = (rawName || '').trim().toLowerCase();
    if (!key) continue;
    const hit = memoryLinkedItemsByNameCache.get(key);
    if (hit) {
      result[key] = hit;
    }
  }
  return result;
}

export async function fetchRelicLinkedItemsCached(
  names: string[]
): Promise<Record<string, CofferRewardItem>> {
  const cleanNames = Array.from(
    new Set(
      names
        .map((n) => (n || '').trim())
        .filter((n) => n.length >= 2)
    )
  );
  if (cleanNames.length === 0) return {};

  const result: Record<string, CofferRewardItem> = {};
  const missingNames: string[] = [];

  for (const name of cleanNames) {
    const key = name.toLowerCase();
    const cached = memoryLinkedItemsByNameCache.get(key);
    if (cached) {
      result[key] = cached;
    } else {
      missingNames.push(name);
    }
  }

  if (missingNames.length === 0) return result;

  const batchKey = missingNames
    .map((n) => n.toLowerCase())
    .sort()
    .join('|');
  let task = inflightLinkedItemsByNameRequests.get(batchKey);
  if (!task) {
    task = (async (): Promise<Record<string, CofferRewardItem>> => {
      try {
        const res = await apiFetchWithTimeout(
          '/api/items/resolve-names',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ names: missingNames, includeFull: true }),
          },
          5000
        );
        if (!res.ok) throw new Error(`Linked item name lookup failed: ${res.status}`);
        const data = await res.json();
        const fullItems: Record<string, CofferRewardItem> =
          data?.fullItems && typeof data.fullItems === 'object' ? data.fullItems : {};
        const fetchedMap: Record<string, CofferRewardItem> = {};
        for (const [k, reward] of Object.entries(fullItems)) {
          if (reward && reward.id > 0 && reward.name) {
            const normKey = k.toLowerCase().trim();
            fetchedMap[normKey] = reward;
            if (memoryLinkedItemsByNameCache.size > 1000) {
              const firstKey = memoryLinkedItemsByNameCache.keys().next().value;
              if (firstKey !== undefined) memoryLinkedItemsByNameCache.delete(firstKey);
            }
            memoryLinkedItemsByNameCache.set(normKey, reward);
            cacheLinkedRewardItem(reward);
          }
        }
        return fetchedMap;
      } catch {
        return {};
      } finally {
        inflightLinkedItemsByNameRequests.delete(batchKey);
      }
    })();
    inflightLinkedItemsByNameRequests.set(batchKey, task);
  }

  const fetched = await task;
  return { ...result, ...fetched };
}

/**
 * Synchronously enriches an FFXIVItem using local static databases (`ffxivDbById` / `ffxivDbByName`),
 * in-memory API metadata cache (`itemMemoryCache`), and catalog cross-references
 * (Raid tokens/gear, Currency exchanges, Relic weapon/DoH/DoL projects) so inspection
 * modals render completely populated on frame 1.
 */
export function enrichItemSynchronously(item: FFXIVItem, isHQ: boolean = false): FFXIVItem {
  const needsIconOrId =
    !item.id || item.id <= 0 || !item.icon || isGenericPlaceholderIcon(item.icon);
  const cachedIconMeta = needsIconOrId && item.name ? getCachedItemIconAndIdByName(item.name) : null;
  const resolvedId = item.id && item.id > 0 ? item.id : cachedIconMeta?.itemId || 0;

  const localDbItem =
    (resolvedId > 0 ? ffxivDbById.get(resolvedId) : undefined) ||
    (item.name && !item.name.startsWith('Item #')
      ? ffxivDbByName.get(item.name.toLowerCase().trim())
      : undefined) ||
    null;

  const cachedApiMeta = resolvedId > 0 ? getCachedItemMetadata(resolvedId) : null;
  const crossRef = lookupCatalogCrossReference(resolvedId, item.name);

  const hasValidName = Boolean(item.name && !item.name.startsWith('Item #'));
  const resolvedName = hasValidName
    ? item.name
    : cachedApiMeta?.name && !cachedApiMeta.name.startsWith('Item #')
    ? cachedApiMeta.name
    : localDbItem?.name || cachedIconMeta?.name || item.name;

  const resolvedIcon =
    item.icon && !isGenericPlaceholderIcon(item.icon)
      ? item.icon
      : cachedIconMeta?.iconUrl ||
        (cachedApiMeta?.icon && !isGenericPlaceholderIcon(cachedApiMeta.icon) ? cachedApiMeta.icon : '') ||
        (localDbItem?.icon && !isGenericPlaceholderIcon(localDbItem.icon) ? localDbItem.icon : '') ||
        item.icon;

  const hasGenericDescription =
    !item.description ||
    item.description.startsWith('Tracked in-game item') ||
    item.description.includes('Obtained as a quest reward or unlock');
  const resolvedDescription = !hasGenericDescription
    ? item.description
    : cachedApiMeta?.description ||
      localDbItem?.description ||
      crossRef?.descriptionFallback ||
      item.description;

  const mergedQuests =
    item.utility?.quests && item.utility.quests.length > 0
      ? item.utility.quests
      : localDbItem?.utility?.quests && localDbItem.utility.quests.length > 0
      ? localDbItem.utility.quests
      : crossRef?.quests;

  const existingTradeIns =
    item.utility?.tradeIns && item.utility.tradeIns.length > 0
      ? item.utility.tradeIns
      : localDbItem?.utility?.tradeIns && localDbItem.utility.tradeIns.length > 0
      ? localDbItem.utility.tradeIns
      : cachedApiMeta?.utility?.tradeIns && cachedApiMeta.utility.tradeIns.length > 0
      ? cachedApiMeta.utility.tradeIns
      : undefined;

  const existingHasCoords = Boolean(
    existingTradeIns?.some((t) => /X:\s*\d+/i.test(t.location || ''))
  );
  const crossRefHasCoords = Boolean(
    crossRef?.tradeIns?.some((t) => /X:\s*\d+/i.test(t.location || ''))
  );
  const rawMergedTradeIns =
    !existingTradeIns ||
    (crossRef?.tradeIns &&
      crossRef.tradeIns.length > 0 &&
      crossRefHasCoords &&
      (!existingHasCoords || crossRef.tradeIns.length > existingTradeIns.length))
      ? crossRef?.tradeIns || existingTradeIns
      : existingTradeIns;

  const cachedFullVendors = resolvedId > 0 ? getCachedItemVendors(resolvedId) : null;
  const mergedVendorsList = mergeAndSortVendors(
    cachedFullVendors || undefined,
    item.utility?.vendors,
    localDbItem?.utility?.vendors,
    cachedApiMeta?.utility?.vendors,
    crossRef?.vendors
  );
  const mergedVendors = mergedVendorsList.length > 0 ? mergedVendorsList : undefined;

  const fallbackCurrencySource =
    crossRef?.tradeIns?.[0]?.costCurrency ||
    localDbItem?.utility?.tradeIns?.[0]?.costCurrency ||
    cachedApiMeta?.utility?.tradeIns?.[0]?.costCurrency;

  const mergedTradeIns = rawMergedTradeIns
    ? rawMergedTradeIns.map((t, idx) =>
        t.costCurrency
          ? t
          : {
              ...t,
              costCurrency:
                crossRef?.tradeIns?.[idx]?.costCurrency ||
                localDbItem?.utility?.tradeIns?.[idx]?.costCurrency ||
                cachedApiMeta?.utility?.tradeIns?.[idx]?.costCurrency ||
                fallbackCurrencySource,
            }
      )
    : undefined;

  const mergedCrafting =
    item.utility?.crafting && item.utility.crafting.length > 0
      ? item.utility.crafting
      : localDbItem?.utility?.crafting && localDbItem.utility.crafting.length > 0
      ? localDbItem.utility.crafting
      : cachedApiMeta?.utility?.crafting;

  const mergedDesynth = item.utility?.desynthesis || localDbItem?.utility?.desynthesis || cachedApiMeta?.utility?.desynthesis;
  const mergedGc = item.utility?.grandCompany || localDbItem?.utility?.grandCompany || cachedApiMeta?.utility?.grandCompany;

  const bestVendorPrice = Math.max(
    getNpcSellPrice(item),
    localDbItem ? getNpcSellPrice(localDbItem) : 0,
    cachedApiMeta ? getNpcSellPrice(cachedApiMeta) : 0
  );

  const cachedTradable = getCachedItemTradability(resolvedId, resolvedName);
  const explicitUntradable = Boolean(
    item.utility?.isUntradable ||
      item.utility?.marketBoard?.isTradable === false ||
      cachedApiMeta?.utility?.isUntradable ||
      localDbItem?.utility?.isUntradable ||
      crossRef?.isUntradable ||
      cachedTradable === false
  );

  const resolvedUiCategory = item.uiCategory || cachedApiMeta?.uiCategory || localDbItem?.uiCategory;
  const resolvedClassJob =
    item.classJobCategory || cachedApiMeta?.classJobCategory || localDbItem?.classJobCategory;
  const resolvedActualStats =
    item.actualStats || cachedApiMeta?.actualStats || localDbItem?.actualStats;
  const resolvedCategory =
    localDbItem?.category === 'Currency & Scrip' && item.category !== 'Currency & Scrip'
      ? localDbItem.category
      : item.category;
  const levelingMatch =
    (resolvedId > 0 ? LEVELING_GEAR_BY_ID.get(resolvedId) : undefined) ||
    findLevelingGearEntryByName(resolvedName);
  const resolvedItemLevel =
    item.itemLevel && item.itemLevel > 1
      ? item.itemLevel
      : (cachedApiMeta?.itemLevel && cachedApiMeta.itemLevel > 1
          ? cachedApiMeta.itemLevel
          : localDbItem?.itemLevel || levelingMatch?.itemLevel) || item.itemLevel;
  const authoritativeEquipLevel =
    (cachedApiMeta?.equipLevel && cachedApiMeta.equipLevel > 1 ? cachedApiMeta.equipLevel : 0) ||
    (localDbItem?.equipLevel && localDbItem.equipLevel > 1 ? localDbItem.equipLevel : 0) ||
    (levelingMatch?.equipLevel || 0);
  const resolvedEquipLevel =
    item.equipLevel && item.equipLevel > 1
      ? item.equipLevel
      : authoritativeEquipLevel > 1
      ? authoritativeEquipLevel
      : item.equipLevel && item.equipLevel > 0
      ? item.equipLevel
      : cachedApiMeta?.equipLevel || localDbItem?.equipLevel || item.equipLevel;

  const mergedMarketBoard = {
    isTradable: !explicitUntradable && (item.utility?.marketBoard?.isTradable ?? true),
    marketEstimateGil: item.utility?.marketBoard?.marketEstimateGil || 0,
    ...localDbItem?.utility?.marketBoard,
    ...cachedApiMeta?.utility?.marketBoard,
    ...item.utility?.marketBoard,
    ...(explicitUntradable ? { isTradable: false, marketEstimateGil: 0 } : {}),
    ...(bestVendorPrice > 0 ? { vendorSellPrice: bestVendorPrice } : {}),
  };

  return {
    ...item,
    id: resolvedId || (localDbItem?.id ?? item.id),
    name: resolvedName,
    icon: resolvedIcon,
    category: resolvedCategory,
    canBeHQ: Boolean(isHQ || item.canBeHQ || cachedApiMeta?.canBeHQ || localDbItem?.canBeHQ),
    itemLevel: resolvedItemLevel,
    equipLevel: resolvedEquipLevel,
    ...(resolvedUiCategory ? { uiCategory: resolvedUiCategory } : {}),
    ...(resolvedClassJob ? { classJobCategory: resolvedClassJob } : {}),
    ...(resolvedActualStats ? { actualStats: resolvedActualStats } : {}),
    ...(resolvedDescription ? { description: resolvedDescription } : {}),
    ...(item.rarity === 'common' && localDbItem?.rarity && localDbItem.rarity !== 'common'
      ? { rarity: localDbItem.rarity }
      : {}),
    utility: {
      ...localDbItem?.utility,
      ...cachedApiMeta?.utility,
      ...item.utility,
      ...(crossRef?.expansion && !item.utility?.expansion ? { expansion: crossRef.expansion } : {}),
      ...(crossRef?.patchVersion && !item.utility?.patchVersion ? { patchVersion: crossRef.patchVersion } : {}),
      ...(mergedQuests ? { quests: mergedQuests } : {}),
      ...(mergedTradeIns ? { tradeIns: mergedTradeIns } : {}),
      ...(mergedVendors && mergedVendors.length > 0 ? { vendors: mergedVendors } : {}),
      ...(mergedCrafting ? { crafting: mergedCrafting } : {}),
      ...(mergedDesynth ? { desynthesis: mergedDesynth } : {}),
      ...(mergedGc ? { grandCompany: mergedGc } : {}),
      ...(explicitUntradable ? { isUntradable: true } : {}),
      marketBoard: mergedMarketBoard,
    },
  };
}



