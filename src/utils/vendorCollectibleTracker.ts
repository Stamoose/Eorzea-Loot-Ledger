import { GearItem, InventorySlot, StorageLocation } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { CollectibleCategory, CurrencyExchangeItem } from '../data/currencyCheatSheetData';
import { formatSlotLocationLabel } from './locationHelper';

export interface CollectibleOwnershipResult {
  isOwned: boolean;
  source: 'inventory' | 'unlocked' | 'none';
  ownedCount: number;
  locationLabel?: string;
  matchedIconUrl?: string;
  matchedItemId?: number;
  matchedItemName?: string;
  remainingCostQuantity?: number;
}

export interface SyncedUnlockLookup {
  byId: Set<number>;
  byName: Set<string>;
}

const ARMOR_SLOT_SUFFIXES = [
  ' of fending',
  ' of maiming',
  ' of striking',
  ' of scouting',
  ' of aiming',
  ' of casting',
  ' of healing',
  ' of slaying',
];

const UNLOCKABLE_CATEGORIES = new Set<CollectibleCategory>([
  'Mount',
  'Minion',
  'Orchestrion Roll',
  'Hairstyle / Emote',
  'Framing Kit',
  'Chocobo Barding',
  'Recipe Book',
]);

const CONTAINER_PRIORITY: Record<string, number> = {
  armoire: 1,
  glamour_dresser: 2,
  equipped: 3,
  armory_chest: 4,
  inventory_1: 5,
  inventory_2: 6,
  inventory_3: 7,
  inventory_4: 8,
  saddlebag: 9,
  retainer_equipped: 11,
  fc_chest: 12,
};

function getLocationPriority(location: StorageLocation | 'equipped'): number {
  if (location === 'retainer_equipped') return CONTAINER_PRIORITY.retainer_equipped;
  if (location.startsWith('retainer_')) return 10;
  return CONTAINER_PRIORITY[location] ?? 15;
}

export function normalizeCollectibleMatchName(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function buildSyncedUnlockLookup(
  unlocks?: SyncedCharacterUnlocks | null
): SyncedUnlockLookup {
  const byId = new Set<number>();
  const byName = new Set<string>();
  if (!unlocks) return { byId, byName };

  if (Array.isArray(unlocks.unlockedItemIds)) {
    for (const rawId of unlocks.unlockedItemIds) {
      const id = Number(rawId);
      if (Number.isFinite(id) && id > 0) {
        byId.add(id > 1000000 ? id % 1000000 : id);
      }
    }
  }

  if (Array.isArray(unlocks.unlockedItemNames)) {
    for (const rawName of unlocks.unlockedItemNames) {
      const norm = normalizeCollectibleMatchName(rawName);
      if (norm) byName.add(norm);
    }
  }

  return { byId, byName };
}

function isUnlockableExchangeItem(item: CurrencyExchangeItem): boolean {
  if (UNLOCKABLE_CATEGORIES.has(item.category)) return true;
  const tagText = `${item.slotLabel || ''} ${item.roleOrTag || ''} ${item.name || ''}`.toLowerCase();
  return /eyewear|facewear|glasses|spectacles|framer|hairstyle|emote|card|barding|orchestrion|whistle|horn|minion|fashion accessory/.test(
    tagText
  );
}

function extractCleanSlotItemId(slot: InventorySlot): number {
  const rawId = Number(slot.itemId || slot.item?.id || 0);
  if (!Number.isFinite(rawId) || rawId <= 0) return 0;
  return rawId > 1000000 ? rawId % 1000000 : rawId;
}

function extractCleanEquippedItemId(gear: GearItem): number {
  const rawId = Number(gear.itemId || 0);
  if (Number.isFinite(rawId) && rawId > 0) {
    return rawId > 1000000 ? rawId % 1000000 : rawId;
  }
  const suffixMatch = String(gear.id || '').match(/(\d+)$/);
  if (suffixMatch) {
    const parsed = Number(suffixMatch[1]);
    if (Number.isFinite(parsed) && parsed > 1000) {
      return parsed > 1000000 ? parsed % 1000000 : parsed;
    }
  }
  return 0;
}

export interface CandidatePhysicalEntry {
  itemId: number;
  name: string;
  nameNormalized: string;
  quantity: number;
  location: StorageLocation | 'equipped';
  locationLabel: string;
  iconUrl?: string;
}

export interface PhysicalInventoryOwnershipIndex {
  ownedIds: Set<number>;
  ownedNames: Set<string>;
  entriesById: Map<number, CandidatePhysicalEntry[]>;
  entriesByName: Map<string, CandidatePhysicalEntry[]>;
  allEntries: CandidatePhysicalEntry[];
}

export function buildPhysicalInventoryOwnershipIndex(
  inventory: InventorySlot[],
  equippedItems?: GearItem[]
): PhysicalInventoryOwnershipIndex {
  const ownedIds = new Set<number>();
  const ownedNames = new Set<string>();
  const entriesById = new Map<number, CandidatePhysicalEntry[]>();
  const entriesByName = new Map<string, CandidatePhysicalEntry[]>();
  const allEntries: CandidatePhysicalEntry[] = [];

  const registerEntry = (entry: CandidatePhysicalEntry) => {
    allEntries.push(entry);
    if (entry.itemId > 0) {
      ownedIds.add(entry.itemId);
      const idBucket = entriesById.get(entry.itemId);
      if (idBucket) {
        idBucket.push(entry);
      } else {
        entriesById.set(entry.itemId, [entry]);
      }
    }
    if (entry.nameNormalized) {
      ownedNames.add(entry.nameNormalized);
      const nameBucket = entriesByName.get(entry.nameNormalized);
      if (nameBucket) {
        nameBucket.push(entry);
      } else {
        entriesByName.set(entry.nameNormalized, [entry]);
      }
    }
  };

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const qty = Number(slot.quantity) || 1;
    if (qty <= 0) continue;

    const cleanSlotId = extractCleanSlotItemId(slot);
    const slotName = slot.item.name.trim();
    const formattedLabel = formatSlotLocationLabel(slot);

    registerEntry({
      itemId: cleanSlotId,
      name: slotName,
      nameNormalized: normalizeCollectibleMatchName(slotName),
      quantity: qty,
      location: slot.location,
      locationLabel: formattedLabel.startsWith('Retainer: ')
        ? formattedLabel.slice('Retainer: '.length)
        : formattedLabel,
      iconUrl: slot.item?.icon?.trim() || undefined,
    });
  }

  if (Array.isArray(equippedItems) && equippedItems.length > 0) {
    for (const gear of equippedItems) {
      if (!gear || !gear.name) continue;
      const cleanGearId = extractCleanEquippedItemId(gear);
      const gearName = gear.name.trim();
      registerEntry({
        itemId: cleanGearId,
        name: gearName,
        nameNormalized: normalizeCollectibleMatchName(gearName),
        quantity: 1,
        location: 'equipped',
        locationLabel: 'Equipped',
        iconUrl: gear.icon?.trim() || undefined,
      });
    }
  }

  return {
    ownedIds,
    ownedNames,
    entriesById,
    entriesByName,
    allEntries,
  };
}

export function detectCollectibleOwnership(
  item: CurrencyExchangeItem,
  inventory: InventorySlot[],
  syncedUnlocksLookup?: SyncedUnlockLookup,
  equippedItems?: GearItem[],
  precomputedIndex?: PhysicalInventoryOwnershipIndex
): CollectibleOwnershipResult {
  const cleanTargetName = normalizeCollectibleMatchName(item.name);
  const repNameLower = normalizeCollectibleMatchName(item.representativeItemName);
  const normalizedDetectNames = (item.detectNames || [])
    .map((dn) => normalizeCollectibleMatchName(dn))
    .filter(Boolean);
  const hasExplicitDetectNames = normalizedDetectNames.length > 0;
  const hasNonSelfDetectNames = normalizedDetectNames.some(
    (dn) => dn !== cleanTargetName && (!repNameLower || dn !== repNameLower)
  );
  const detectIds = (item.detectItemIds || []).filter((id) => Number.isFinite(id) && id > 0);
  const detectIdSet = new Set<number>(detectIds);
  const isGroupedEntry = Boolean(
    (item.detectPrefixes && item.detectPrefixes.length > 0) ||
      (item.detectNames && item.detectNames.length > 1 && !item.slotLabel && item.category !== 'Weapon')
  );
  const explicitRealId =
    item.representativeItemId && item.representativeItemId > 0 && item.representativeItemId < 500000
      ? item.representativeItemId
      : undefined;

  const index = precomputedIndex || buildPhysicalInventoryOwnershipIndex(inventory, equippedItems);
  const hasPrefixMatchers = Boolean(item.detectPrefixes && item.detectPrefixes.length > 0);

  const matchedEntries = new Set<CandidatePhysicalEntry>();

  const addBucketMatches = (bucket?: CandidatePhysicalEntry[]) => {
    if (!bucket) return;
    for (const entry of bucket) {
      matchedEntries.add(entry);
    }
  };

  if (cleanTargetName) {
    addBucketMatches(index.entriesByName.get(cleanTargetName));
  }
  if (repNameLower && repNameLower !== cleanTargetName) {
    addBucketMatches(index.entriesByName.get(repNameLower));
  }
  if (hasExplicitDetectNames) {
    for (const dn of normalizedDetectNames) {
      addBucketMatches(index.entriesByName.get(dn));
    }
  }
  for (const dId of detectIds) {
    addBucketMatches(index.entriesById.get(dId));
  }
  if (!isGroupedEntry && !hasNonSelfDetectNames) {
    if (explicitRealId) {
      addBucketMatches(index.entriesById.get(explicitRealId));
    } else if (item.id > 0 && item.id < 500000) {
      addBucketMatches(index.entriesById.get(item.id));
    }
  }

  if (hasPrefixMatchers && item.detectPrefixes) {
    const normalizedPrefixes = item.detectPrefixes.map((p) => normalizeCollectibleMatchName(p));
    const normalizedSuffixes = [
      ...(item.detectSuffix ? [item.detectSuffix] : []),
      ...(item.detectSuffixes || []),
    ].map((s) => normalizeCollectibleMatchName(s));
    const normalizedKeywords = (item.detectKeywords || []).map((kw) =>
      normalizeCollectibleMatchName(kw)
    );

    for (const entry of index.allEntries) {
      if (matchedEntries.has(entry)) continue;
      const slotNameLower = entry.nameNormalized;
      const hasPrefix = normalizedPrefixes.some((p) => slotNameLower.startsWith(p));
      if (!hasPrefix) continue;

      const hasExcludedArmorSuffix = item.excludeArmorSuffixes
        ? ARMOR_SLOT_SUFFIXES.some((suffix) => slotNameLower.endsWith(suffix))
        : false;
      if (hasExcludedArmorSuffix) continue;

      const suffixOk =
        normalizedSuffixes.length > 0
          ? normalizedSuffixes.some((s) => slotNameLower.endsWith(s))
          : true;
      const keywordOk =
        normalizedKeywords.length > 0
          ? normalizedKeywords.some((kw) => slotNameLower.includes(kw))
          : true;

      if (suffixOk && keywordOk) {
        matchedEntries.add(entry);
      }
    }
  }

  let totalInBags = 0;
  let bestLocationPriority = Infinity;
  let bestLocationLabel: string | undefined;
  let bestMatchedIconUrl: string | undefined;
  let bestMatchedItemId: number | undefined;
  let bestMatchedItemName: string | undefined;

  for (const entry of matchedEntries) {
    totalInBags += entry.quantity;
    const priority = getLocationPriority(entry.location);
    if (
      priority < bestLocationPriority ||
      (priority === bestLocationPriority && !bestMatchedIconUrl && entry.iconUrl)
    ) {
      bestLocationPriority = priority;
      bestLocationLabel = entry.locationLabel;
      bestMatchedItemName = entry.name;
      if (entry.itemId > 0) {
        bestMatchedItemId = entry.itemId;
      }
      if (entry.iconUrl) {
        bestMatchedIconUrl = entry.iconUrl;
      }
    } else if (!bestMatchedIconUrl && entry.iconUrl) {
      bestMatchedIconUrl = entry.iconUrl;
    }
  }

  if (totalInBags > 0) {
    return {
      isOwned: true,
      source: 'inventory',
      ownedCount: totalInBags,
      locationLabel: bestLocationLabel,
      matchedIconUrl: bestMatchedIconUrl,
      matchedItemId: bestMatchedItemId,
      matchedItemName: bestMatchedItemName,
      remainingCostQuantity: 0,
    };
  }

  // Fallback for consumed unlockables tracked via synced Dalamud IUnlockState
  if (
    syncedUnlocksLookup &&
    (syncedUnlocksLookup.byId.size > 0 || syncedUnlocksLookup.byName.size > 0) &&
    isUnlockableExchangeItem(item)
  ) {
    let unlockedMatchedId: number | undefined;
    for (const dId of detectIdSet) {
      if (syncedUnlocksLookup.byId.has(dId)) {
        unlockedMatchedId = dId;
        break;
      }
    }

    if (!unlockedMatchedId && explicitRealId && syncedUnlocksLookup.byId.has(explicitRealId)) {
      unlockedMatchedId = explicitRealId;
    }

    if (
      !unlockedMatchedId &&
      !isGroupedEntry &&
      !hasNonSelfDetectNames &&
      item.id > 0 &&
      item.id < 500000 &&
      syncedUnlocksLookup.byId.has(item.id)
    ) {
      unlockedMatchedId = item.id;
    }

    const nameMatchesUnlock =
      syncedUnlocksLookup.byName.has(cleanTargetName) ||
      (Boolean(repNameLower) && syncedUnlocksLookup.byName.has(repNameLower)) ||
      normalizedDetectNames.some((dn) => syncedUnlocksLookup.byName.has(dn));

    if (unlockedMatchedId || nameMatchesUnlock) {
      return {
        isOwned: true,
        source: 'unlocked',
        ownedCount: 1,
        locationLabel: 'Unlocked',
        matchedItemId:
          unlockedMatchedId ||
          explicitRealId ||
          (item.id > 0 && item.id < 500000 ? item.id : undefined),
        matchedItemName: item.representativeItemName || item.name,
        remainingCostQuantity: 0,
      };
    }
  }

  return {
    isOwned: false,
    source: 'none',
    ownedCount: 0,
    remainingCostQuantity: item.costQuantity,
  };
}
