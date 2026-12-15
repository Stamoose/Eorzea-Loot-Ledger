export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'relic' | 'aetherial';

export type ItemCategory =
  | 'Crafting Material'
  | 'Raid Totem & Token'
  | 'Relic Weapon Material'
  | 'Currency & Scrip'
  | 'Custom Delivery & Quest'
  | 'Allied Society Token'
  | 'Materia & Catalyst'
  | 'Food & Tincture'
  | 'Gear & Glamour'
  | 'Housing & Furnishing'
  | 'Music & Orchestrion'
  | 'Miscellany & Salvage';

export type VerdictType =
  | 'relic_essential'
  | 'high_value_craft'
  | 'raid_exchange'
  | 'gc_turnin'
  | 'glamour_priority'
  | 'custom_delivery'
  | 'sell_market'
  | 'safe_vendor'
  | 'collectible'
  | 'currency_token'
  | 'food_buff'
  | 'materia_meld'
  | 'bis_gear'
  | 'furnish';

export interface QuestUtility {
  questName: string;
  type: 'MSQ' | 'Job' | 'AlliedSociety' | 'RelicStep' | 'CustomDelivery' | 'Leve' | 'SideQuest';
  npc?: string;
  location?: string;
  countNeeded?: number;
  notes?: string;
}

export interface CraftingIngredient {
  itemId: number;
  name: string;
  quantity: number;
  icon?: string;
}

export interface CraftingUtility {
  recipeId?: number;
  recipeName: string;
  job: 'CRP' | 'BSM' | 'ARM' | 'GSM' | 'LTW' | 'WVR' | 'ALC' | 'CUL' | string;
  level: number;
  stars?: number;
  countNeeded: number;
  resultItemId?: number;
  resultItemName: string;
  resultItemIcon?: string;
  amountResult?: number;
  isMasterRecipe?: boolean;
  masterRecipeBook?: string;
  role?: 'result' | 'ingredient';
  ingredients?: CraftingIngredient[];
}

export interface TradeInUtility {
  shopName: string;
  npc: string;
  location: string;
  costsCount: number;
  costCurrency?: string;
  rewardItem: string;
  category: 'Mount' | 'Minion' | 'Gear' | 'Materia' | 'Glamour' | 'Relic' | 'Orchestrion' | 'Other';
}

export interface VendorPurchaseUtility {
  npc: string;
  shopName?: string;
  zone?: string;
  subArea?: string;
  coords?: string;
  location: string;
  gilCost: number;
}

export interface GrandCompanyUtility {
  sealValue?: number;
  expValue?: number;
  rankRequired?: string;
}

export interface LootUtility {
  quests?: QuestUtility[];
  crafting?: CraftingUtility[];
  tradeIns?: TradeInUtility[];
  vendors?: VendorPurchaseUtility[];
  grandCompany?: GrandCompanyUtility;
  desynthesis?: {
    job?: string;
    levelReq?: number;
    commonResults?: string[];
  };
  marketBoard: {
    isTradable: boolean;
    vendorSellPrice?: number;
    marketEstimateGil?: number;
    marketWorldName?: string;
    universalisItemId?: number;
    isLiveUniversalis?: boolean;
  };
  verdict: VerdictType;
  verdictLabel: string;
  verdictReason: string;
  sourceOrigin?: string;
  sourceBadge?: string;
  actionLabel?: string;
  actionDetail?: string;
  isUnique?: boolean;
  isUntradable?: boolean;
  isGlamourEligible?: boolean;
  isArmoireEligible?: boolean;
  expansion: 'Dawntrail' | 'Endwalker' | 'Shadowbringers' | 'Stormblood' | 'Heavensward' | 'A Realm Reborn';
  patchVersion?: string;
  unobtainable?: boolean;
  retiredPatch?: string;
}

export interface FFXIVActualGearStatEntry {
  name: string;
  abbr: string;
  value: number;
  isPrimary: boolean;
}

export interface FFXIVActualGearStats {
  defense?: number;
  magicDefense?: number;
  physicalDamage?: number;
  magicDamage?: number;
  autoAttack?: number;
  delaySeconds?: string;
  blockStrength?: number;
  blockRate?: number;
  materiaSlots?: number;
  canPentameld?: boolean;
  primaryStats?: FFXIVActualGearStatEntry[];
  secondaryStats?: FFXIVActualGearStatEntry[];
  classJobAbbrs?: string;
  isDesynthable?: boolean;
  source?: 'xivapi' | 'garlandtools';
}

export interface FFXIVItem {
  id: number;
  name: string;
  icon: string;
  itemLevel: number;
  equipLevel?: number;
  equipSlotCategory?: number;
  uiCategory?: string;
  classJobCategory?: string;
  dyeCount?: number;
  rarity: ItemRarity;
  category: ItemCategory;
  description: string;
  stackSize: number;
  canBeHQ: boolean;
  actualStats?: FFXIVActualGearStats;
  unobtainable?: boolean;
  retiredPatch?: string;
  utility: LootUtility;
}

export interface CofferRewardItem {
  id: number;
  name: string;
  icon: string;
  itemLevel: number;
  equipLevel: number;
  equipSlotCategory: number;
  uiCategory?: string;
  classJobCategory?: string;
  jobAbbr: string;
  dyeCount?: number;
  rarity: ItemRarity;
  category: ItemCategory;
  description: string;
  canBeHQ: boolean;
  vendorSellPrice: number;
  isUntradable: boolean;
  isUnique: boolean;
  actualStats?: FFXIVActualGearStats;
}

export interface CofferContentsResult {
  cofferItemId: number;
  isSelectOne: boolean;
  items: CofferRewardItem[];
}

export interface GearUpgradeMaterial {
  itemId: number;
  name: string;
  icon: string;
  amount: number;
  isCompanionGear?: boolean;
}

export interface GearUpgradeExchangeInfo {
  shopName?: string;
  npcName?: string;
  location?: string;
  materials: GearUpgradeMaterial[];
  notes?: string;
}

export interface GearUpgradePathResult {
  itemId: number;
  upgradeTarget?: {
    item: CofferRewardItem;
    exchange: GearUpgradeExchangeInfo;
  } | null;
  upgradedFrom?: {
    item: CofferRewardItem;
    exchange?: GearUpgradeExchangeInfo;
  } | null;
}

export type StorageLocation =
  | 'inventory_1'
  | 'inventory_2'
  | 'inventory_3'
  | 'inventory_4'
  | 'saddlebag'
  | 'retainer_1'
  | 'retainer_2'
  | 'retainer_3'
  | 'retainer_4'
  | 'retainer_5'
  | 'retainer_6'
  | 'retainer_7'
  | 'retainer_8'
  | 'retainer_9'
  | 'retainer_10'
  | 'retainer_equipped'
  | 'armory_chest'
  | 'equipped'
  | 'glamour_dresser'
  | 'armoire'
  | 'fc_chest';

export type InventoryLocationFilter =
  | StorageLocation
  | 'all_storage'
  | 'all_character_bags'
  | 'all_retainers';

export interface RetainerInfo {
  id: string;
  name: string;
  location: StorageLocation;
  job?: string;
  level?: number;
  gil?: number;
  totalSlots: number;
}

export type LootAcquisitionSourceType =
  | 'Enemy / Duty Drop'
  | 'Raid / Trial Drop'
  | 'Market Board / Trade'
  | 'Vendor / Shop Purchase'
  | 'Vendor / Token Exchange'
  | 'Gathered / Field Drop'
  | 'Quest / Coffer Reward';

export interface RecentLootEntry {
  id: string;
  itemId: number;
  name: string;
  icon: string;
  quantity: number;
  isHQ: boolean;
  itemLevel: number;
  category: ItemCategory;
  location: StorageLocation;
  sourceType: LootAcquisitionSourceType;
  sourceDetail: string;
  estimatedGil?: number;
  isLiveUniversalis?: boolean;
  timestamp: string;
}

export interface InventorySlot {
  id: string;
  itemId: number;
  item: FFXIVItem;
  quantity: number;
  isHQ: boolean;
  location: StorageLocation;
  slotIndex?: number;
  armorySlot?: string;
  retainerId?: string;
  retainerName?: string;
  retainerJob?: string;
  containerLabel?: string;
  targetGoalQuantity?: number;
  purposeNote?: string;
  isPinned?: boolean;
  isNewInSession?: boolean;
  newDetectedAt?: number;
  materiaSlots?: number;
  canPentameld?: boolean;
  meldedMateria?: MeldedMateria[];
  spiritbond?: number;
  lastUpdated: string;
}

export interface LodestoneCharacter {
  id: string;
  name: string;
  server: string;
  datacenter: string;
  avatar: string;
  portrait: string;
  activeJob: {
    name: string;
    level: number;
    role: 'tank' | 'healer' | 'melee' | 'phys_ranged' | 'magic_ranged' | 'crafter' | 'gatherer';
    iconCode?: string;
  };
  title?: string;
  activeTitleId?: number;
  titleIsPrefix?: boolean;
  titleTop?: boolean;
  freeCompany?: string;
  companyTag?: string;
  grandCompany?: string;
  stats?: {
    hp?: number;
    mp?: number;
    str?: number;
    vit?: number;
    dex?: number;
    int?: number;
    mnd?: number;
    crit?: number;
    directHit?: number;
    det?: number;
    tenacity?: number;
    skillSpeed?: number;
    spellSpeed?: number;
    piety?: number;
    craftsmanship?: number;
    control?: number;
    cp?: number;
    gathering?: number;
    perception?: number;
    gp?: number;
  };
  equippedGear?: Partial<Record<GearSlotKey, GearItem | null>>;
  rawEquipped?: any[];
  jobs?: {
    name: string;
    level: number;
    role?: 'tank' | 'healer' | 'melee' | 'phys_ranged' | 'magic_ranged' | 'crafter' | 'gatherer';
  }[];
  lastSynced: string;
}

export interface RelicProjectProgress {
  id: string;
  name: string;
  expansion: string;
  relicStep: string;
  job: string;
  requiredItems: {
    itemId: number;
    name: string;
    needed: number;
    current: number;
  }[];
  isCompleted: boolean;
}

export type GearSlotKey =
  | 'main_hand'
  | 'off_hand'
  | 'head'
  | 'body'
  | 'hands'
  | 'legs'
  | 'feet'
  | 'ears'
  | 'neck'
  | 'wrists'
  | 'left_ring'
  | 'right_ring'
  | 'soul_crystal';

export interface GearStatMap {
  strength?: number;
  dexterity?: number;
  vitality?: number;
  intelligence?: number;
  mind?: number;
  criticalHit?: number;
  directHit?: number;
  determination?: number;
  tenacity?: number;
  skillSpeed?: number;
  spellSpeed?: number;
  piety?: number;
  defense?: number;
  magicDefense?: number;
  damage?: number;
  blockStrength?: number;
  blockRate?: number;
}

export interface MeldedMateria {
  materiaId?: number;
  grade?: number;
  name: string;
  stat: string;
  value: number;
  tier: string;
  icon?: string;
}

export interface GearUpgradeOption {
  targetItemName: string;
  targetItemLevel: number;
  targetEquipLevel?: number;
  targetRarity: ItemRarity;
  tierCategory: 'Immediate Upgrade' | 'Master Crafted' | 'Tomestone Exchange' | 'Savage Raid BiS' | 'Ultimate Weapon';
  statGains: {
    statName: string;
    gain: number;
  }[];
  whereToGet: {
    method: string;
    location: string;
    npcName?: string;
    currencyCost?: string;
    recipeRequirements?: string;
    dutyName?: string;
    marketCost?: string;
    notes?: string;
  };
}

export interface GearItem {
  id: string;
  itemId?: number;
  name: string;
  slot: GearSlotKey;
  slotLabel: string;
  itemLevel: number;
  equipLevel: number;
  rarity: ItemRarity;
  icon: string;
  isHQ?: boolean;
  gameTag?: string; // e.g. "FFXIV"
  shortSummary?: string; // e.g. "IL 660, STR +310, VIT +325"
  defense?: number;
  magicDefense?: number;
  damage?: number;
  blockStrength?: number;
  stats?: GearStatMap;
  actualStats?: FFXIVActualGearStats;
  materiaSlots?: number;
  canPentameld?: boolean;
  meldedMateria?: MeldedMateria[];
  sourceSummary?: string;
  unobtainable?: boolean;
  retiredPatch?: string;
  upgrades?: GearUpgradeOption[];
}

export interface CharacterGearSet {
  id: string;
  characterName: string;
  job: string;
  jobAbbr: string;
  role: 'tank' | 'healer' | 'melee' | 'phys_ranged' | 'magic_ranged' | 'crafter' | 'gatherer';
  level: number;
  server: string;
  datacenter: string;
  title: string;
  avatarUrl: string;
  characterArtworkUrl: string;
  averageItemLevel: number;
  statsHud: {
    hp: number;
    mp: number;
    str: number;
    vit: number;
    dex?: number;
    int?: number;
    mnd?: number;
    crit: number;
    directHit: number;
    det: number;
    tenacity?: number;
    spellSpeed?: number;
    skillSpeed?: number;
    piety?: number;
    craftsmanship?: number;
    control?: number;
    cp?: number;
    gathering?: number;
    perception?: number;
    gp?: number;
  };
  slots: Partial<Record<GearSlotKey, GearItem | null>>;
}

