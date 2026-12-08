import { GearItem, InventorySlot } from '../types/ffxiv';
import {
  RAID_TIER_CATALOG,
  RaidCurrencyDefinition,
  RaidTierDefinition,
  RaidTurnInOption,
} from '../data/raidGearData';
import {
  RAID_TURN_IN_PIECES,
  RaidExchangePiece,
  RaidRole,
} from '../data/raidGearPiecesData';
import {
  GearSlotTypeKey,
  ROLE_GEAR_SLOTS,
  RoleGearDefinition,
  SEVEN_GEAR_ROLES,
} from '../data/completionistMatrixData';
import {
  cleanRetainerDisplayName,
  formatSlotLocationLabel,
  LocationQuantity,
  STORAGE_LOCATION_NAMES,
} from './locationHelper';
import { getRetiredItemInfo } from './itemClassificationHelper';

export type RaidRoleFilter = 'all' | RaidRole;

export const RAID_ROLE_FILTERS: { id: RaidRoleFilter; label: string }[] = [
  { id: 'all', label: 'All Roles' },
  { id: 'Fending', label: 'Fending' },
  { id: 'Maiming', label: 'Maiming' },
  { id: 'Striking', label: 'Striking' },
  { id: 'Scouting', label: 'Scouting' },
  { id: 'Aiming', label: 'Aiming' },
  { id: 'Casting', label: 'Casting' },
  { id: 'Healing', label: 'Healing' },
];

export interface RaidOwnershipIndex {
  byItemId: Map<number, LocationQuantity[]>;
  byName: Map<string, LocationQuantity[]>;
}

export interface RaidPieceWithStatus {
  piece: RaidExchangePiece;
  isAutoOwned: boolean;
  isOwned: boolean;
  isUnobtainable?: boolean;
  retiredPatch?: string;
  locations: LocationQuantity[];
}

export interface TurnInPieceProgress {
  pieces: RaidPieceWithStatus[];
  ownedCount: number;
  autoOwnedCount: number;
  totalCount: number;
  missingCount: number;
  tokensNeededForMissing: number;
  redeemableNow: number;
  shortfallForAll: number;
  isComplete: boolean;
  isLegacyOnly?: boolean;
  retiredPatch?: string;
  ownedLegacyCount?: number;
}

export function buildRaidOwnershipIndex(
  inventory: InventorySlot[],
  equippedItems: (GearItem | null | undefined)[] = []
): RaidOwnershipIndex {
  const byItemId = new Map<number, LocationQuantity[]>();
  const byName = new Map<string, LocationQuantity[]>();

  const pushEntry = (
    map: Map<number | string, LocationQuantity[]>,
    key: number | string,
    locEntry: LocationQuantity,
    locKey: string
  ) => {
    let list = map.get(key);
    if (!list) {
      list = [];
      map.set(key, list);
    }
    const existing = list.find((x) => {
      const xKey =
        x.location === 'retainer_equipped'
          ? `retainer_equipped_${x.retainerName || x.retainerId || 'unknown'}`
          : x.retainerName
            ? `retainer_${x.retainerName}`
            : x.location;
      return xKey === locKey;
    });
    if (existing) {
      existing.quantity += locEntry.quantity;
    } else {
      list.push({ ...locEntry });
    }
  };

  for (const slot of inventory) {
    if (!slot) continue;
    const cleanRName = cleanRetainerDisplayName(slot.retainerName);
    const isRetainerEquipped = slot.location === 'retainer_equipped';
    const locKey = isRetainerEquipped
      ? `retainer_equipped_${cleanRName || slot.retainerId || 'unknown'}`
      : cleanRName
        ? `retainer_${cleanRName}`
        : slot.location;
    const baseLabel = formatSlotLocationLabel(slot);

    const entry: LocationQuantity = {
      location: slot.location,
      label: baseLabel,
      quantity: slot.quantity || 1,
      isRetainer: Boolean(cleanRName) || slot.location.startsWith('retainer_'),
      retainerId: slot.retainerId,
      retainerName: cleanRName,
      containerLabel: slot.containerLabel,
      slotIndex: slot.slotIndex,
    };

    if (slot.itemId) {
      pushEntry(byItemId, slot.itemId, entry, locKey);
    }
    const normName = slot.item?.name?.trim().toLowerCase();
    if (normName) {
      pushEntry(byName, normName, entry, locKey);
    }
  }

  for (const eq of equippedItems) {
    if (!eq || !eq.name) continue;
    const entry: LocationQuantity = {
      location: 'equipped',
      label: STORAGE_LOCATION_NAMES.equipped,
      quantity: 1,
      isRetainer: false,
    };
    if (eq.itemId) {
      pushEntry(byItemId, eq.itemId, entry, 'equipped');
    }
    const normName = eq.name.trim().toLowerCase();
    if (normName) {
      pushEntry(byName, normName, entry, 'equipped');
    }
  }

  return { byItemId, byName };
}

const ACCESSORY_SLOTS = new Set(['Earrings', 'Necklace', 'Bracelets', 'Ring']);

export function pieceMatchesRole(
  piece: RaidExchangePiece,
  roleFilter: RaidRoleFilter
): boolean {
  if (roleFilter === 'all') return true;
  if (piece.role === roleFilter) return true;
  if (
    piece.role === 'Slaying' &&
    (roleFilter === 'Maiming' || roleFilter === 'Striking')
  ) {
    return true;
  }
  if (
    roleFilter === 'Scouting' &&
    piece.role === 'Aiming' &&
    ACCESSORY_SLOTS.has(piece.slot)
  ) {
    return true;
  }
  if (piece.role === 'All') return true;
  return false;
}

export function getRaidPieceRetiredInfo(
  piece: RaidExchangePiece,
  turnIn?: RaidTurnInOption
) {
  return getRetiredItemInfo(piece.name, {
    itemLevel: piece.ilvl,
    uiCategory: piece.slot,
    unobtainable: piece.unobtainable ?? turnIn?.unobtainable,
    retiredPatch: piece.retiredPatch ?? turnIn?.retiredPatch,
  });
}

export function getPieceOwnership(
  index: RaidOwnershipIndex,
  piece: RaidExchangePiece,
  turnIn?: RaidTurnInOption
): RaidPieceWithStatus {
  const byId = index.byItemId.get(piece.id);
  const byNm = index.byName.get(piece.name.trim().toLowerCase());

  const merged = new Map<string, LocationQuantity>();
  const getMergeKey = (loc: LocationQuantity) =>
    loc.location === 'retainer_equipped'
      ? `retainer_equipped_${loc.retainerName || loc.retainerId || 'unknown'}`
      : loc.retainerName
        ? `retainer_${loc.retainerName}`
        : loc.location;
  for (const loc of byId || []) {
    merged.set(getMergeKey(loc), loc);
  }
  for (const loc of byNm || []) {
    const k = getMergeKey(loc);
    if (!merged.has(k)) {
      merged.set(k, loc);
    }
  }

  const locations = Array.from(merged.values());
  const isOwned = locations.length > 0;
  const retiredInfo = getRaidPieceRetiredInfo(piece, turnIn);
  const isUnobtainable = Boolean(piece.unobtainable || turnIn?.unobtainable || retiredInfo);
  const retiredPatch = piece.retiredPatch || turnIn?.retiredPatch || retiredInfo?.retiredPatch;

  return {
    piece,
    isAutoOwned: isOwned,
    isOwned,
    isUnobtainable,
    retiredPatch,
    locations,
  };
}

export function getTurnInPieceProgress(
  turnIn: RaidTurnInOption,
  ownedCurrencyCount: number,
  index: RaidOwnershipIndex,
  roleFilter: RaidRoleFilter = 'all'
): TurnInPieceProgress {
  const rawPieces = RAID_TURN_IN_PIECES[turnIn.id] || [];
  const filteredPieces = rawPieces.filter((pc) => pieceMatchesRole(pc, roleFilter));

  const pieces = filteredPieces.map((pc) => getPieceOwnership(index, pc, turnIn));

  if (pieces.length === 0) {
    if (turnIn.unobtainable) {
      return {
        pieces: [],
        ownedCount: 0,
        autoOwnedCount: 0,
        totalCount: 0,
        missingCount: 0,
        tokensNeededForMissing: 0,
        redeemableNow: 0,
        shortfallForAll: 0,
        isComplete: true,
        isLegacyOnly: true,
        retiredPatch: turnIn.retiredPatch,
        ownedLegacyCount: 0,
      };
    }

    const needed = turnIn.costPerTurnIn;
    const redeemable =
      turnIn.costPerTurnIn > 0
        ? Math.min(1, Math.floor(ownedCurrencyCount / turnIn.costPerTurnIn))
        : 0;
    return {
      pieces: [],
      ownedCount: 0,
      autoOwnedCount: 0,
      totalCount: 1,
      missingCount: 1,
      tokensNeededForMissing: needed,
      redeemableNow: redeemable,
      shortfallForAll: Math.max(0, needed - ownedCurrencyCount),
      isComplete: false,
    };
  }

  const obtainablePieces = pieces.filter((x) => !x.isUnobtainable);
  const ownedLegacyCount = pieces.filter((x) => x.isUnobtainable && x.isOwned).length;

  if (obtainablePieces.length === 0) {
    return {
      pieces,
      ownedCount: 0,
      autoOwnedCount: 0,
      totalCount: 0,
      missingCount: 0,
      tokensNeededForMissing: 0,
      redeemableNow: 0,
      shortfallForAll: 0,
      isComplete: true,
      isLegacyOnly: true,
      retiredPatch: turnIn.retiredPatch || pieces.find((p) => p.retiredPatch)?.retiredPatch,
      ownedLegacyCount,
    };
  }

  const totalCount = obtainablePieces.length;
  const ownedCount = obtainablePieces.filter((x) => x.isOwned).length;
  const missingCount = Math.max(0, totalCount - ownedCount);

  const tokensNeededForMissing =
    turnIn.costPerTurnIn > 0 ? missingCount * turnIn.costPerTurnIn : 0;
  const redeemableNow =
    turnIn.costPerTurnIn > 0 && missingCount > 0
      ? Math.min(missingCount, Math.floor(ownedCurrencyCount / turnIn.costPerTurnIn))
      : 0;
  const shortfallForAll =
    turnIn.costPerTurnIn > 0
      ? Math.max(0, tokensNeededForMissing - ownedCurrencyCount)
      : 0;
  const isComplete = totalCount > 0 && missingCount === 0;

  return {
    pieces,
    ownedCount,
    autoOwnedCount: ownedCount,
    totalCount,
    missingCount,
    tokensNeededForMissing,
    redeemableNow,
    shortfallForAll,
    isComplete,
    ownedLegacyCount,
  };
}

export function isTurnInComplete(
  turnIn: RaidTurnInOption,
  index: RaidOwnershipIndex,
  roleFilter: RaidRoleFilter = 'all'
): boolean {
  return getTurnInPieceProgress(turnIn, 0, index, roleFilter).isComplete;
}

export function getOwnedCountForRaidCurrency(
  inventory: InventorySlot[],
  currency: RaidCurrencyDefinition
): number {
  const targetName = currency.name.trim().toLowerCase();
  let total = 0;
  for (const slot of inventory) {
    if (!slot) continue;
    const slotName = slot.item?.name?.trim().toLowerCase();
    if (slot.itemId === currency.itemId || (slotName && slotName === targetName)) {
      total += slot.quantity || 1;
    }
  }
  return total;
}

export function getCurrencyRedemptionStats(
  currency: RaidCurrencyDefinition,
  ownedCount: number,
  index: RaidOwnershipIndex,
  roleFilter: RaidRoleFilter = 'all'
) {
  let remainingTurnInCost = 0;
  let totalTurnInsDone = 0;
  let readyTurnInOptions = 0;
  let totalPieces = 0;
  let ownedPieces = 0;

  for (const opt of currency.turnIns) {
    const tp = getTurnInPieceProgress(opt, ownedCount, index, roleFilter);
    totalPieces += tp.totalCount;
    ownedPieces += tp.ownedCount;
    if (tp.isComplete) {
      totalTurnInsDone += 1;
    } else {
      remainingTurnInCost += tp.tokensNeededForMissing;
      if (opt.costPerTurnIn > 0 && ownedCount >= opt.costPerTurnIn && tp.missingCount > 0) {
        readyTurnInOptions += 1;
      }
    }
  }

  const allTurnInsCompleted =
    currency.turnIns.length > 0 && totalTurnInsDone === currency.turnIns.length;

  return {
    ownedCount,
    remainingTurnInCost,
    totalTurnInsDone,
    totalTurnInOptions: currency.turnIns.length,
    readyTurnInOptions,
    allTurnInsCompleted,
    totalPieces,
    ownedPieces,
  };
}

export function getTierStats(
  tier: RaidTierDefinition,
  inventory: InventorySlot[],
  index: RaidOwnershipIndex,
  roleFilter: RaidRoleFilter = 'all'
) {
  let totalOwnedTokens = 0;
  let ownedCurrencyTypes = 0;
  let totalTurnInOptions = 0;
  let completedTurnInOptions = 0;
  let readyTurnInCount = 0;
  let totalPieces = 0;
  let ownedPieces = 0;

  for (const currency of tier.currencies) {
    const owned = getOwnedCountForRaidCurrency(inventory, currency);
    if (owned > 0) {
      totalOwnedTokens += owned;
      ownedCurrencyTypes += 1;
    }
    const cStats = getCurrencyRedemptionStats(
      currency,
      owned,
      index,
      roleFilter
    );
    totalTurnInOptions += cStats.totalTurnInOptions;
    completedTurnInOptions += cStats.totalTurnInsDone;
    readyTurnInCount += cStats.readyTurnInOptions;
    totalPieces += cStats.totalPieces;
    ownedPieces += cStats.ownedPieces;
  }

  const isCompletedTier =
    totalPieces > 0
      ? ownedPieces === totalPieces
      : totalTurnInOptions > 0 && completedTurnInOptions === totalTurnInOptions;

  return {
    totalOwnedTokens,
    ownedCurrencyTypes,
    totalTurnInOptions,
    completedTurnInOptions,
    readyTurnInCount,
    totalPieces,
    ownedPieces,
    isCompletedTier,
  };
}

export function countDetectedRaidTokenStacks(inventory: InventorySlot[]): number {
  let count = 0;
  for (const tier of RAID_TIER_CATALOG) {
    for (const currency of tier.currencies) {
      if (getOwnedCountForRaidCurrency(inventory, currency) > 0) {
        count += 1;
      }
    }
  }
  return count;
}

const RAID_TIER_MATRIX_SET_INFO: Record<
  string,
  { savageName: string; normalName: string }
> = {
  'dt-aac-heavyweight': {
    savageName: "Grand Champion's",
    normalName: 'Heavyweight',
  },
  'dt-aac-cruiserweight': {
    savageName: "Babyface Champion's",
    normalName: 'Cruiserweight',
  },
  'dt-aac-light-heavyweight': {
    savageName: "Dark-horse Champion's",
    normalName: 'Light-heavyweight',
  },
  'ew-anabaseios': {
    savageName: 'Ascension',
    normalName: 'Anabaseios',
  },
  'ew-abyssos': {
    savageName: 'Abyssos',
    normalName: 'Purgatory',
  },
  'ew-asphodelos': {
    savageName: 'Asphodelos',
    normalName: 'Limbo',
  },
  'shb-edens-promise': {
    savageName: 'Edenmorn',
    normalName: 'Edenmete',
  },
  'shb-edens-verse': {
    savageName: 'Edenchoir',
    normalName: 'Edencall',
  },
  'shb-edens-gate': {
    savageName: 'Edengrace',
    normalName: 'Edengate',
  },
  'sb-alphascape': {
    savageName: 'Omega',
    normalName: 'Omicron',
  },
  'sb-sigmascape': {
    savageName: 'Diamond',
    normalName: 'Carborundum',
  },
  'sb-deltascape': {
    savageName: 'Genji',
    normalName: 'Genta',
  },
  'hw-alexander-creator': {
    savageName: 'Alexandrian',
    normalName: 'Alexandrian Prototype',
  },
  'hw-alexander-midas': {
    savageName: 'Midan',
    normalName: 'Midan Prototype',
  },
  'hw-alexander-gordias': {
    savageName: 'Gordian',
    normalName: 'Gordian Prototype',
  },
};

const SLOT_KEY_TO_PIECE_SLOT: Record<GearSlotTypeKey, string> = {
  head: 'Head',
  body: 'Body',
  hands: 'Hands',
  legs: 'Legs',
  feet: 'Feet',
  ears: 'Earrings',
  neck: 'Necklace',
  wrists: 'Bracelets',
  ring: 'Ring',
};

const NORMAL_SLOT_SHORT_LABEL: Record<string, string> = {
  Head: 'Helm',
  Body: 'Body',
  Hands: 'Hand',
  Legs: 'Leg',
  Feet: 'Foot',
  Accessory: 'Acc',
};

const SAVAGE_ROMAN = ['I', 'II', 'III', 'IV'] as const;

export interface RaidMatrixCurrencyBucket {
  key: string;
  shortLabel: string;
  chipLabel: string;
  currency: RaidCurrencyDefinition;
  ownedInStorage: number;
  neededDeduplicated: number;
  netNeeded: number;
}

export interface RaidMatrixSlotEntry {
  slotKey: GearSlotTypeKey;
  piece: RaidExchangePiece;
  isOwned: boolean;
  locations: LocationQuantity[];
  cost: number;
  currency: RaidCurrencyDefinition;
  turnIn: RaidTurnInOption;
  bucketKey: string;
  bucketShortLabel: string;
}

export interface RaidMatrixRoleProgress {
  role: RoleGearDefinition;
  ownedCount: number;
  totalSlots: number;
  slots: Record<GearSlotTypeKey, RaidMatrixSlotEntry | null>;
  remainingByBucket: Record<string, number>;
  totalRemainingTokens: number;
}

export interface ScannedRaidTierMatrix {
  tier: RaidTierDefinition;
  mode: 'savage' | 'normal';
  setName: string;
  ilvl: number;
  roles: RaidMatrixRoleProgress[];
  currencyBuckets: RaidMatrixCurrencyBucket[];
  totalUniqueOwned: number;
  totalUniqueMax: number;
}

export function scanRaidTierRoleMatrix(
  tier: RaidTierDefinition,
  mode: 'savage' | 'normal',
  inventory: InventorySlot[],
  index: RaidOwnershipIndex
): ScannedRaidTierMatrix {
  const modeCurrencies = tier.currencies.filter((c) => c.mode === mode);
  const matrixSlotTypes = new Set([
    'Head',
    'Body',
    'Hands',
    'Legs',
    'Feet',
    'Accessory',
  ]);

  const bucketMap = new Map<string, RaidMatrixCurrencyBucket>();
  const pieceLookup = new Map<
    string,
    {
      piece: RaidExchangePiece;
      cost: number;
      currency: RaidCurrencyDefinition;
      turnIn: RaidTurnInOption;
      bucketKey: string;
      bucketShortLabel: string;
      ownership: RaidPieceWithStatus;
    }
  >();

  let detectedIlvl = 0;

  modeCurrencies.forEach((currency, cIdx) => {
    const ownedInStorage = getOwnedCountForRaidCurrency(inventory, currency);
    for (const turnIn of currency.turnIns) {
      if (!matrixSlotTypes.has(turnIn.slotType)) continue;
      if (turnIn.rewardIlvl > detectedIlvl) {
        detectedIlvl = turnIn.rewardIlvl;
      }

      const bucketKey =
        mode === 'savage' ? String(cIdx + 1) : turnIn.slotType;
      const shortLabel =
        mode === 'savage'
          ? SAVAGE_ROMAN[cIdx] || String(cIdx + 1)
          : NORMAL_SLOT_SHORT_LABEL[turnIn.slotType] || turnIn.slotType;
      const chipLabel =
        mode === 'savage' ? `Ed.${shortLabel}` : shortLabel;

      if (!bucketMap.has(bucketKey)) {
        bucketMap.set(bucketKey, {
          key: bucketKey,
          shortLabel,
          chipLabel,
          currency,
          ownedInStorage,
          neededDeduplicated: 0,
          netNeeded: 0,
        });
      }

      const pieces = RAID_TURN_IN_PIECES[turnIn.id] || [];
      for (const piece of pieces) {
        if (piece.ilvl > detectedIlvl) detectedIlvl = piece.ilvl;
        const ownership = getPieceOwnership(index, piece, turnIn);
        const lookupKey = `${piece.slot}::${piece.role}`;
        pieceLookup.set(lookupKey, {
          piece,
          cost: turnIn.costPerTurnIn,
          currency,
          turnIn,
          bucketKey,
          bucketShortLabel: shortLabel,
          ownership,
        });
      }
    }
  });

  const uniqueOwnedIds = new Set<number>();
  const uniqueAllIds = new Set<number>();
  const countedMissingPieceIds = new Set<number>();

  const roles: RaidMatrixRoleProgress[] = SEVEN_GEAR_ROLES.map((role) => {
    const slots = {} as Record<GearSlotTypeKey, RaidMatrixSlotEntry | null>;
    const remainingByBucket: Record<string, number> = {};
    for (const b of bucketMap.values()) {
      remainingByBucket[b.key] = 0;
    }

    let ownedCount = 0;
    let totalSlots = 0;
    let totalRemainingTokens = 0;

    for (const slotSpec of ROLE_GEAR_SLOTS) {
      const pieceSlot = SLOT_KEY_TO_PIECE_SLOT[slotSpec.slotKey];
      const targetRole = slotSpec.isAccessory
        ? role.accessorySuffix
        : role.armorSuffix;
      const match = pieceLookup.get(`${pieceSlot}::${targetRole}`);

      if (!match) {
        slots[slotSpec.slotKey] = null;
        totalSlots += 1;
        continue;
      }

      const isUnobtainable = Boolean(match.ownership.isUnobtainable);
      const isOwned = match.ownership.isOwned;

      if (!isUnobtainable) {
        totalSlots += 1;
        uniqueAllIds.add(match.piece.id);
      }

      if (isOwned) {
        if (!isUnobtainable) {
          ownedCount += 1;
          uniqueOwnedIds.add(match.piece.id);
        }
      } else if (!isUnobtainable) {
        remainingByBucket[match.bucketKey] =
          (remainingByBucket[match.bucketKey] || 0) + match.cost;
        totalRemainingTokens += match.cost;

        if (!countedMissingPieceIds.has(match.piece.id)) {
          countedMissingPieceIds.add(match.piece.id);
          const bucket = bucketMap.get(match.bucketKey);
          if (bucket) {
            bucket.neededDeduplicated += match.cost;
          }
        }
      }

      slots[slotSpec.slotKey] = {
        slotKey: slotSpec.slotKey,
        piece: match.piece,
        isOwned,
        locations: match.ownership.locations,
        cost: match.cost,
        currency: match.currency,
        turnIn: match.turnIn,
        bucketKey: match.bucketKey,
        bucketShortLabel: match.bucketShortLabel,
      };
    }

    return {
      role,
      ownedCount,
      totalSlots,
      slots,
      remainingByBucket,
      totalRemainingTokens,
    };
  });

  const currencyBuckets = Array.from(bucketMap.values()).map((bucket) => ({
    ...bucket,
    netNeeded: Math.max(0, bucket.neededDeduplicated - bucket.ownedInStorage),
  }));

  const info = RAID_TIER_MATRIX_SET_INFO[tier.id];
  const setName =
    mode === 'savage'
      ? info?.savageName || tier.title
      : info?.normalName || tier.title;

  return {
    tier,
    mode,
    setName,
    ilvl: detectedIlvl,
    roles,
    currencyBuckets,
    totalUniqueOwned: uniqueOwnedIds.size,
    totalUniqueMax: uniqueAllIds.size,
  };
}


