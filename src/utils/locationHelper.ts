import { StorageLocation, InventorySlot } from '../types/ffxiv';

export interface LocationQuantity {
  location: StorageLocation;
  label: string;
  quantity: number;
  isRetainer?: boolean;
  retainerId?: string;
  retainerName?: string;
  containerLabel?: string;
  slotIndex?: number;
}

export const STORAGE_LOCATION_NAMES: Record<StorageLocation, string> = {
  inventory_1: 'Bag 1',
  inventory_2: 'Bag 2',
  inventory_3: 'Bag 3',
  inventory_4: 'Bag 4',
  saddlebag: 'Chocobo Saddlebag',
  retainer_1: 'Retainer 1',
  retainer_2: 'Retainer 2',
  retainer_3: 'Retainer 3',
  retainer_4: 'Retainer 4',
  retainer_5: 'Retainer 5',
  retainer_6: 'Retainer 6',
  retainer_7: 'Retainer 7',
  retainer_8: 'Retainer 8',
  retainer_9: 'Retainer 9',
  retainer_10: 'Retainer 10',
  retainer_equipped: 'Retainer (Equipped)',
  armory_chest: 'Armory Chest',
  equipped: 'Equipped Gear',
  glamour_dresser: 'Glamour Dresser',
  armoire: 'Armoire',
  fc_chest: 'Free Company Chest',
};

export function cleanRetainerDisplayName(rawName?: string): string | undefined {
  const trimmed = rawName?.trim();
  if (
    trimmed &&
    !trimmed.includes('Span<') &&
    !trimmed.includes('System.') &&
    trimmed.toLowerCase() !== 'null'
  ) {
    return trimmed;
  }
  return undefined;
}

export function formatSlotLocationLabel(slot: Pick<InventorySlot, 'location' | 'retainerId' | 'retainerName' | 'containerLabel'>): string {
  const cleanRName = cleanRetainerDisplayName(slot.retainerName);
  if (slot.location === 'retainer_equipped') {
    if (slot.containerLabel && slot.containerLabel.trim()) {
      return slot.containerLabel.trim();
    }
    if (cleanRName) return `${cleanRName} (Equipped)`;
    if (slot.retainerId && /^retainer_([1-9]|10)$/.test(slot.retainerId)) {
      return `Retainer ${slot.retainerId.replace('retainer_', '')} (Equipped)`;
    }
    return STORAGE_LOCATION_NAMES.retainer_equipped;
  }
  if (cleanRName) {
    return `Retainer: ${cleanRName}`;
  }
  return STORAGE_LOCATION_NAMES[slot.location] || slot.location;
}

/**
 * Returns a detailed location breakdown of where an item is stored across all inventory slots
 */
export function getItemLocations(
  inventory: InventorySlot[],
  itemId: number,
  itemName?: string
): LocationQuantity[] {
  const normalizedName = itemName?.trim().toLowerCase();
  const matchingSlots = inventory.filter(
    (s) =>
      s.itemId === itemId ||
      (normalizedName && s.item?.name?.trim().toLowerCase() === normalizedName)
  );
  const locationMap = new Map<string, LocationQuantity>();

  for (const slot of matchingSlots) {
    const cleanRName = cleanRetainerDisplayName(slot.retainerName);
    const isRetainerEquipped = slot.location === 'retainer_equipped';
    const locKey = isRetainerEquipped
      ? `retainer_equipped_${cleanRName || slot.retainerId || 'unknown'}`
      : cleanRName
        ? `retainer_${cleanRName}`
        : slot.location;
    const baseLabel = formatSlotLocationLabel(slot);

    if (locationMap.has(locKey)) {
      const existing = locationMap.get(locKey)!;
      existing.quantity += slot.quantity;
    } else {
      locationMap.set(locKey, {
        location: slot.location,
        label: baseLabel,
        quantity: slot.quantity,
        isRetainer: !!cleanRName || slot.location.startsWith('retainer_'),
        retainerId: slot.retainerId,
        retainerName: cleanRName,
        containerLabel: slot.containerLabel,
        slotIndex: slot.slotIndex,
      });
    }
  }

  return Array.from(locationMap.values());
}

/**
 * Helper to get a color styling for a storage location chip
 */
export function getLocationBadgeStyle(location: StorageLocation, isRetainer: boolean, isDarkMode: boolean): string {
  if (location === 'retainer_equipped') {
    return isDarkMode
      ? 'bg-violet-950/80 text-violet-300 border-violet-500/40 shadow-[0_0_8px_rgba(139,92,246,0.2)]'
      : 'bg-violet-50 text-violet-800 border-violet-200';
  }
  if (isRetainer) {
    return isDarkMode
      ? 'bg-indigo-950/80 text-indigo-300 border-indigo-500/40 shadow-[0_0_8px_rgba(99,102,241,0.2)]'
      : 'bg-indigo-50 text-indigo-800 border-indigo-200';
  }
  if (location === 'saddlebag') {
    return isDarkMode
      ? 'bg-amber-950/80 text-amber-300 border-amber-500/40 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
      : 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (location === 'equipped') {
    return isDarkMode
      ? 'bg-rose-950/80 text-rose-300 border-rose-500/40 shadow-[0_0_8px_rgba(244,63,94,0.2)]'
      : 'bg-rose-50 text-rose-800 border-rose-200';
  }
  if (location === 'glamour_dresser') {
    return isDarkMode
      ? 'bg-rose-950/80 text-rose-300 border-rose-500/40 shadow-[0_0_8px_rgba(244,63,94,0.2)]'
      : 'bg-rose-50 text-rose-800 border-rose-200';
  }
  if (location === 'armoire') {
    return isDarkMode
      ? 'bg-pink-950/80 text-pink-300 border-pink-500/40 shadow-[0_0_8px_rgba(236,72,153,0.2)]'
      : 'bg-pink-50 text-pink-800 border-pink-200';
  }
  if (location === 'armory_chest') {
    return isDarkMode
      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
      : 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  // Standard inventory bags (1-4)
  return isDarkMode
    ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(34,211,238,0.2)]'
    : 'bg-sky-50 text-sky-800 border-sky-200';
}
