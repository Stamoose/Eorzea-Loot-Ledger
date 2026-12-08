import { InventorySlot, StorageLocation } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import {
  CofferMatchRule,
  CompendiumDutySummary,
  CompendiumGearRole,
  CompendiumSummaryKey,
  OwnedItemLocation,
  OwnedItemLookup,
} from '../types/compendium';
import { EX_TRIAL_TOTEMS } from '../data/completionistMatrixData';
import { formatSlotLocationLabel, STORAGE_LOCATION_NAMES } from './locationHelper';
import { isRetiredOrUnobtainableItem } from './itemClassificationHelper';

export const UNLOCKED_COLLECTIBLES_STORAGE_KEY = 'ffxiv_unlocked_collectibles_v1';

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

function getLocationPriority(location: StorageLocation): number {
  if (location === 'retainer_equipped') return CONTAINER_PRIORITY.retainer_equipped;
  if (location.startsWith('retainer_')) return 10;
  return CONTAINER_PRIORITY[location] ?? 15;
}

export function formatCompendiumLocationLabel(slot: InventorySlot): string {
  const formatted = formatSlotLocationLabel(slot);
  if (formatted.startsWith('Retainer: ')) {
    return formatted.slice('Retainer: '.length);
  }
  return formatted || STORAGE_LOCATION_NAMES[slot.location] || slot.location;
}

export function getCollectibleUnlockKey(name: string, itemId?: number): string {
  const normalized = name
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (normalized) return normalized;
  return itemId && itemId > 0 ? `item:${itemId > 1000000 ? itemId % 1000000 : itemId}` : '';
}

export function buildSyncedCollectibleUnlockSet(
  syncedUnlocks?: SyncedCharacterUnlocks | null
): Set<string> {
  const unlocked = new Set<string>();
  if (!syncedUnlocks) return unlocked;

  if (Array.isArray(syncedUnlocks.unlockedItemIds)) {
    for (const rawId of syncedUnlocks.unlockedItemIds) {
      const id = Number(rawId);
      if (Number.isFinite(id) && id > 0) {
        unlocked.add(`item:${id > 1000000 ? id % 1000000 : id}`);
      }
    }
  }

  if (Array.isArray(syncedUnlocks.unlockedItemNames)) {
    for (const rawName of syncedUnlocks.unlockedItemNames) {
      const key = getCollectibleUnlockKey(String(rawName || ''));
      if (!key) continue;
      unlocked.add(key);
      if (key.endsWith(' orchestrion roll')) {
        const songTitle = key.slice(0, -' orchestrion roll'.length).trim();
        if (songTitle) {
          unlocked.add(`faded copy of ${songTitle}`);
        }
      } else if (key.startsWith('faded copy of ')) {
        const songTitle = key.slice('faded copy of '.length).trim();
        if (songTitle) {
          unlocked.add(`${songTitle} orchestrion roll`);
        }
      }
    }
  }

  if (Array.isArray(syncedUnlocks.unlockedMountIds) && syncedUnlocks.unlockedMountIds.length > 0) {
    const mountIdSet = new Set<number>(
      syncedUnlocks.unlockedMountIds
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0)
    );
    for (const trial of EX_TRIAL_TOTEMS) {
      if (trial.mountId && mountIdSet.has(trial.mountId)) {
        if (trial.whistleItemId && trial.whistleItemId > 0) {
          unlocked.add(`item:${trial.whistleItemId}`);
        }
        const names = [trial.mountName, trial.whistleItemName, ...(trial.mountAliases || [])];
        for (const n of names) {
          if (n) {
            const k = getCollectibleUnlockKey(n);
            if (k) unlocked.add(k);
          }
        }
      }
    }
  }

  if (Array.isArray(syncedUnlocks.unlockedCardIds)) {
    for (const rawCardId of syncedUnlocks.unlockedCardIds) {
      const cardId = Number(rawCardId);
      if (Number.isFinite(cardId) && cardId > 0) {
        unlocked.add(`card:${cardId}`);
      }
    }
  }

  return unlocked;
}

export function isCollectibleUnlockedInSet(
  unlockedSet: Set<string>,
  name: string,
  itemId?: number
): boolean {
  if (itemId && itemId > 0) {
    const cleanId = itemId > 1000000 ? itemId % 1000000 : itemId;
    if (unlockedSet.has(`item:${cleanId}`)) return true;
  }

  const key = getCollectibleUnlockKey(name, itemId);
  if (!key) return false;
  if (unlockedSet.has(key)) return true;

  if (key.startsWith('faded copy of ')) {
    const songTitle = key.slice('faded copy of '.length).trim();
    if (songTitle && unlockedSet.has(`${songTitle} orchestrion roll`)) return true;
  } else if (key.endsWith(' orchestrion roll')) {
    const songTitle = key.slice(0, -' orchestrion roll'.length).trim();
    if (songTitle && unlockedSet.has(`faded copy of ${songTitle}`)) return true;
  }

  return false;
}

export function buildOwnedItemLookup(inventory: InventorySlot[]): OwnedItemLookup {
  const byId = new Map<number, OwnedItemLocation>();
  const byName = new Map<string, OwnedItemLocation>();

  for (const slot of inventory) {
    if (!slot || slot.quantity <= 0) continue;
    const itemName = slot.item?.name?.trim() || '';
    const nameKey = itemName.toLowerCase();
    const locationLabel = formatCompendiumLocationLabel(slot);
    const priority = getLocationPriority(slot.location);

    if (slot.itemId > 0) {
      const existing = byId.get(slot.itemId);
      if (!existing) {
        byId.set(slot.itemId, {
          itemId: slot.itemId,
          itemName,
          location: slot.location,
          locationLabel,
          quantity: slot.quantity,
          slot,
        });
      } else {
        existing.quantity += slot.quantity;
        if (priority < getLocationPriority(existing.location)) {
          existing.location = slot.location;
          existing.locationLabel = locationLabel;
          existing.slot = slot;
        }
      }
    }

    if (nameKey) {
      const existingByName = byName.get(nameKey);
      if (!existingByName) {
        byName.set(nameKey, {
          itemId: slot.itemId,
          itemName,
          location: slot.location,
          locationLabel,
          quantity: slot.quantity,
          slot,
        });
      } else {
        existingByName.quantity += slot.quantity;
        if (priority < getLocationPriority(existingByName.location)) {
          existingByName.location = slot.location;
          existingByName.locationLabel = locationLabel;
          existingByName.slot = slot;
        }
      }
    }
  }

  return {
    byId,
    byName,
    allItems: Array.from(byName.values()),
  };
}

const TOKEN_EXCLUSION_KEYWORDS = [
  'totem',
  'manifesto',
  'mythos',
  'holo',
  'book of',
  'coffer',
  'card',
  'orchestrion',
  'barding',
  'minion',
  'horn',
  'whistle',
  'flute',
  'trumpet',
  'key',
  'crystal',
  'coin',
  'token',
];

const ACCESSORY_KEYWORDS = ['earring', 'choker', 'necklace', 'bracelet', 'wrist', 'ring'];
const ARMOR_KEYWORDS = [
  'helm',
  'hat',
  'cap',
  'hood',
  'circlet',
  'coronet',
  'mask',
  'visor',
  'beret',
  'coat',
  'armor',
  'armour',
  'cuirass',
  'mail',
  'jacket',
  'tunic',
  'chiton',
  'robe',
  'gown',
  'gambison',
  'tabard',
  'cyclas',
  'vest',
  'gloves',
  'gauntlets',
  'vambraces',
  'armguards',
  'trousers',
  'hose',
  'brais',
  'chausses',
  'breeches',
  'boots',
  'greaves',
  'sollerets',
  'shoes',
  'sandals',
];

const JOB_ABBR_TO_ROLE: Array<{ pattern: RegExp; role: CompendiumGearRole }> = [
  { pattern: /\b(PLD|GLA|WAR|MRD|DRK|GNB)\b/i, role: 'Fending' },
  { pattern: /\b(DRG|LNC|RPR)\b/i, role: 'Maiming' },
  { pattern: /\b(MNK|PGL|SAM)\b/i, role: 'Striking' },
  { pattern: /\b(NIN|ROG|VPR)\b/i, role: 'Scouting' },
  { pattern: /\b(BRD|ARC|MCH|DNC)\b/i, role: 'Aiming' },
  { pattern: /\b(BLM|THM|SMN|ACN|RDM|PCT|BLU)\b/i, role: 'Casting' },
  { pattern: /\b(WHM|CNJ|SCH|AST|SGE)\b/i, role: 'Healing' },
];

const WEAPON_NOUNS_BY_ROLE: Record<CompendiumGearRole, string[]> = {
  Fending: [
    'sword',
    'blade',
    'shield',
    'scutum',
    'kite shield',
    'axe',
    'battleaxe',
    'labrys',
    'bardiche',
    'greatsword',
    'claymore',
    'guillotine',
    'gunblade',
    'bayonet',
    'manatrigger',
  ],
  Maiming: ['spear', 'lance', 'halberd', 'partisan', 'trident', 'scythe', 'zaghnal', 'war scythe'],
  Striking: [
    'fists',
    'claws',
    'knuckles',
    'baghnakhs',
    'tonfa',
    'patas',
    'katana',
    'tachi',
    'odachi',
    'samurai blade',
  ],
  Scouting: ['daggers', 'knives', 'kunai', 'cleavers', 'dzi', 'twinfangs'],
  Aiming: [
    'bow',
    'longbow',
    'harp bow',
    'pistol',
    'musketoon',
    'arquebus',
    'revolver',
    'chakrams',
    'glaives',
    'tathlums',
  ],
  Casting: ['rod', 'staff', 'grimoire', 'index', 'rapier', 'foil', 'brush', 'round brush'],
  Healing: [
    'cane',
    'wand',
    'crook',
    'codex',
    'star globe',
    'planisphere',
    'astrometer',
    'pendulums',
    'nouliths',
    'milpreves',
  ],
};

function matchesCofferRole(
  entry: OwnedItemLocation,
  roleFilter: CompendiumGearRole,
  slotKind: CofferMatchRule['slotKind'] = 'any'
): boolean {
  const nameLower = entry.itemName.toLowerCase();
  const roleLower = roleFilter.toLowerCase();

  // Check explicit role suffix on armor / accessories first
  if (nameLower.includes(`of ${roleLower}`)) {
    return true;
  }
  if (
    (roleFilter === 'Maiming' || roleFilter === 'Striking') &&
    nameLower.includes('of slaying')
  ) {
    return true;
  }

  // Enforce slot kind filter when specified
  const isAccessory = ACCESSORY_KEYWORDS.some((kw) => nameLower.includes(kw));
  const isArmor = ARMOR_KEYWORDS.some((kw) => nameLower.includes(kw));

  if (slotKind === 'accessory' && !isAccessory) return false;
  if (slotKind === 'armor' && !isArmor) return false;
  if (slotKind === 'weapon' && (isAccessory || isArmor)) return false;

  // Check item ClassJobCategory metadata when available
  const jobCat = entry.slot.item?.classJobCategory || '';
  if (jobCat) {
    const matchedRoles: CompendiumGearRole[] = [];
    for (const { pattern, role } of JOB_ABBR_TO_ROLE) {
      if (pattern.test(jobCat)) {
        matchedRoles.push(role);
      }
    }
    if (matchedRoles.length === 1 && matchedRoles[0] === roleFilter) {
      return true;
    }
    if (matchedRoles.length > 0 && !matchedRoles.includes(roleFilter)) {
      return false;
    }
  }

  // Fallback for weapons: check weapon noun list
  if (slotKind === 'weapon' || (!isAccessory && !isArmor)) {
    const nouns = WEAPON_NOUNS_BY_ROLE[roleFilter];
    return nouns.some((noun) => nameLower.endsWith(` ${noun}`) || nameLower.includes(` ${noun}`));
  }

  return false;
}

export function findOwnedLocation(
  lookup: OwnedItemLookup,
  itemId?: number,
  itemName?: string,
  cofferMatch?: CofferMatchRule
): OwnedItemLocation | null {
  if (itemId && itemId > 0) {
    const byIdMatch = lookup.byId.get(itemId);
    if (byIdMatch) return byIdMatch;
  }
  if (itemName) {
    const normalized = itemName.trim().toLowerCase();
    const byNameMatch = lookup.byName.get(normalized);
    if (byNameMatch) return byNameMatch;
  }

  if (!cofferMatch) return null;

  // 1. Exact granted itemIds
  if (cofferMatch.itemIds && cofferMatch.itemIds.length > 0) {
    for (const grantedId of cofferMatch.itemIds) {
      const match = lookup.byId.get(grantedId);
      if (match) {
        return { ...match, matchedViaCoffer: match.itemName };
      }
    }
  }

  // 2. Exact granted itemNames
  if (cofferMatch.itemNames && cofferMatch.itemNames.length > 0) {
    for (const grantedName of cofferMatch.itemNames) {
      const match = lookup.byName.get(grantedName.trim().toLowerCase());
      if (match) {
        return { ...match, matchedViaCoffer: match.itemName };
      }
    }
  }

  // 3. Prefix / Substring + Role matching across synced inventory, armory chest, glamour dresser, retainers
  const hasPrefixRules = Boolean(cofferMatch.prefixes && cofferMatch.prefixes.length > 0);
  const hasContainsRules = Boolean(cofferMatch.contains && cofferMatch.contains.length > 0);
  if (hasPrefixRules || hasContainsRules) {
    for (const entry of lookup.allItems) {
      const lowerName = entry.itemName.toLowerCase();
      const matchesPrefix = hasPrefixRules
        ? cofferMatch.prefixes!.some((p) => lowerName.startsWith(p.toLowerCase()))
        : false;
      const matchesContains = hasContainsRules
        ? cofferMatch.contains!.some((c) => lowerName.includes(c.toLowerCase()))
        : false;
      if (!matchesPrefix && !matchesContains) continue;

      if (TOKEN_EXCLUSION_KEYWORDS.some((kw) => lowerName.includes(kw))) {
        continue;
      }

      if (!cofferMatch.roleFilter) {
        return { ...entry, matchedViaCoffer: entry.itemName };
      }

      if (matchesCofferRole(entry, cofferMatch.roleFilter, cofferMatch.slotKind)) {
        return { ...entry, matchedViaCoffer: entry.itemName };
      }
    }
  }

  return null;
}

export function loadUnlockedCollectibles(): Set<string> {
  try {
    const raw = localStorage.getItem(UNLOCKED_COLLECTIBLES_STORAGE_KEY);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set<string>();
    const next = new Set<string>();
    for (const entry of parsed) {
      if (typeof entry === 'string' && entry.trim()) {
        next.add(entry.trim().toLowerCase());
      } else if (typeof entry === 'number' && entry > 0) {
        next.add(`item:${entry}`);
      }
    }
    return next;
  } catch {
    return new Set<string>();
  }
}

export function saveUnlockedCollectibles(unlocked: Set<string>): void {
  try {
    localStorage.setItem(
      UNLOCKED_COLLECTIBLES_STORAGE_KEY,
      JSON.stringify(Array.from(unlocked))
    );
  } catch {
    // ignore storage errors
  }
}

export function toggleUnlockedCollectible(
  unlockKey: string,
  currentSet: Set<string>
): Set<string> {
  const normalized = unlockKey.trim().toLowerCase();
  const next = new Set(currentSet);
  if (next.has(normalized)) {
    next.delete(normalized);
  } else {
    next.add(normalized);
  }
  saveUnlockedCollectibles(next);
  return next;
}

export function isSummaryKeyCollected(
  entry: CompendiumSummaryKey,
  ownedLookup: OwnedItemLookup,
  unlockedSet: Set<string>
): boolean {
  const owned = findOwnedLocation(
    ownedLookup,
    entry.itemId,
    entry.name,
    entry.cofferMatch
  );
  if (owned) return true;
  if (entry.isConsumable || entry.kind === 'rare') {
    if (isCollectibleUnlockedInSet(unlockedSet, entry.name, entry.itemId)) return true;
  }
  return false;
}

export function isCompendiumEntryUnobtainable(entry: {
  name: string;
  unobtainable?: boolean;
  retiredPatch?: string;
}): boolean {
  return Boolean(
    entry.unobtainable ||
      isRetiredOrUnobtainableItem(entry.name, {
        unobtainable: entry.unobtainable,
        retiredPatch: entry.retiredPatch,
      })
  );
}

export function computeDutyProgress(
  duty: CompendiumDutySummary,
  ownedLookup: OwnedItemLookup,
  unlockedSet: Set<string>
): {
  collected: number;
  total: number;
  percent: number;
  isCompleted: boolean;
  ownedLegacyCount?: number;
} {
  if (duty.summaryKeys.length === 0) {
    return { collected: 0, total: 0, percent: 0, isCompleted: false, ownedLegacyCount: 0 };
  }

  const obtainableKeys: CompendiumSummaryKey[] = [];
  const legacyKeys: CompendiumSummaryKey[] = [];
  for (const key of duty.summaryKeys) {
    if (isCompendiumEntryUnobtainable(key)) {
      legacyKeys.push(key);
    } else {
      obtainableKeys.push(key);
    }
  }

  let ownedLegacyCount = 0;
  for (const key of legacyKeys) {
    if (isSummaryKeyCollected(key, ownedLookup, unlockedSet)) {
      ownedLegacyCount += 1;
    }
  }

  const total = obtainableKeys.length;
  if (total === 0) {
    return {
      collected: 0,
      total: 0,
      percent: 100,
      isCompleted: true,
      ownedLegacyCount,
    };
  }

  let collected = 0;
  for (const key of obtainableKeys) {
    if (isSummaryKeyCollected(key, ownedLookup, unlockedSet)) {
      collected += 1;
    }
  }
  const percent = Math.round((collected / total) * 100);
  return {
    collected,
    total,
    percent,
    isCompleted: collected >= total,
    ownedLegacyCount,
  };
}
