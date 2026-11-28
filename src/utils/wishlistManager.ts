import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import { getExpansionAndPatchForItem } from '../services/ffxivApiService';

export interface WishlistItem {
  id: number;
  name: string;
  icon: string;
  itemLevel: number;
  category: string;
  expansion: string;
  targetQuantity: number;
  note?: string;
  source?: string;
  vendorOrLocation?: string;
  addedAt: string;
  isCompleted?: boolean;
}

const WISHLIST_STORAGE_KEY = 'ffxiv_loot_farm_wishlist_v2';
export const WISHLIST_UPDATED_EVENT = 'ffxiv-wishlist-updated';

export function getSavedWishlist(): WishlistItem[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Ensure expansion accuracy for legacy items loaded from user storage
    return parsed.map((item) => {
      const resolvedExp = getExpansionAndPatchForItem(item.name, item.itemLevel).expansion;
      return {
        ...item,
        expansion: resolvedExp || item.expansion || 'A Realm Reborn',
      };
    });
  } catch (e) {
    console.warn('Failed to load farm wishlist from localStorage:', e);
    return [];
  }
}

export function saveWishlist(items: WishlistItem[]) {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(WISHLIST_UPDATED_EVENT, { detail: items }));
    }
  } catch (e) {
    console.warn('Failed to save farm wishlist to localStorage:', e);
  }
}

export function addToWishlist(
  item: FFXIVItem | { id: number; name: string; icon?: string; itemLevel?: number; category?: string; expansion?: string },
  targetQuantity: number = 1,
  note: string = '',
  source: string = '',
  vendorOrLocation: string = ''
): WishlistItem[] {
  const current = getSavedWishlist();
  const cleanName = (item.name || '').toLowerCase().trim();
  const existingIdx = current.findIndex(
    (w) => w.id === item.id || (cleanName && (w.name || '').toLowerCase().trim() === cleanName)
  );

  if (existingIdx >= 0) {
    current[existingIdx].targetQuantity = Math.max(1, targetQuantity);
    if (note) current[existingIdx].note = note;
    if (source) current[existingIdx].source = source;
    if (vendorOrLocation) current[existingIdx].vendorOrLocation = vendorOrLocation;
    saveWishlist(current);
    return current;
  }

  const newItem: WishlistItem = {
    id: item.id,
    name: item.name,
    icon: item.icon || '',
    itemLevel: item.itemLevel || 1,
    category: (item as any).category || 'Miscellaneous',
    expansion: (item as any).utility?.expansion || (item as any).expansion || getExpansionAndPatchForItem(item.name, item.itemLevel).expansion,
    targetQuantity: Math.max(1, targetQuantity),
    note,
    source,
    vendorOrLocation,
    addedAt: new Date().toISOString(),
    isCompleted: false,
  };

  const updated = [newItem, ...current];
  saveWishlist(updated);
  return updated;
}

export function removeFromWishlist(itemId: number): WishlistItem[] {
  const current = getSavedWishlist();
  const updated = current.filter((w) => w.id !== itemId);
  saveWishlist(updated);
  return updated;
}

export function updateWishlistItem(itemId: number, updates: Partial<WishlistItem>): WishlistItem[] {
  const current = getSavedWishlist();
  const updated = current.map((w) => (w.id === itemId ? { ...w, ...updates } : w));
  saveWishlist(updated);
  return updated;
}

export function isItemInWishlist(
  itemId: number,
  itemName?: string,
  wishlist: WishlistItem[] = getSavedWishlist()
): boolean {
  const cleanName = (itemName || '').toLowerCase().trim();
  return wishlist.some(
    (w) => (itemId > 0 && w.id === itemId) || (cleanName && (w.name || '').toLowerCase().trim() === cleanName)
  );
}

export function toggleWishlistForItem(
  item: FFXIVItem | { id: number; name: string; icon?: string; itemLevel?: number; category?: string; expansion?: string },
  fallbackItemId?: number,
  options?: {
    targetQuantity?: number;
    note?: string;
    source?: string;
    vendorOrLocation?: string;
  }
): { wishlisted: boolean; wishlist: WishlistItem[] } {
  const current = getSavedWishlist();
  const resolvedId = fallbackItemId || item.id;
  const cleanName = (item.name || '').toLowerCase().trim();
  const isPresent = current.some(
    (w) => (resolvedId > 0 && w.id === resolvedId) || (cleanName && (w.name || '').toLowerCase().trim() === cleanName)
  );

  if (isPresent) {
    const updated = current.filter(
      (w) => !((resolvedId > 0 && w.id === resolvedId) || (cleanName && (w.name || '').toLowerCase().trim() === cleanName))
    );
    saveWishlist(updated);
    return { wishlisted: false, wishlist: updated };
  }

  const updated = addToWishlist(
    { ...item, id: resolvedId },
    options?.targetQuantity ?? 1,
    options?.note ?? '',
    options?.source ?? '',
    options?.vendorOrLocation ?? ''
  );
  return { wishlisted: true, wishlist: updated };
}

export interface InventoryCheckResult {
  totalOwned: number;
  breakdown: { locationName: string; count: number }[];
}

export function checkInventoryQuantity(itemId: number, itemName: string, inventory: InventorySlot[]): InventoryCheckResult {
  if (!inventory || inventory.length === 0) {
    return { totalOwned: 0, breakdown: [] };
  }

  const cleanName = (itemName || '').toLowerCase().trim();

  const matchingSlots = inventory.filter((slot) => {
    if (!slot) return false;
    if (slot.itemId && slot.itemId === itemId) return true;
    if (cleanName && slot.item?.name && slot.item.name.toLowerCase().trim() === cleanName) return true;
    return false;
  });

  let totalOwned = 0;
  const locationMap = new Map<string, number>();

  matchingSlots.forEach((slot) => {
    const qty = slot.quantity || 1;
    totalOwned += qty;

    const locLabel = formatStorageLocationLabel(slot.location, slot.retainerName, slot.containerLabel, slot.retainerId);
    const existing = locationMap.get(locLabel) || 0;
    locationMap.set(locLabel, existing + qty);
  });

  const breakdown = Array.from(locationMap.entries()).map(([locationName, count]) => ({
    locationName,
    count,
  }));

  return { totalOwned, breakdown };
}

function formatStorageLocationLabel(
  loc: string,
  retainerName?: string,
  containerLabel?: string,
  retainerId?: string
): string {
  if (loc === 'inventory_1') return 'Bag 1';
  if (loc === 'inventory_2') return 'Bag 2';
  if (loc === 'inventory_3') return 'Bag 3';
  if (loc === 'inventory_4') return 'Bag 4';
  if (loc === 'saddlebag') return 'Chocobo Saddlebag';
  if (loc === 'retainer_equipped') {
    if (containerLabel && containerLabel.trim()) return containerLabel.trim();
    if (retainerName && retainerName.trim()) return `${retainerName.trim()} (Equipped)`;
    if (retainerId && /^retainer_([1-9]|10)$/.test(retainerId)) {
      return `Retainer ${retainerId.replace('retainer_', '')} (Equipped)`;
    }
    return 'Retainer (Equipped)';
  }
  if (loc.startsWith('retainer')) {
    return retainerName || `Retainer ${loc.replace('retainer_', '')}`;
  }
  if (loc === 'armory_chest') return 'Armory Chest';
  if (loc === 'glamour_dresser') return 'Glamour Dresser';
  if (loc === 'armoire') return 'Armoire';
  if (loc === 'fc_chest') return 'Free Company Chest';
  return 'Inventory';
}
