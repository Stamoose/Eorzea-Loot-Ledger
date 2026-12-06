import {
  InventorySlot,
  FFXIVItem,
  StorageLocation,
  ItemCategory,
  RecentLootEntry,
  LootAcquisitionSourceType,
} from '../types/ffxiv';
import { resolveItemSynchronous, getSmartIconFallback, getExpansionAndPatchForItem } from './ffxivApiService';
import { classifyFFXIVItem, getAuthenticCategory, isActualEquippableGear, isExplicitlyNonUniqueItem, isVendorUnsellableItem } from '../utils/itemClassificationHelper';
import { identifyRelicWeapon } from '../utils/relicWeaponData';
import { applyVisualBagSortToInventorySlots } from '../utils/ffxivBagSorter';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';

const STORAGE_INVENTORY_KEY = 'ffxiv_inventory';
export const NEW_LOOT_DURATION_MS = 60 * 60 * 1000; // 60 minutes

export function isNewLootActive(
  slot: { isNewInSession?: boolean; newDetectedAt?: number } | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!slot || !slot.isNewInSession) return false;
  if (typeof slot.newDetectedAt === 'number' && !isNaN(slot.newDetectedAt)) {
    return nowMs - slot.newDetectedAt < NEW_LOOT_DURATION_MS;
  }
  return true;
}

const CLEAN_SLATE_MIGRATION_KEY = 'ffxiv_clean_slate_v1_2_0';
const OBSOLETE_KEYS_TO_CLEAN = [
  'ffxiv_api_item_cache_v3',
  'ffxiv_api_item_cache_v2',
  'ffxiv_api_item_cache',
  'ffxiv_market_cache',
  'ffxiv_temp_backup',
  'ffxiv_tracked_projects_v2',
  'ffxiv_completed_projects_v2',
];

export function ensureFreshCharacterSlate(): void {
  try {
    if (localStorage.getItem(CLEAN_SLATE_MIGRATION_KEY) === 'true') {
      return;
    }
    const keysToWipe = [
      STORAGE_INVENTORY_KEY,
      'ffxiv_retainer_names',
      'ffxiv_container_timestamps',
      'ffxiv_attached_file_info',
      'ffxiv_character',
      'ffxiv_tracked_projects_v2',
      'ffxiv_completed_projects_v2',
      'ffxiv_tracked_projects_v3',
      'ffxiv_completed_projects_v3',
      'ffxiv_loot_farm_wishlist_v2',
      'ffxiv_recent_loot_v1',
      ...OBSOLETE_KEYS_TO_CLEAN,
    ];
    for (const k of keysToWipe) {
      localStorage.removeItem(k);
    }
    localStorage.setItem(CLEAN_SLATE_MIGRATION_KEY, 'true');
  } catch {
    // Ignore storage access errors
  }
}

// Run immediately when storageService module loads
ensureFreshCharacterSlate();

// Compact representation to save 90%+ storage space
export interface CompactStoredSlot {
  id: string;
  itemId: number;
  quantity: number;
  location: StorageLocation;
  slotIndex?: number;
  armorySlot?: string;
  retainerId?: string;
  retainerName?: string;
  containerLabel?: string;
  isHQ?: boolean;
  targetGoalQuantity?: number;
  purposeNote?: string;
  isPinned?: boolean;
  newDetectedAt?: number;
  lastUpdated?: string;
  // Optional lightweight custom properties if not found in database
  customName?: string;
  customIcon?: string;
  customCategory?: ItemCategory;
  customItemLevel?: number;
  customMarketPrice?: number;
  customIsTradable?: boolean;
  isLiveMarketPrice?: boolean;
}

const STORAGE_RETAINER_NAMES_KEY = 'ffxiv_retainer_names';
const DEMO_SCION_RETAINERS = new Set(["y'shtola", 'urianger', 'tataru']);

export function saveRetainerNames(names: Record<string, string>): void {
  try {
    const cleaned: Record<string, string> = {};
    Object.entries(names || {}).forEach(([k, v]) => {
      if (typeof v === 'string') {
        const trimmed = v.trim();
        if (
          trimmed &&
          !trimmed.includes('Span<') &&
          !trimmed.startsWith('System.') &&
          !DEMO_SCION_RETAINERS.has(trimmed.toLowerCase())
        ) {
          cleaned[k] = trimmed;
        }
      }
    });
    safeSetItem(STORAGE_RETAINER_NAMES_KEY, JSON.stringify(cleaned));
  } catch {}
}

export function loadRetainerNames(): Record<string, string> {
  try {
    const raw = safeGetItem(STORAGE_RETAINER_NAMES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const cleaned: Record<string, string> = {};
    let hadDemoNames = false;
    Object.entries(parsed || {}).forEach(([k, v]) => {
      if (k === 'retainer_equipped') {
        hadDemoNames = true;
        return;
      }
      if (typeof v === 'string') {
        const trimmed = v.trim();
        if (DEMO_SCION_RETAINERS.has(trimmed.toLowerCase())) {
          hadDemoNames = true;
        } else if (trimmed && !trimmed.includes('Span<') && !trimmed.startsWith('System.')) {
          cleaned[k] = trimmed;
        }
      }
    });
    if (hadDemoNames) {
      safeSetItem(STORAGE_RETAINER_NAMES_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return {};
  }
}

/**
 * Enforce authentic FFXIV physical slot capacity constraints, deduplicate slots,
 * route retainer items to their matching retainer tab, and discard phantom memory slots.
 */
export function sanitizeInventorySlots(
  slots: InventorySlot[],
  explicitRetainerNames?: Record<string, string>,
  sortModes?: {
    isBagVisualSorted?: boolean;
    isSaddleBagVisualSorted?: boolean;
    isRetainerVisualSorted?: boolean;
    isArmoryVisualSorted?: boolean;
  }
): InventorySlot[] {
  if (!Array.isArray(slots) || slots.length === 0) return [];

  const retainerNames = explicitRetainerNames || loadRetainerNames();
  const nameToRetainerLoc = new Map<string, StorageLocation>();
  Object.entries(retainerNames).forEach(([locKey, rName]) => {
    if (locKey.startsWith('retainer_') && locKey !== 'retainer_equipped' && typeof rName === 'string' && rName.trim()) {
      nameToRetainerLoc.set(rName.trim().toLowerCase(), locKey as StorageLocation);
    }
  });

  const bagSlotLimits: Record<string, number> = {
    inventory_1: 35,
    inventory_2: 35,
    inventory_3: 35,
    inventory_4: 35,
    saddlebag: 70,
    retainer_1: 175,
    retainer_2: 175,
    retainer_3: 175,
    retainer_4: 175,
    retainer_5: 175,
    retainer_6: 175,
    retainer_7: 175,
    retainer_8: 175,
    retainer_9: 175,
    retainer_10: 175,
    retainer_equipped: 140,
    armory_chest: 700,
    glamour_dresser: 800,
    armoire: 4000,
    fc_chest: 200,
  };

  const locationCountMap: Record<string, number> = {};
  const seenPhysicalSlots = new Set<string>();
  const sanitizedList: InventorySlot[] = [];

  // Pre-pass: detect corrupted >245 dumps and 1-based (1..175) retainer slots
  const rawRetainerCounts: Record<string, number> = {};
  const retainerSlotStats: Record<string, { minSlot: number; maxSlot: number; hasZeroSlot: boolean }> = {};
  for (const s of slots) {
    if (!s) continue;
    let locKey: string = s.location || 'inventory_1';
    if (locKey === 'retainer_equipped') continue;
    const rName = s.retainerName?.trim();
    if (rName && nameToRetainerLoc.has(rName.toLowerCase())) {
      locKey = nameToRetainerLoc.get(rName.toLowerCase())!;
    }
    if (locKey.startsWith('retainer_')) {
      rawRetainerCounts[locKey] = (rawRetainerCounts[locKey] || 0) + 1;
      if (typeof s.slotIndex === 'number' && !isNaN(s.slotIndex)) {
        if (!retainerSlotStats[locKey]) {
          retainerSlotStats[locKey] = { minSlot: Infinity, maxSlot: -Infinity, hasZeroSlot: false };
        }
        const stats = retainerSlotStats[locKey];
        if (s.slotIndex === 0) stats.hasZeroSlot = true;
        if (s.slotIndex < stats.minSlot) stats.minSlot = s.slotIndex;
        if (s.slotIndex > stats.maxSlot) stats.maxSlot = s.slotIndex;
      }
    }
  }
  const corruptedRetainerDump = new Set<string>(
    Object.entries(rawRetainerCounts)
      .filter(([, count]) => count > 245)
      .map(([loc]) => loc)
  );
  const oneBasedRetainers = new Set<string>(
    Object.entries(retainerSlotStats)
      .filter(([, stats]) => !stats.hasZeroSlot && stats.minSlot >= 1 && stats.maxSlot === 175)
      .map(([loc]) => loc)
  );

  for (const s of slots) {
    if (!s || !s.item || !s.item.name) continue;
    if (s.location === 'equipped') continue;

    const nameLower = s.item.name.toLowerCase();
    if (nameLower === 'false' || nameLower === 'true' || nameLower === 'null') continue;
    if (s.itemId <= 0 || s.itemId >= 2000000 || s.quantity <= 0 || s.quantity > 9999) continue;

    // Discard legacy demo Scion retainer items ("Y'shtola", "Urianger", "Tataru")
    if (s.retainerName && DEMO_SCION_RETAINERS.has(s.retainerName.trim().toLowerCase())) {
      continue;
    }

    let locKey: StorageLocation = (s.location || 'inventory_1') as StorageLocation;
    let resolvedRetainerName = s.retainerName?.trim();
    const isRetainerEquipped = locKey === 'retainer_equipped';
    let resolvedRetainerId = s.retainerId?.trim();

    if (isRetainerEquipped) {
      if (!resolvedRetainerId && resolvedRetainerName && nameToRetainerLoc.has(resolvedRetainerName.toLowerCase())) {
        resolvedRetainerId = nameToRetainerLoc.get(resolvedRetainerName.toLowerCase());
      }
      if (!resolvedRetainerName && resolvedRetainerId && retainerNames[resolvedRetainerId]) {
        resolvedRetainerName = retainerNames[resolvedRetainerId];
      }
    } else if (resolvedRetainerName && nameToRetainerLoc.has(resolvedRetainerName.toLowerCase())) {
      locKey = nameToRetainerLoc.get(resolvedRetainerName.toLowerCase())!;
    } else if (locKey.startsWith('retainer_') && retainerNames[locKey]) {
      resolvedRetainerName = retainerNames[locKey];
    }

    // Discard phantom slab dump if an older plugin read unloaded RetainerPage1..7 memory (>245 items in one retainer)
    if (!isRetainerEquipped && corruptedRetainerDump.has(locKey)) {
      continue;
    }

    // Validate physical slot index range per container type
    const hasSlotIdx = typeof s.slotIndex === 'number' && !isNaN(s.slotIndex);
    let normalizedSlotIdx = hasSlotIdx ? s.slotIndex! : undefined;
    if (normalizedSlotIdx !== undefined) {
      if (!isRetainerEquipped && oneBasedRetainers.has(locKey)) {
        normalizedSlotIdx = normalizedSlotIdx - 1;
      }
      const idx = normalizedSlotIdx;
      if (idx < 0) continue;
      if (locKey.startsWith('inventory_') && idx >= 35) continue;
      if (locKey === 'saddlebag' && idx >= 140) continue;
      if (!isRetainerEquipped && locKey.startsWith('retainer_') && idx >= 175) continue;
      if (isRetainerEquipped && idx >= 14) continue;
      if (locKey === 'armory_chest' && idx >= 50) continue;

      // Deduplicate physical slot in the same container/compartment
      const physicalKey = isRetainerEquipped
        ? `${locKey}:${resolvedRetainerId || resolvedRetainerName || ''}:${s.armorySlot || ''}:${normalizedSlotIdx}`
        : `${locKey}:${s.armorySlot || ''}:${normalizedSlotIdx}`;
      if (seenPhysicalSlots.has(physicalKey)) {
        continue;
      }
      seenPhysicalSlots.add(physicalKey);
    }

    const maxAllowed = bagSlotLimits[locKey] || 175;
    const currentCount = locationCountMap[locKey] || 0;

    if (currentCount < maxAllowed) {
      locationCountMap[locKey] = currentCount + 1;
      const isEquipLoc =
        locKey === 'armory_chest' ||
        locKey === 'glamour_dresser' ||
        locKey === 'armoire' ||
        locKey === 'retainer_equipped';
      const verifiedRelic = identifyRelicWeapon(s.item.name);
      const trustedCategoryInput =
        s.item.uiCategory ||
        (s.item.category &&
        s.item.category !== 'Gear & Glamour' &&
        s.item.category !== 'Miscellany & Salvage' &&
        s.item.category !== 'Materia & Catalyst'
          ? s.item.category
          : undefined);
      const trustedEquipLevel =
        s.item.uiCategory || isEquipLoc
          ? (s.item.equipLevel || 0)
          : (s.item.equipLevel || 0) > 1
          ? s.item.equipLevel
          : 0;
      const nextCategory: ItemCategory = isEquipLoc
        ? 'Gear & Glamour'
        : getAuthenticCategory(
            s.item.name,
            trustedCategoryInput,
            s.item.itemLevel,
            trustedEquipLevel,
            s.item.description
          );
      const nonGearRareCategories = new Set<ItemCategory>([
        'Food & Tincture',
        'Crafting Material',
        'Housing & Furnishing',
        'Music & Orchestrion',
      ]);
      const nextRarity = verifiedRelic
        ? 'relic'
        : s.item.rarity === 'relic'
        ? 'rare'
        : nextCategory !== 'Gear & Glamour' &&
          s.item.rarity === 'rare' &&
          (nonGearRareCategories.has(nextCategory) || s.item.utility?.marketBoard?.isTradable !== false)
        ? 'common'
        : s.item.rarity;
      const effectiveEquipForPatch = nextCategory === 'Gear & Glamour' ? trustedEquipLevel : 0;
      const rawIlvlForPatch =
        (s.item.itemLevel || 0) > 1
          ? s.item.itemLevel
          : 1;
      const nextExpPatch = getExpansionAndPatchForItem(
        s.item.name,
        rawIlvlForPatch,
        effectiveEquipForPatch,
        s.item.utility?.patchVersion
      );

      const cls = classifyFFXIVItem(
        s.item.name,
        trustedCategoryInput,
        rawIlvlForPatch,
        trustedEquipLevel,
        s.item.utility?.marketBoard?.isTradable,
        s.isHQ,
        true,
        nextExpPatch.patchVersion,
        s.item.description
      );
      const isUniqueItem = isExplicitlyNonUniqueItem(s.item.name, s.itemId)
        ? false
        : Boolean(cls.isUnique || s.item.utility?.isUnique);
      const isGearForIlvl = isActualEquippableGear(
        s.item.name,
        nextCategory,
        trustedEquipLevel,
        s.item.description
      );
      const sanitizedIlvl = isGearForIlvl ? (s.item.itemLevel > 0 ? s.item.itemLevel : 1) : 0;
      const sanitizedQuantity = isUniqueItem ? 1 : Math.max(1, s.quantity || 1);

      const isTradable = !cls.isUntradable && s.item.utility?.marketBoard?.isTradable !== false;
      const isLiveUniversalis = Boolean(isTradable && s.item.utility?.marketBoard?.isLiveUniversalis);
      const repairedMarketEst =
        isLiveUniversalis && (s.item.utility?.marketBoard?.marketEstimateGil || 0) > 0
          ? s.item.utility!.marketBoard!.marketEstimateGil!
          : 0;
      const repairedVerdict =
        nextCategory !== 'Gear & Glamour' && s.item.utility?.verdict === 'gc_turnin'
          ? nextCategory === 'Food & Tincture'
            ? 'food_buff'
            : nextCategory === 'Crafting Material'
            ? 'high_value_craft'
            : 'raid_exchange'
          : s.item.utility?.verdict;
      const repairedVerdictLabel =
        nextCategory !== 'Gear & Glamour' && s.item.utility?.verdict === 'gc_turnin'
          ? nextCategory === 'Food & Tincture'
            ? 'Consumable Buff'
            : nextCategory === 'Crafting Material'
            ? 'Crafting / Market'
            : 'In-game Item'
          : s.item.utility?.verdictLabel;

      const isStillNew = isNewLootActive(s);

      const sanitizedEquipLevel =
        nextCategory === 'Gear & Glamour'
          ? sanitizedIlvl >= 690
            ? Math.max(trustedEquipLevel, 100)
            : sanitizedIlvl >= 560 && trustedEquipLevel < 90
            ? 90
            : sanitizedIlvl >= 430 && trustedEquipLevel < 80
            ? 80
            : trustedEquipLevel
          : 0;

      const sanitizedVendorSellPrice = isVendorUnsellableItem(
        s.item.name,
        nextCategory,
        cls.sourceCategory,
        cls.sourceBadge,
        !isTradable,
        s.item.description
      )
        ? 0
        : (s.item.utility?.marketBoard?.vendorSellPrice || 0);

      sanitizedList.push({
        ...s,
        quantity: sanitizedQuantity,
        location: locKey,
        retainerName: resolvedRetainerName,
        isNewInSession: isStillNew,
        newDetectedAt: isStillNew ? s.newDetectedAt : undefined,
        item: {
          ...s.item,
          category: nextCategory,
          itemLevel: sanitizedIlvl,
          equipLevel: sanitizedEquipLevel,
          rarity: nextRarity,
          stackSize:
            nextCategory === 'Gear & Glamour' || isUniqueItem
              ? 1
              : Math.max(999, s.item.stackSize || 999),
          utility: {
            ...s.item.utility,
            verdict: repairedVerdict,
            verdictLabel: repairedVerdictLabel,
            isUnique: isUniqueItem,
            isGlamourEligible: Boolean(verifiedRelic || nextCategory === 'Gear & Glamour'),
            isUntradable: !isTradable,
            expansion: nextExpPatch.expansion,
            patchVersion: nextExpPatch.patchVersion,
            marketBoard: {
              ...(s.item.utility?.marketBoard || {}),
              isTradable,
              vendorSellPrice: sanitizedVendorSellPrice,
              marketEstimateGil: repairedMarketEst,
              isLiveUniversalis,
            },
          },
        },
      });
    }
  }

  return applyVisualBagSortToInventorySlots(
    sanitizedList,
    Boolean(sortModes?.isBagVisualSorted),
    Boolean(sortModes?.isSaddleBagVisualSorted),
    Boolean(sortModes?.isRetainerVisualSorted),
    Boolean(sortModes?.isArmoryVisualSorted)
  );
}

/**
 * Free up space by cleaning obsolete or bulky cache keys
 */
export function purgeObsoleteStorageKeys(): void {
  try {
    for (const key of OBSOLETE_KEYS_TO_CLEAN) {
      localStorage.removeItem(key);
    }
  } catch (e) {
    // Ignore storage cleanup error
  }
}

/**
 * Safe wrapper for localStorage.setItem that catches quota exceeded errors
 */
export function safeSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error: any) {
    console.warn(`localStorage quota error while saving "${key}". Attempting cleanup...`, error);
    try {
      // Purge non-essential caches and retry
      purgeObsoleteStorageKeys();
      localStorage.setItem(key, value);
      return true;
    } catch (secondError) {
      console.error(`localStorage quota permanently exceeded for "${key}". Storing in memory fallback.`, secondError);
      return false;
    }
  }
}

/**
 * Safe wrapper for localStorage.getItem
 */
export function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Compact and save inventory slots to localStorage
 */
export function saveInventoryToStorage(inventory: InventorySlot[]): boolean {
  if (!Array.isArray(inventory)) return false;

  try {
    const currentRetainerNames = loadRetainerNames();
    let retainerNamesChanged = false;

    // Sanitize & deduplicate before persisting
    const filtered = sanitizeInventorySlots(inventory, currentRetainerNames);

    // Convert to compact representations
    const compactList: CompactStoredSlot[] = filtered.map((slot) => {
      if (slot.location?.startsWith('retainer_') && slot.location !== 'retainer_equipped' && slot.retainerName) {
        const cleanName = slot.retainerName.trim();
        if (
          cleanName &&
          !cleanName.includes('Span<') &&
          !cleanName.includes('System.') &&
          cleanName.toLowerCase() !== 'null' &&
          !DEMO_SCION_RETAINERS.has(cleanName.toLowerCase())
        ) {
          // Only set if this retainer slot doesn't already have an authoritative name from RetainerManager
          if (!currentRetainerNames[slot.location]) {
            currentRetainerNames[slot.location] = cleanName;
            retainerNamesChanged = true;
          }
        }
      }

      const resolvedSavedRetainerName =
        slot.location === 'retainer_equipped'
          ? ((slot.retainerId && currentRetainerNames[slot.retainerId]) || slot.retainerName)
          : (currentRetainerNames[slot.location] || slot.retainerName);

      const compact: CompactStoredSlot = {
        id: slot.id,
        itemId: slot.itemId,
        quantity: typeof slot.quantity === 'number' && !isNaN(slot.quantity) ? Math.max(1, slot.quantity) : 1,
        location: slot.location || 'inventory_1',
        slotIndex: typeof slot.slotIndex === 'number' ? slot.slotIndex : undefined,
        armorySlot: slot.armorySlot,
        retainerId: slot.retainerId,
        retainerName: resolvedSavedRetainerName,
        containerLabel: slot.containerLabel,
        isHQ: !!slot.isHQ,
        targetGoalQuantity: slot.targetGoalQuantity,
        purposeNote: slot.purposeNote,
        isPinned: !!slot.isPinned,
        newDetectedAt: isNewLootActive(slot) ? (slot.newDetectedAt || Date.now()) : undefined,
        lastUpdated: slot.lastUpdated,
      };

      // Always persist resolved name, authentic icon, category, and itemLevel so rehydration never loses GarlandTools metadata
      if (slot.item) {
        if (slot.item.name && slot.item.name !== `Item #${slot.itemId}`) {
          compact.customName = slot.item.name;
        }
        if (
          slot.item.icon &&
          !slot.item.icon.includes('020001.png') &&
          !slot.item.icon.includes('020801.png') &&
          !slot.item.icon.includes('020501.png') &&
          !slot.item.icon.includes('026168.png') &&
          !slot.item.icon.includes('065089.png')
        ) {
          compact.customIcon = slot.item.icon;
        }
        if (slot.item.category) {
          compact.customCategory = slot.item.category;
        }
        if (slot.item.itemLevel && slot.item.itemLevel !== 1 && slot.item.itemLevel !== 710) {
          compact.customItemLevel = slot.item.itemLevel;
        }
        if (
          slot.item.utility?.marketBoard?.isLiveUniversalis &&
          (slot.item.utility?.marketBoard?.marketEstimateGil || 0) > 0
        ) {
          compact.customMarketPrice = slot.item.utility.marketBoard.marketEstimateGil;
          compact.isLiveMarketPrice = true;
        }
        if (slot.item.utility?.marketBoard?.isTradable === false) {
          compact.customIsTradable = false;
        }
      }

      return compact;
    });

    if (retainerNamesChanged) {
      saveRetainerNames(currentRetainerNames);
    }

    const serialized = JSON.stringify(compactList);
    return safeSetItem(STORAGE_INVENTORY_KEY, serialized);
  } catch (e) {
    console.warn('Failed to compact and serialize inventory:', e);
    return false;
  }
}

/**
 * Load and rehydrate inventory slots from localStorage
 */
export function loadInventoryFromStorage(): InventorySlot[] | null {
  // Always clean up obsolete keys first to prevent quota overflow
  purgeObsoleteStorageKeys();

  const saved = safeGetItem(STORAGE_INVENTORY_KEY);
  if (!saved) return null;

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    // Filter out legacy demo items (inv-init-*)
    const nonLegacyParsed = parsed.filter((slot: any) => {
      if (!slot) return false;
      const id = String(slot.id || '');
      return !id.startsWith('inv-init-');
    });

    if (nonLegacyParsed.length === 0) {
      // All saved items were obsolete test/demo items; clear storage
      safeSetItem(STORAGE_INVENTORY_KEY, '[]');
      return null;
    }

    const savedNames = loadRetainerNames();

    const rehydrated: InventorySlot[] = nonLegacyParsed
      .map((slot: any): InventorySlot | null => {
        if (!slot) return null;
        const itemId = Number(slot.itemId) || 10001;
        const rawSavedName = slot.customName || slot.item?.name || slot.name;
        const isPlaceholder = !rawSavedName || rawSavedName.startsWith('Item #') || rawSavedName.toLowerCase() === 'null' || rawSavedName.toLowerCase() === 'false';
        const isHQ = !!(slot.isHQ || slot.hq);

        const rawSavedIcon = slot.customIcon || slot.item?.icon;
        const isPoisonedFallbackIcon =
          !rawSavedIcon ||
          rawSavedIcon.trim() === '' ||
          rawSavedIcon.includes('020000/020001.png') ||
          rawSavedIcon.includes('020000/020801.png') ||
          rawSavedIcon.includes('020000/020501.png') ||
          rawSavedIcon.includes('026000/026168.png') ||
          rawSavedIcon.includes('065000/065089.png') ||
          rawSavedIcon.includes('065000/065088.png') ||
          rawSavedIcon.includes('031000/') ||
          rawSavedIcon.includes('files/icons/item/26880.png');
        const validSavedIcon = isPoisonedFallbackIcon ? undefined : rawSavedIcon;
        const savedIlvl = Number(slot.customItemLevel || slot.item?.itemLevel) || undefined;

        const untrustedSavedCat =
          slot.customCategory === 'Gear & Glamour' ||
          slot.customCategory === 'Miscellany & Salvage' ||
          slot.customCategory === 'Materia & Catalyst';
        const rawCandidateCat =
          slot.item?.uiCategory ||
          (!isPlaceholder && !untrustedSavedCat ? slot.customCategory : undefined) ||
          (slot.item?.category &&
          slot.item.category !== 'Gear & Glamour' &&
          slot.item.category !== 'Miscellany & Salvage' &&
          slot.item.category !== 'Materia & Catalyst'
            ? slot.item.category
            : undefined);

        // Resolve base item structure passing validSavedIcon, savedIlvl, and candidate category
        const baseItem = resolveItemSynchronous(
          itemId,
          isPlaceholder ? undefined : rawSavedName,
          isHQ,
          validSavedIcon,
          savedIlvl,
          rawCandidateCat
        );
        const resolvedName = !isPlaceholder && rawSavedName ? rawSavedName : baseItem.name;
        const resolvedId = itemId > 0 ? itemId : (baseItem.id || itemId);
        const finalCandidateCat = rawCandidateCat || baseItem.category;
        const resolvedIlvl = savedIlvl || baseItem.itemLevel;
        const isEquipContainer =
          slot.location === 'armory_chest' ||
          slot.location === 'glamour_dresser' ||
          slot.location === 'armoire' ||
          slot.location === 'retainer_equipped';
        const resolvedCategory: ItemCategory = isEquipContainer
          ? 'Gear & Glamour'
          : getAuthenticCategory(
              resolvedName,
              finalCandidateCat,
              resolvedIlvl,
              baseItem.equipLevel,
              slot.item?.description || baseItem.description
            );

        const resolvedIcon = validSavedIcon || baseItem.icon || getSmartIconFallback(resolvedName, resolvedId);
        const savedTradableHint =
          slot.customIsTradable !== undefined
            ? Boolean(slot.customIsTradable)
            : slot.item?.utility?.marketBoard?.isTradable !== undefined
            ? Boolean(slot.item.utility.marketBoard.isTradable)
            : baseItem.utility?.marketBoard?.isTradable;
        const cls = classifyFFXIVItem(
          resolvedName,
          finalCandidateCat,
          resolvedIlvl,
          resolvedCategory === 'Gear & Glamour' ? baseItem.equipLevel : 0,
          savedTradableHint,
          isHQ,
          true,
          baseItem.utility?.patchVersion,
          slot.item?.description || baseItem.description
        );
        const isItemTradable = !cls.isUntradable && savedTradableHint !== false;
        const hasVerifiedLivePrice =
          isItemTradable &&
          Boolean(slot.isLiveMarketPrice || slot.item?.utility?.marketBoard?.isLiveUniversalis);
        const rawLivePrice = hasVerifiedLivePrice
          ? Number(slot.customMarketPrice || slot.item?.utility?.marketBoard?.marketEstimateGil || 0)
          : 0;

        const isUniqueItem = isExplicitlyNonUniqueItem(resolvedName, resolvedId)
          ? false
          : Boolean(cls.isUnique || slot.item?.utility?.isUnique || baseItem.utility?.isUnique);
        const resolvedEquipForIlvl = resolvedCategory === 'Gear & Glamour' ? baseItem.equipLevel : 0;
        const isGearForIlvl = isActualEquippableGear(
          resolvedName,
          resolvedCategory,
          resolvedEquipForIlvl,
          slot.item?.description || baseItem.description
        );
        const finalItemLevel = isGearForIlvl ? (resolvedIlvl > 0 ? resolvedIlvl : 1) : 0;
        const repairedEquipLevel =
          resolvedCategory === 'Gear & Glamour'
            ? finalItemLevel >= 690
              ? Math.max(resolvedEquipForIlvl, 100)
              : finalItemLevel >= 560 && resolvedEquipForIlvl < 90
              ? 90
              : finalItemLevel >= 430 && resolvedEquipForIlvl < 80
              ? 80
              : resolvedEquipForIlvl
            : 0;
        const rawSlotQty =
          typeof slot.quantity === 'number' && !isNaN(slot.quantity) ? Math.max(1, slot.quantity) : 1;

        const rawSlotVendorPrice =
          slot.item?.utility?.marketBoard?.vendorSellPrice ??
          baseItem.utility?.marketBoard?.vendorSellPrice ??
          0;
        const sanitizedVendorSellPrice = isVendorUnsellableItem(
          resolvedName,
          resolvedCategory,
          cls.sourceCategory,
          cls.sourceBadge,
          !isItemTradable,
          slot.item?.description || baseItem.description
        )
          ? 0
          : rawSlotVendorPrice;

        const hydratedItem: FFXIVItem = {
          ...baseItem,
          id: resolvedId,
          name: resolvedName,
          icon: resolvedIcon,
          category: resolvedCategory,
          equipLevel: repairedEquipLevel,
          itemLevel: finalItemLevel,
          stackSize: resolvedCategory === 'Gear & Glamour' || isUniqueItem ? 1 : 999,
          utility: {
            ...baseItem.utility,
            verdict: baseItem.utility?.verdict || (resolvedCategory === 'Gear & Glamour' ? 'gc_turnin' : 'raid_exchange'),
            verdictLabel: baseItem.utility?.verdictLabel || (resolvedCategory === 'Gear & Glamour' ? 'Grand Company Supply / Glamour' : 'In-game Item'),
            verdictReason: baseItem.utility?.verdictReason || `Classified as ${resolvedCategory}.`,
            isUnique: isUniqueItem,
            isGlamourEligible: Boolean(resolvedCategory === 'Gear & Glamour' || baseItem.rarity === 'relic'),
            isUntradable: !isItemTradable,
            marketBoard: {
              ...baseItem.utility?.marketBoard,
              ...(slot.item?.utility?.marketBoard || {}),
              isTradable: isItemTradable,
              vendorSellPrice: sanitizedVendorSellPrice,
              marketEstimateGil: rawLivePrice,
              isLiveUniversalis: hasVerifiedLivePrice && rawLivePrice > 0,
            },
          },
        };

        const finalRetainerId =
          slot.location === 'retainer_equipped' ? slot.retainerId : undefined;
        const finalRetainerName =
          slot.location === 'retainer_equipped'
            ? ((finalRetainerId && savedNames[finalRetainerId]) || slot.retainerName)
            : ((slot.location?.startsWith('retainer_') ? savedNames[slot.location] : undefined) || slot.retainerName);

        const savedNewDetectedAt =
          typeof slot.newDetectedAt === 'number' && Date.now() - slot.newDetectedAt < NEW_LOOT_DURATION_MS
            ? slot.newDetectedAt
            : undefined;

        return {
          id: slot.id || `slot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          itemId: resolvedId,
          item: hydratedItem,
          quantity: isUniqueItem ? 1 : rawSlotQty,
          isHQ,
          location: slot.location || 'inventory_1',
          slotIndex: typeof slot.slotIndex === 'number' ? slot.slotIndex : undefined,
          armorySlot: slot.armorySlot,
          retainerId: finalRetainerId,
          retainerName: finalRetainerName,
          containerLabel: slot.containerLabel,
          targetGoalQuantity: slot.targetGoalQuantity,
          purposeNote: slot.purposeNote,
          isPinned: !!slot.isPinned,
          isNewInSession: Boolean(savedNewDetectedAt),
          newDetectedAt: savedNewDetectedAt,
          lastUpdated: slot.lastUpdated || new Date().toISOString(),
        };
      })
      .filter((s): s is InventorySlot => Boolean(s && s.item && s.item.name && s.location !== 'equipped'));

    const sanitizedList = sanitizeInventorySlots(rehydrated, savedNames);
    return sanitizedList.length > 0 ? sanitizedList : null;
  } catch (e) {
    console.warn('Failed to parse saved inventory:', e);
    return null;
  }
}

const STORAGE_CHARACTER_KEY = 'ffxiv_character';

export function saveCharacterToStorage(character: any): boolean {
  if (!character) return false;
  try {
    return safeSetItem(STORAGE_CHARACTER_KEY, JSON.stringify(character));
  } catch (e) {
    console.warn('Failed to save character to storage:', e);
    return false;
  }
}

export function getSavedCharacter(): any | null {
  try {
    const raw = safeGetItem(STORAGE_CHARACTER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const STORAGE_CONTAINER_TIMESTAMPS_KEY = 'ffxiv_container_timestamps';

export function loadContainerTimestamps(): Record<string, string> {
  try {
    const raw = safeGetItem(STORAGE_CONTAINER_TIMESTAMPS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveContainerTimestamps(timestamps: Record<string, string>): void {
  try {
    safeSetItem(STORAGE_CONTAINER_TIMESTAMPS_KEY, JSON.stringify(timestamps));
  } catch {
    // Ignore storage write error
  }
}

export function touchContainerTimestamps(
  locations: string[],
  customIso?: string
): Record<string, string> {
  const current = loadContainerTimestamps();
  const iso = customIso || new Date().toISOString();
  let changed = false;
  for (const loc of locations) {
    if (!loc) continue;
    current[loc] = iso;
    changed = true;
  }
  if (changed) {
    saveContainerTimestamps(current);
  }
  return current;
}

export function getContainerLastUpdated(
  location: string,
  inventory: InventorySlot[],
  explicitTimestamps?: Record<string, string>
): string | null {
  const timestamps = explicitTimestamps || loadContainerTimestamps();
  let latestMs = 0;

  if (location === 'all' || location === 'all_storage') {
    if (timestamps.all) {
      const t = Date.parse(timestamps.all);
      if (!isNaN(t) && t > latestMs) latestMs = t;
    }
    Object.values(timestamps).forEach((iso) => {
      const t = Date.parse(iso);
      if (!isNaN(t) && t > latestMs) latestMs = t;
    });
    for (const slot of inventory) {
      if (slot?.lastUpdated) {
        const t = Date.parse(slot.lastUpdated);
        if (!isNaN(t) && t > latestMs) latestMs = t;
      }
    }
  } else if (location === 'all_character_bags') {
    const isCharLoc = (loc: string) =>
      loc.startsWith('inventory_') || loc === 'saddlebag' || loc === 'armory_chest';
    Object.entries(timestamps).forEach(([loc, iso]) => {
      if (!isCharLoc(loc)) return;
      const t = Date.parse(iso);
      if (!isNaN(t) && t > latestMs) latestMs = t;
    });
    for (const slot of inventory) {
      if (slot?.location && isCharLoc(slot.location) && slot.lastUpdated) {
        const t = Date.parse(slot.lastUpdated);
        if (!isNaN(t) && t > latestMs) latestMs = t;
      }
    }
  } else if (location === 'all_retainers') {
    Object.entries(timestamps).forEach(([loc, iso]) => {
      if (!loc.startsWith('retainer_')) return;
      const t = Date.parse(iso);
      if (!isNaN(t) && t > latestMs) latestMs = t;
    });
    for (const slot of inventory) {
      if (slot?.location?.startsWith('retainer_') && slot.lastUpdated) {
        const t = Date.parse(slot.lastUpdated);
        if (!isNaN(t) && t > latestMs) latestMs = t;
      }
    }
  } else {
    if (timestamps[location]) {
      const t = Date.parse(timestamps[location]);
      if (!isNaN(t) && t > latestMs) latestMs = t;
    }
    for (const slot of inventory) {
      if (slot?.location === location && slot.lastUpdated) {
        const t = Date.parse(slot.lastUpdated);
        if (!isNaN(t) && t > latestMs) latestMs = t;
      }
    }
  }

  return latestMs > 0 ? new Date(latestMs).toISOString() : null;
}

export function formatContainerTimestamp(isoOrTimestamp?: string | number | null): string {
  if (!isoOrTimestamp) return 'Not yet synced';
  const date = new Date(isoOrTimestamp);
  if (isNaN(date.getTime())) return 'Not yet synced';

  const dateStr = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return `${dateStr} • ${timeStr}`;
}

const STORAGE_RECENT_LOOT_KEY = 'ffxiv_recent_loot_v1';
const MAX_RECENT_LOOT_ITEMS = 75;

export interface LootAcquisitionContext {
  activeContext?: string | null;
  currencySpentInTick?: boolean;
  spentCurrencyNames?: string[];
}

export function classifyLootAcquisitionSource(
  item: FFXIVItem,
  isHQ: boolean,
  explicitSource?: string,
  context?: LootAcquisitionContext
): { sourceType: LootAcquisitionSourceType; sourceDetail: string } {
  const nameLower = (item?.name || '').toLowerCase();
  const cat = item?.category || 'Miscellany & Salvage';
  const origin = item?.utility?.sourceOrigin || '';
  const originLower = origin.toLowerCase();
  const isTradable = !item?.utility?.isUntradable && (item?.utility?.marketBoard?.isTradable ?? true);
  const srcHint = (explicitSource || '').toLowerCase();
  const activeCtx = (context?.activeContext || '').toLowerCase();

  if (srcHint.includes('market') || srcHint.includes('auction') || srcHint.includes('retainer')) {
    return {
      sourceType: 'Market Board / Trade',
      sourceDetail: 'Purchased from Market Board / Player Trade',
    };
  }
  if (srcHint.includes('vendor') || srcHint.includes('shop') || srcHint.includes('tomestone') || srcHint.includes('scrip') || srcHint.includes('exchange')) {
    return {
      sourceType: 'Vendor / Token Exchange',
      sourceDetail: origin || 'Acquired via Vendor / Scrip / Tomestone Exchange',
    };
  }

  // Context-aware Market Board purchase detection from active UI addon
  if (activeCtx === 'market') {
    return {
      sourceType: 'Market Board / Trade',
      sourceDetail: 'Purchased from Market Board',
    };
  }

  // Same-tick currency/token spend correlation OR open vendor/exchange window overrides generic drop fallbacks
  if (context?.currencySpentInTick || activeCtx === 'shop') {
    const spentList = (context?.spentCurrencyNames || []).filter(Boolean);
    return {
      sourceType: 'Vendor / Token Exchange',
      sourceDetail:
        spentList.length > 0
          ? `Exchanged using ${spentList.slice(0, 2).join(', ')}`
          : origin || 'Vendor / Token Exchange Purchase',
    };
  }

  // 1. Raid / Trial Totems, Books, & Savage/Extreme Coffer Drops
  if (
    cat === 'Raid Totem & Token' ||
    nameLower.includes('manifesto') ||
    nameLower.includes('totem') ||
    nameLower.includes('token') ||
    nameLower.includes('blade of ') ||
    nameLower.includes('coffer') ||
    originLower.includes('savage') ||
    originLower.includes('extreme') ||
    originLower.includes('ultimate') ||
    originLower.includes('arcadion') ||
    originLower.includes('raid') ||
    originLower.includes('trial')
  ) {
    return {
      sourceType: 'Raid / Trial Drop',
      sourceDetail: origin || 'Raid / Trial Duty Coffer or Totem Drop',
    };
  }

  // 2. Relic & Custom Delivery / Quest Items
  if (
    cat === 'Relic Weapon Material' ||
    cat === 'Custom Delivery & Quest' ||
    item?.rarity === 'relic' ||
    originLower.includes('quest') ||
    originLower.includes('relic') ||
    originLower.includes('fates')
  ) {
    return {
      sourceType: 'Quest / Coffer Reward',
      sourceDetail: origin || 'Relic Quest / FATE / Duty Reward',
    };
  }

  // 3. Currency, Scrips, Vouchers, Allied Society & Vendor Exchange Items
  if (
    cat === 'Currency & Scrip' ||
    cat === 'Allied Society Token' ||
    nameLower.includes('voucher') ||
    nameLower.includes('prism') ||
    nameLower.includes('dispeller') ||
    nameLower.includes('dark matter') ||
    nameLower.includes('venture') ||
    nameLower.includes('aetheryte ticket') ||
    originLower.includes('tomestone') ||
    originLower.includes('scrip') ||
    originLower.includes('grand company') ||
    originLower.includes('vendor')
  ) {
    return {
      sourceType: 'Vendor / Shop Purchase',
      sourceDetail: origin || 'NPC Vendor / Tomestone / Scrip Exchange',
    };
  }

  // 4. Untradable Dungeon / Duty Gear Drops vs Tradable Market Board / Crafted Gear
  if (cat === 'Gear & Glamour') {
    if (!isTradable || item?.utility?.isUntradable || item?.rarity === 'uncommon') {
      return {
        sourceType: 'Enemy / Duty Drop',
        sourceDetail: origin || 'Dungeon Boss Coffer / Duty Loot Drop',
      };
    }
    if (isHQ) {
      return {
        sourceType: 'Market Board / Trade',
        sourceDetail: 'HQ Crafted Gear • Market Board / Crafter',
      };
    }
    return {
      sourceType: 'Vendor / Shop Purchase',
      sourceDetail: origin || 'Merchant / Market Board Apparel',
    };
  }

  // 5. Housing, Music Rolls, Food, Tinctures, Materia (frequently bought on Market Board or Vendor/Exchange)
  if (cat === 'Music & Orchestrion') {
    return {
      sourceType: isTradable ? 'Market Board / Trade' : 'Vendor / Shop Purchase',
      sourceDetail: isTradable ? 'Orchestrion Roll • Market Board / Duty / Crafted' : 'Orchestrion Roll • Vendor / Achievement / Quest',
    };
  }

  if (cat === 'Housing & Furnishing') {
    return {
      sourceType: isTradable ? 'Market Board / Trade' : 'Vendor / Shop Purchase',
      sourceDetail: isTradable ? 'Housing Furnishing • Market Board / Crafted' : 'Housing Merchant / Estate Vendor',
    };
  }

  if (cat === 'Food & Tincture') {
    return {
      sourceType: isHQ ? 'Market Board / Trade' : 'Vendor / Shop Purchase',
      sourceDetail: isHQ ? 'HQ Raid Consumable • Market Board / Culinarian' : 'Culinary / Alchemical Provision',
    };
  }

  if (cat === 'Materia & Catalyst') {
    return {
      sourceType: 'Vendor / Shop Purchase',
      sourceDetail: 'Materia Cluster Exchange / Spiritbond Extraction',
    };
  }

  // 6. Crafting Materials (Monster Drops vs Gathered Nodes vs Market Board)
  if (cat === 'Crafting Material') {
    if (
      nameLower.includes('hide') ||
      nameLower.includes('skin') ||
      nameLower.includes('sinew') ||
      nameLower.includes('horn') ||
      nameLower.includes('fang') ||
      nameLower.includes('claw') ||
      nameLower.includes('wing') ||
      nameLower.includes('scale') ||
      nameLower.includes('fleece') ||
      nameLower.includes('blood') ||
      nameLower.includes('secretions')
    ) {
      return {
        sourceType: 'Enemy / Duty Drop',
        sourceDetail: 'Overworld Monster Drop / Hunting Venture',
      };
    }
    if (
      nameLower.includes('ore') ||
      nameLower.includes('log') ||
      nameLower.includes('lumber') ||
      nameLower.includes('ingot') ||
      nameLower.includes('sand') ||
      nameLower.includes('water') ||
      nameLower.includes('cotton') ||
      nameLower.includes('branch') ||
      nameLower.includes('cocoon') ||
      nameLower.includes('crystal') ||
      nameLower.includes('cluster') ||
      nameLower.includes('shard')
    ) {
      return {
        sourceType: 'Gathered / Field Drop',
        sourceDetail: 'Botanist / Miner Gathering Node or Retainer Venture',
      };
    }
    return {
      sourceType: isTradable ? 'Market Board / Trade' : 'Gathered / Field Drop',
      sourceDetail: origin || (isTradable ? 'Crafting Reagent • Market Board / Gathered' : 'Field / Duty Material Drop'),
    };
  }

  return {
    sourceType: isTradable ? 'Market Board / Trade' : 'Enemy / Duty Drop',
    sourceDetail: origin || (isTradable ? 'Market Board / Trade Acquisition' : 'In-Game Duty / Field Loot Drop'),
  };
}

export function loadRecentLootHistory(): RecentLootEntry[] {
  try {
    const raw = safeGetItem(STORAGE_RECENT_LOOT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, MAX_RECENT_LOOT_ITEMS).map((entry: RecentLootEntry) => {
        const cls = classifyFFXIVItem(entry?.name || '', entry?.category, entry?.itemLevel || 1, 0, true, Boolean(entry?.isHQ));
        const hasLivePrice = Boolean(entry?.isLiveUniversalis) && !cls.isUntradable && (entry?.estimatedGil || 0) > 0;
        return {
          ...entry,
          estimatedGil: hasLivePrice ? entry.estimatedGil : undefined,
          isLiveUniversalis: hasLivePrice,
        };
      });
    }
    return [];
  } catch {
    return [];
  }
}

export function saveRecentLootHistory(entries: RecentLootEntry[]): void {
  try {
    const trimmed = entries.slice(0, MAX_RECENT_LOOT_ITEMS).map((entry) => ({
      ...entry,
      estimatedGil: entry.isLiveUniversalis && (entry.estimatedGil || 0) > 0 ? entry.estimatedGil : undefined,
      isLiveUniversalis: Boolean(entry.isLiveUniversalis && (entry.estimatedGil || 0) > 0),
    }));
    safeSetItem(STORAGE_RECENT_LOOT_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage write error
  }
}

export function appendRecentLootEntries(newEntries: RecentLootEntry[]): RecentLootEntry[] {
  if (!Array.isArray(newEntries) || newEntries.length === 0) {
    return loadRecentLootHistory();
  }
  const current = loadRecentLootHistory();
  const combined = [...newEntries, ...current].slice(0, MAX_RECENT_LOOT_ITEMS);
  saveRecentLootHistory(combined);
  return combined;
}

export function clearRecentLootHistory(): void {
  try {
    localStorage.removeItem(STORAGE_RECENT_LOOT_KEY);
  } catch {}
}

export interface StorageContainerMeta {
  id: StorageLocation;
  label: string;
  count: number;
  group: 'bags' | 'retainers' | 'armory';
  shortNumber?: number;
}

export function getStorageContainersMeta(inventory: InventorySlot[]): {
  bagItems: StorageContainerMeta[];
  retainerItems: StorageContainerMeta[];
  armoryItem: StorageContainerMeta;
  allItems: StorageContainerMeta[];
  counts: Record<string, number>;
} {
  const counts: Record<string, number> = {};
  inventory.forEach((slot) => {
    if (
      slot?.location &&
      typeof slot.itemId === 'number' &&
      slot.itemId > 0 &&
      slot.itemId < 2000000 &&
      typeof slot.quantity === 'number' &&
      slot.quantity > 0 &&
      Boolean(slot.item?.name)
    ) {
      counts[slot.location] = (counts[slot.location] || 0) + 1;
    }
  });

  const bagItems: StorageContainerMeta[] = [
    { id: 'inventory_1', label: 'Bag 1', count: counts['inventory_1'] || 0, group: 'bags', shortNumber: 1 },
    { id: 'inventory_2', label: 'Bag 2', count: counts['inventory_2'] || 0, group: 'bags', shortNumber: 2 },
    { id: 'inventory_3', label: 'Bag 3', count: counts['inventory_3'] || 0, group: 'bags', shortNumber: 3 },
    { id: 'inventory_4', label: 'Bag 4', count: counts['inventory_4'] || 0, group: 'bags', shortNumber: 4 },
    { id: 'saddlebag', label: 'Chocobo Saddlebag', count: counts['saddlebag'] || 0, group: 'bags' },
  ];

  let maxRetainerFound = 0;
  const retainerCustomNames = new Map<number, string>();
  const demoScionNames = new Set(["y'shtola", 'urianger', 'tataru']);

  const savedRetainers = loadRetainerNames();
  Object.entries(savedRetainers).forEach(([key, name]) => {
    if (key.startsWith('retainer_') && typeof name === 'string') {
      const num = parseInt(key.replace('retainer_', ''), 10);
      const clean = name.trim();
      if (
        !isNaN(num) &&
        num >= 1 &&
        num <= 10 &&
        clean &&
        !clean.includes('Span<') &&
        !clean.includes('System.') &&
        !demoScionNames.has(clean.toLowerCase())
      ) {
        if (num > maxRetainerFound) maxRetainerFound = num;
        retainerCustomNames.set(num, clean);
      }
    }
  });

  inventory.forEach((slot) => {
    const retainerLoc =
      slot.location === 'retainer_equipped' ? slot.retainerId : slot.location;
    if (retainerLoc?.startsWith('retainer_') && retainerLoc !== 'retainer_equipped') {
      const num = parseInt(retainerLoc.replace('retainer_', ''), 10);
      if (!isNaN(num)) {
        const rName = slot.retainerName?.trim();
        if (rName && demoScionNames.has(rName.toLowerCase())) {
          return;
        }
        if (num > maxRetainerFound) maxRetainerFound = Math.min(10, num);
        if (
          rName &&
          !rName.includes('Span<') &&
          !rName.includes('System.') &&
          rName.toLowerCase() !== 'null' &&
          !retainerCustomNames.has(num)
        ) {
          retainerCustomNames.set(num, rName);
        }
      }
    }
  });

  const retainerItems: StorageContainerMeta[] = [];
  for (let i = 1; i <= maxRetainerFound; i++) {
    const id = `retainer_${i}` as StorageLocation;
    retainerItems.push({
      id,
      label: retainerCustomNames.get(i) || `Retainer ${i}`,
      count: counts[id] || 0,
      group: 'retainers',
      shortNumber: i,
    });
  }

  const armoryItem: StorageContainerMeta = {
    id: 'armory_chest',
    label: 'Armoury Chest',
    count: counts['armory_chest'] || 0,
    group: 'armory',
  };

  return {
    bagItems,
    retainerItems,
    armoryItem,
    allItems: [...bagItems, ...retainerItems, armoryItem],
    counts,
  };
}

const STORAGE_INVENTORY_BASELINES_KEY = 'ffxiv_inventory_baselines_v1';
const STORAGE_INVENTORY_OWNER_KEY = 'ffxiv_inventory_owner_v1';

export interface CharacterInventoryBaselineSnapshot {
  characterKey: string;
  baselinedContainers: string[];
  globalTotals: Record<string, number>;
  containerTotals: Record<string, number>;
  establishedAt: number;
  updatedAt: number;
}

export function buildInventoryBaselineCharacterKey(input: {
  characterId?: string | number | null;
  name?: string | null;
  world?: string | null;
}): string {
  const rawId =
    input.characterId !== undefined && input.characterId !== null
      ? String(input.characterId).trim()
      : '';
  const validId =
    rawId &&
    rawId !== '0' &&
    rawId !== 'char-default' &&
    rawId.toLowerCase() !== 'unknown'
      ? rawId.toLowerCase()
      : '';

  const rawName = typeof input.name === 'string' ? input.name.trim() : '';
  const validName =
    rawName && rawName !== 'Warrior of Light' ? rawName.toLowerCase() : '';

  const rawWorld = typeof input.world === 'string' ? input.world.trim() : '';
  const validWorld =
    rawWorld && rawWorld !== 'Eorzea' ? rawWorld.toLowerCase() : '';

  if (validId && validName && validWorld) {
    return `id:${validId}|${validName}@${validWorld}`;
  }
  if (validName && validWorld) {
    return `${validName}@${validWorld}`;
  }
  if (validId) {
    return `id:${validId}`;
  }
  if (validName) {
    return `${validName}@`;
  }
  return '';
}

function splitBaselineKey(key: string): { idPart: string; namePart: string; worldPart: string } {
  const trimmed = (key || '').trim().toLowerCase();
  if (!trimmed) return { idPart: '', namePart: '', worldPart: '' };
  let idPart = '';
  let nameWorld = trimmed;
  if (trimmed.startsWith('id:')) {
    const pipeIdx = trimmed.indexOf('|');
    if (pipeIdx >= 0) {
      idPart = trimmed.slice(3, pipeIdx);
      nameWorld = trimmed.slice(pipeIdx + 1);
    } else {
      return { idPart: trimmed.slice(3), namePart: '', worldPart: '' };
    }
  }
  const atIdx = nameWorld.indexOf('@');
  if (atIdx >= 0) {
    return {
      idPart,
      namePart: nameWorld.slice(0, atIdx),
      worldPart: nameWorld.slice(atIdx + 1),
    };
  }
  return { idPart, namePart: nameWorld, worldPart: '' };
}

export function areInventoryBaselineKeysCompatible(keyA: string, keyB: string): boolean {
  if (!keyA || !keyB) return false;
  if (keyA === keyB) return true;
  const a = splitBaselineKey(keyA);
  const b = splitBaselineKey(keyB);
  if (a.idPart && b.idPart) {
    return a.idPart === b.idPart;
  }
  if (a.namePart && b.namePart) {
    if (a.namePart !== b.namePart) return false;
    if (a.worldPart && b.worldPart && a.worldPart !== b.worldPart) return false;
    return true;
  }
  return false;
}

export function getInventorySlotBaselineContainerKey(slot: Pick<InventorySlot, 'location' | 'retainerId' | 'retainerName'>): string {
  return slot.location === 'retainer_equipped'
    ? `retainer_equipped:${(slot.retainerId || slot.retainerName || 'default').trim().toLowerCase()}`
    : slot.location;
}

export function computeInventoryBaselineTotals(
  slots: InventorySlot[],
  baselinedContainers: Set<string>
): { globalTotals: Record<string, number>; containerTotals: Record<string, number> } {
  const globalTotals: Record<string, number> = {};
  const containerTotals: Record<string, number> = {};
  for (const s of slots) {
    const qty = Math.max(1, s.quantity || 1);
    const locItemKey = `${s.location}:${s.itemId}:${s.isHQ ? '1' : '0'}`;
    containerTotals[locItemKey] = (containerTotals[locItemKey] || 0) + qty;
    if (baselinedContainers.has(getInventorySlotBaselineContainerKey(s))) {
      const globalKey = `${s.itemId}:${s.isHQ ? '1' : '0'}`;
      globalTotals[globalKey] = (globalTotals[globalKey] || 0) + qty;
    }
  }
  return { globalTotals, containerTotals };
}

function readAllCharacterInventoryBaselines(): Record<string, CharacterInventoryBaselineSnapshot> {
  try {
    const raw = safeGetItem(STORAGE_INVENTORY_BASELINES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function loadCharacterInventoryBaseline(
  characterKey: string
): CharacterInventoryBaselineSnapshot | null {
  if (!characterKey) return null;
  const all = readAllCharacterInventoryBaselines();
  if (all[characterKey]) {
    return all[characterKey];
  }
  for (const [k, snap] of Object.entries(all)) {
    if (areInventoryBaselineKeysCompatible(characterKey, k) && snap) {
      return snap;
    }
  }
  return null;
}

export function saveCharacterInventoryBaseline(
  baseline: CharacterInventoryBaselineSnapshot
): boolean {
  if (!baseline.characterKey) return false;
  const all = readAllCharacterInventoryBaselines();
  // Remove any legacy/less-specific compatible alias key so a single canonical entry stays fresh
  for (const existingKey of Object.keys(all)) {
    if (existingKey !== baseline.characterKey && areInventoryBaselineKeysCompatible(existingKey, baseline.characterKey)) {
      delete all[existingKey];
    }
  }
  all[baseline.characterKey] = baseline;
  return safeSetItem(STORAGE_INVENTORY_BASELINES_KEY, JSON.stringify(all));
}

export function loadInventoryOwnerKey(): string {
  return safeGetItem(STORAGE_INVENTORY_OWNER_KEY) || '';
}

export function saveInventoryOwnerKey(characterKey: string): boolean {
  if (!characterKey) return false;
  return safeSetItem(STORAGE_INVENTORY_OWNER_KEY, characterKey);
}




