import { InventorySlot, StorageLocation } from './ffxiv';

export type CompendiumExpansion =
  | 'Dawntrail'
  | 'Endwalker'
  | 'Shadowbringers'
  | 'Stormblood'
  | 'Heavensward'
  | 'A Realm Reborn';

export type CompendiumDutyType =
  | 'dungeons'
  | 'trials'
  | 'raids'
  | 'field_operations';

export type CompendiumGearRole =
  | 'Fending'
  | 'Maiming'
  | 'Striking'
  | 'Scouting'
  | 'Aiming'
  | 'Casting'
  | 'Healing';

export type CompendiumCollectibleCategory =
  | 'Mounts'
  | 'Minions'
  | 'Orchestrion Rolls'
  | 'Triple Triad Cards'
  | 'Fashion Accessories';

export interface CofferMatchRule {
  prefixes?: string[];
  contains?: string[];
  itemIds?: number[];
  itemNames?: string[];
  roleFilter?: CompendiumGearRole;
  slotKind?: 'weapon' | 'armor' | 'accessory' | 'any';
}

export interface CompendiumSummaryKey {
  name: string;
  itemId?: number;
  kind: 'rare' | 'gear';
  isConsumable?: boolean;
  cofferMatch?: CofferMatchRule;
  unobtainable?: boolean;
  retiredPatch?: string;
}

export interface CompendiumDutySummary {
  id: string;
  contentId?: number;
  name: string;
  expansion: CompendiumExpansion;
  dutyType: CompendiumDutyType;
  level: number;
  patch: string;
  itemLevel?: number;
  sortKey?: number;
  unlockNote?: string;
  summaryKeys: CompendiumSummaryKey[];
}

export interface CompendiumRareDrop {
  id: string;
  itemId?: number;
  icon?: string;
  name: string;
  category: CompendiumCollectibleCategory;
  dropSource: string;
  dropRateNote?: string;
  expansion: CompendiumExpansion;
  patch?: string;
  dutyId: string;
  dutyName: string;
  dutyType: CompendiumDutyType;
  unobtainable?: boolean;
  retiredPatch?: string;
}

export interface CompendiumGearDrop {
  id: string;
  itemId?: number;
  icon?: string;
  name: string;
  role: CompendiumGearRole;
  slot:
    | 'Weapon'
    | 'Head'
    | 'Body'
    | 'Hands'
    | 'Legs'
    | 'Feet'
    | 'Earrings'
    | 'Necklace'
    | 'Bracelets'
    | 'Ring'
    | 'Coffer';
  itemLevel: number;
  dropSource: string;
  cofferMatch?: CofferMatchRule;
  unobtainable?: boolean;
  retiredPatch?: string;
}

export interface CompendiumDutyLootTable {
  dutyId: string;
  rareDrops: CompendiumRareDrop[];
  gearDrops: CompendiumGearDrop[];
  resolvedAt?: number;
}

export interface OwnedItemLocation {
  itemId: number;
  itemName: string;
  location: StorageLocation;
  locationLabel: string;
  quantity: number;
  slot: InventorySlot;
  matchedViaCoffer?: string;
}

export interface OwnedItemLookup {
  byId: Map<number, OwnedItemLocation>;
  byName: Map<string, OwnedItemLocation>;
  allItems: OwnedItemLocation[];
}
