import { InventorySlot, FFXIVItem, StorageLocation, ItemCategory } from '../types/ffxiv';
import { resolveItemSynchronous, mapItemUICategoryToAppCategory, getSmartIconFallback } from './ffxivApiService';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';

const STORAGE_INVENTORY_KEY = 'ffxiv_inventory';
const OBSOLETE_KEYS_TO_CLEAN = [
  'ffxiv_api_item_cache_v3',
  'ffxiv_api_item_cache_v2',
  'ffxiv_api_item_cache',
  'ffxiv_market_cache',
  'ffxiv_temp_backup',
];

// Compact representation to save 90%+ storage space
export interface CompactStoredSlot {
  id: string;
  itemId: number;
  quantity: number;
  location: StorageLocation;
  isHQ?: boolean;
  targetGoalQuantity?: number;
  purposeNote?: string;
  isPinned?: boolean;
  lastUpdated?: string;
  // Optional lightweight custom properties if not found in database
  customName?: string;
  customIcon?: string;
  customCategory?: ItemCategory;
  customItemLevel?: number;
  customMarketPrice?: number;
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
    // Convert to compact representations
    const compactList: CompactStoredSlot[] = inventory.map((slot) => {
      const dbMatch = FFXIV_DATABASE.find((i) => i.id === slot.itemId);
      const isCustomOrEnriched = !dbMatch;

      const compact: CompactStoredSlot = {
        id: slot.id,
        itemId: slot.itemId,
        quantity: typeof slot.quantity === 'number' && !isNaN(slot.quantity) ? Math.max(1, slot.quantity) : 1,
        location: slot.location || 'inventory_1',
        isHQ: !!slot.isHQ,
        targetGoalQuantity: slot.targetGoalQuantity,
        purposeNote: slot.purposeNote,
        isPinned: !!slot.isPinned,
        lastUpdated: slot.lastUpdated,
      };

      // Only save custom properties if item is non-standard
      if (isCustomOrEnriched && slot.item) {
        if (slot.item.name && slot.item.name !== `Item #${slot.itemId}`) {
          compact.customName = slot.item.name;
        }
        if (slot.item.icon && !slot.item.icon.includes('020001.png')) {
          compact.customIcon = slot.item.icon;
        }
        if (slot.item.category) {
          compact.customCategory = slot.item.category;
        }
        if (slot.item.itemLevel && slot.item.itemLevel !== 1 && slot.item.itemLevel !== 710) {
          compact.customItemLevel = slot.item.itemLevel;
        }
        if (slot.item.utility?.marketBoard?.marketEstimateGil) {
          compact.customMarketPrice = slot.item.utility.marketBoard.marketEstimateGil;
        }
      }

      return compact;
    });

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

    const rehydrated: InventorySlot[] = nonLegacyParsed
      .map((slot: any): InventorySlot | null => {
        if (!slot) return null;
        const itemId = Number(slot.itemId) || 10001;
        const rawSavedName = slot.customName || slot.item?.name || slot.name;
        const isPlaceholder = !rawSavedName || rawSavedName.startsWith('Item #') || rawSavedName.toLowerCase() === 'null' || rawSavedName.toLowerCase() === 'false';
        const isHQ = !!(slot.isHQ || slot.hq);

        // Resolve base item structure using database first
        const baseItem = resolveItemSynchronous(itemId, isPlaceholder ? undefined : rawSavedName, isHQ);
        const resolvedName = !isPlaceholder && rawSavedName ? rawSavedName : baseItem.name;
        const resolvedId = baseItem.id || itemId;

        // Ensure category is accurate
        let resolvedCategory = (!isPlaceholder && slot.customCategory) || slot.item?.category || baseItem.category;
        const verifiedCategory = mapItemUICategoryToAppCategory(undefined, resolvedName);
        if (
          verifiedCategory === 'Gear & Glamour' ||
          verifiedCategory === 'Raid Totem & Token' ||
          verifiedCategory === 'Currency & Scrip' ||
          verifiedCategory === 'Relic Weapon Material'
        ) {
          resolvedCategory = verifiedCategory;
        }

        let resolvedIcon = baseItem.icon || slot.customIcon || slot.item?.icon;
        if (
          !resolvedIcon ||
          resolvedIcon.includes('020000/020001.png') ||
          resolvedIcon.includes('031000/') ||
          resolvedIcon.trim() === ''
        ) {
          resolvedIcon = baseItem.icon || getSmartIconFallback(resolvedName, resolvedId);
        }

        const hydratedItem: FFXIVItem = {
          ...baseItem,
          id: resolvedId,
          name: resolvedName,
          icon: resolvedIcon,
          category: resolvedCategory,
          itemLevel: slot.customItemLevel || slot.item?.itemLevel || baseItem.itemLevel,
          utility: {
            ...baseItem.utility,
            verdict: baseItem.utility?.verdict || (resolvedCategory === 'Gear & Glamour' ? 'gc_turnin' : 'raid_exchange'),
            verdictLabel: baseItem.utility?.verdictLabel || (resolvedCategory === 'Gear & Glamour' ? 'Grand Company Supply / Glamour' : 'In-game Item'),
            verdictReason: baseItem.utility?.verdictReason || `Classified as ${resolvedCategory}.`,
            marketBoard: {
              ...baseItem.utility?.marketBoard,
              ...(slot.item?.utility?.marketBoard || {}),
              marketEstimateGil:
                slot.customMarketPrice ||
                slot.item?.utility?.marketBoard?.marketEstimateGil ||
                baseItem.utility?.marketBoard?.marketEstimateGil ||
                0,
            },
          },
        };

        return {
          id: slot.id || `slot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          itemId: resolvedId,
          item: hydratedItem,
          quantity: typeof slot.quantity === 'number' && !isNaN(slot.quantity) ? Math.max(1, slot.quantity) : 1,
          isHQ,
          location: slot.location || 'inventory_1',
          targetGoalQuantity: slot.targetGoalQuantity,
          purposeNote: slot.purposeNote,
          isPinned: !!slot.isPinned,
          lastUpdated: slot.lastUpdated || new Date().toISOString(),
        };
      })
      .filter((s): s is InventorySlot => Boolean(s && s.item && s.item.name));

    // Enforce physical slot capacity constraints and discard phantom memory slots
    const bagSlotLimits: Record<string, number> = {
      inventory_1: 35,
      inventory_2: 35,
      inventory_3: 35,
      inventory_4: 35,
      saddlebag: 70,
      armory_main: 35,
      armory_off: 35,
      armory_head: 35,
      armory_body: 35,
      armory_hands: 35,
      armory_legs: 35,
      armory_feet: 35,
      armory_ears: 35,
      armory_neck: 35,
      armory_wrists: 35,
      armory_rings: 35,
      armory_soul: 35,
      glamour_dresser: 800,
      free_company: 200,
    };

    const locationCountMap: Record<string, number> = {};
    const sanitizedList: InventorySlot[] = [];

    for (const s of rehydrated) {
      if (!s || !s.item || !s.item.name) continue;
      const nameLower = s.item.name.toLowerCase();
      if (nameLower === 'false' || nameLower === 'true' || nameLower === 'null') continue;
      if (s.itemId <= 0 || s.itemId > 2000000 || s.quantity <= 0 || s.quantity > 9999) continue;

      const locKey = s.location || 'inventory_1';
      const maxAllowed = bagSlotLimits[locKey] || 175;
      const currentCount = locationCountMap[locKey] || 0;

      if (currentCount < maxAllowed) {
        locationCountMap[locKey] = currentCount + 1;
        sanitizedList.push(s);
      }
    }

    return sanitizedList.length > 0 ? sanitizedList : null;
  } catch (e) {
    console.warn('Failed to parse saved inventory:', e);
    return null;
  }
}

const STORAGE_CHARACTER_KEY = 'ffxiv_user_character';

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
