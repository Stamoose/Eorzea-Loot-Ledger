import { GearItem, InventorySlot } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import {
  cleanRetainerDisplayName,
  formatSlotLocationLabel,
  getItemLocations,
  LocationQuantity,
  STORAGE_LOCATION_NAMES,
} from './locationHelper';
import {
  AccessorySuffixKey,
  DOH_DOL_JOBS,
  DOH_DOL_RELIC_SERIES,
  DohDolRelicSeriesDefinition,
  DohDolStepRequirement,
  EX_TRIAL_TOTEMS,
  ExTrialTotemDefinition,
  GearRoleId,
  GearSlotTypeKey,
  NON_EX_MOUNT_TOTEM_IDS,
  ROLE_GEAR_SLOTS,
  ROLE_GEAR_TIERS,
  RoleGearDefinition,
  RoleGearTierDefinition,
  RoleGearTierId,
  SEVEN_GEAR_ROLES,
  TOOL_KEYWORDS_BY_JOB,
} from '../data/completionistMatrixData';
import { EXPANSION_ORDER, ExpansionName } from '../data/relicSeriesData';
import { RAID_TIER_CATALOG, RaidCurrencyDefinition, RaidTierDefinition, RaidTurnInOption } from '../data/raidGearData';
import { identifyRelicTool, RelicToolInfo } from './relicWeaponData';
import { QuestCatalogEntry, QuestRequiredItem } from '../data/questCatalogData';
import { isRetiredOrUnobtainableItem } from './itemClassificationHelper';

const STORAGE_KEY_COMPLETIONIST = 'ffxiv_completionist_matrix_v1';
const STORAGE_KEY_QUEST_SYNC_PREFIX = 'ffxiv_synced_quests_v1';

export interface CompletionistProgressState {
  dohDolToolSteps: Record<string, Record<string, number>>;
}

export function loadCompletionistProgress(): CompletionistProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_COMPLETIONIST);
    if (!raw) return { dohDolToolSteps: {} };
    const parsed = JSON.parse(raw);
    const rawSteps = parsed?.dohDolToolSteps;
    if (!rawSteps || typeof rawSteps !== 'object') {
      return { dohDolToolSteps: {} };
    }
    const sanitized: Record<string, Record<string, number>> = {};
    for (const [seriesId, jobsObj] of Object.entries(rawSteps)) {
      if (!jobsObj || typeof jobsObj !== 'object') continue;
      const cleanJobs: Record<string, number> = {};
      for (const [jobCode, stepVal] of Object.entries(jobsObj as Record<string, unknown>)) {
        const n = Number(stepVal);
        if (Number.isFinite(n) && n >= 0) {
          cleanJobs[jobCode] = Math.floor(n);
        }
      }
      sanitized[seriesId] = cleanJobs;
    }
    return { dohDolToolSteps: sanitized };
  } catch {
    return { dohDolToolSteps: {} };
  }
}

export function saveCompletionistProgress(state: CompletionistProgressState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY_COMPLETIONIST,
      JSON.stringify({ dohDolToolSteps: state?.dohDolToolSteps || {} })
    );
  } catch (e) {
    console.error('Failed to save completionist matrix progress:', e);
  }
}

// ============================================================================
// 1A. EX TRIAL TOTEM SCANNER
// ============================================================================

export interface ScannedExTrialTotem extends ExTrialTotemDefinition {
  ownedCount: number;
  locations: LocationQuantity[];
  isMountObtained: boolean;
  mountUnlockSource?: 'unlocked' | 'whistle_in_bag';
  isDynamicUnknown?: boolean;
  sampleSlot?: InventorySlot;
}

function normalizeMountMatchName(raw?: string): string {
  if (!raw) return '';
  return raw
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function scanExTrialTotems(
  inventory: InventorySlot[],
  syncedUnlocks?: SyncedCharacterUnlocks | null
): ScannedExTrialTotem[] {
  const unlockedItemIdSet = new Set<number>();
  if (Array.isArray(syncedUnlocks?.unlockedItemIds)) {
    for (const rawId of syncedUnlocks.unlockedItemIds) {
      const id = Number(rawId);
      if (Number.isFinite(id) && id > 0) {
        unlockedItemIdSet.add(id > 1000000 ? id % 1000000 : id);
      }
    }
  }

  const unlockedMountIdSet = new Set<number>();
  if (Array.isArray(syncedUnlocks?.unlockedMountIds)) {
    for (const rawMountId of syncedUnlocks.unlockedMountIds) {
      const id = Number(rawMountId);
      if (Number.isFinite(id) && id > 0) {
        unlockedMountIdSet.add(id);
      }
    }
  }

  const unlockedNameSet = new Set<string>();
  if (Array.isArray(syncedUnlocks?.unlockedItemNames)) {
    for (const rawName of syncedUnlocks.unlockedItemNames) {
      const norm = normalizeMountMatchName(rawName);
      if (norm) unlockedNameSet.add(norm);
    }
  }

  const byIdCounts = new Map<number, number>();
  const byNameCounts = new Map<string, number>();
  const sampleSlotById = new Map<number, InventorySlot>();

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const qty = Number(slot.quantity) || 0;
    if (qty <= 0) continue;
    const cleanId = slot.itemId > 1000000 ? slot.itemId % 1000000 : slot.itemId;
    byIdCounts.set(cleanId, (byIdCounts.get(cleanId) || 0) + qty);
    const nKey = normalizeMountMatchName(slot.item.name);
    if (nKey) {
      byNameCounts.set(nKey, (byNameCounts.get(nKey) || 0) + qty);
    }
    if (!sampleSlotById.has(cleanId)) {
      sampleSlotById.set(cleanId, slot);
    }
  }

  const detectMountUnlocked = (
    def: ExTrialTotemDefinition
  ): { unlocked: boolean; source?: 'unlocked' | 'whistle_in_bag' } => {
    const candidateNames = [
      def.mountName,
      def.whistleItemName,
      ...(def.mountAliases || []),
    ]
      .map((n) => normalizeMountMatchName(n))
      .filter(Boolean);

    const unlockedById =
      (def.whistleItemId ? unlockedItemIdSet.has(def.whistleItemId) : false) ||
      (def.mountId ? unlockedMountIdSet.has(def.mountId) : false);
    const unlockedByName = candidateNames.some((n) => unlockedNameSet.has(n));
    if (unlockedById || unlockedByName) {
      return { unlocked: true, source: 'unlocked' };
    }

    const whistleInBags =
      (def.whistleItemId ? (byIdCounts.get(def.whistleItemId) || 0) > 0 : false) ||
      candidateNames.some((n) => (byNameCounts.get(n) || 0) > 0);
    if (whistleInBags) {
      return { unlocked: true, source: 'whistle_in_bag' };
    }

    return { unlocked: false };
  };

  const catalogedIds = new Set<number>();
  const catalogedNames = new Set<string>();
  const results: ScannedExTrialTotem[] = [];

  for (const def of EX_TRIAL_TOTEMS) {
    catalogedIds.add(def.itemId);
    catalogedNames.add(def.totemName.toLowerCase());
    const ownedCount =
      byIdCounts.get(def.itemId) ?? byNameCounts.get(def.totemName.toLowerCase()) ?? 0;
    const locations = ownedCount > 0 ? getItemLocations(inventory, def.itemId, def.totemName) : [];
    const unlockCheck = detectMountUnlocked(def);
    results.push({
      ...def,
      ownedCount,
      locations,
      isMountObtained: unlockCheck.unlocked,
      mountUnlockSource: unlockCheck.source,
      sampleSlot: sampleSlotById.get(def.itemId),
    });
  }

  // Dynamic fallback: catch any EX-like Totem in storage not yet in EX_TRIAL_TOTEMS
  const seenDynamicIds = new Set<number>();
  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const name = slot.item.name.trim();
    const nLower = name.toLowerCase();
    if (catalogedIds.has(slot.itemId) || catalogedNames.has(nLower)) continue;
    if (seenDynamicIds.has(slot.itemId) || NON_EX_MOUNT_TOTEM_IDS.has(slot.itemId)) continue;
    if (/whalaqee/i.test(name)) continue;
    if (!(/\btotem\b/i.test(name))) continue;

    seenDynamicIds.add(slot.itemId);
    const ownedCount = byIdCounts.get(slot.itemId) || slot.quantity || 0;
    if (ownedCount <= 0) continue;
    const locations = getItemLocations(inventory, slot.itemId, name);
    const dynamicId = `ex-dynamic-${slot.itemId}`;
    results.push({
      id: dynamicId,
      itemId: slot.itemId,
      totemName: name,
      icon: slot.item.icon || '',
      trialName: `${name} Exchange`,
      mountName: 'Trial Mount Whistle',
      expansion: (slot.item.utility?.expansion as ExpansionName) || 'Dawntrail',
      patch: slot.item.utility?.patchVersion || 'EX',
      vendorNpc: 'Trial Token Vendor',
      vendorLocation: 'Endgame Hub',
      totemsNeededForMount: 99,
      ownedCount,
      locations,
      isMountObtained: false,
      isDynamicUnknown: true,
      sampleSlot: slot,
    });
  }

  return results;
}

// ============================================================================
// 1B. SAVAGE RAID BOOK WALLET SCANNER
// ============================================================================

export interface ScannedBookTurnInBadge {
  option: RaidTurnInOption;
  shortLabel: string;
  cost: number;
  owned: number;
  isReady: boolean;
  readyCount: number;
}

export interface ScannedSavageBookEntry {
  currency: RaidCurrencyDefinition;
  editionLabel: string;
  ownedCount: number;
  locations: LocationQuantity[];
  turnInBadges: ScannedBookTurnInBadge[];
  sampleSlot?: InventorySlot;
}

export interface ScannedSavageTierWallet {
  tier: RaidTierDefinition;
  books: ScannedSavageBookEntry[];
  totalBooksOwned: number;
  readyRedemptionCount: number;
}

function abbreviateTurnIn(opt: RaidTurnInOption): string {
  const g = opt.gearName.toLowerCase();
  if (opt.slotType === 'Weapon') return 'Weapon';
  if (opt.slotType === 'Body') return 'Body';
  if (opt.slotType === 'Legs') return 'Legs';
  if (opt.slotType === 'Accessory') return 'Accessory';
  if (opt.slotType === 'Head' || g.includes('head / hands / feet')) return 'H/H/F';
  if (g.includes('twine') && g.includes('solvent')) return 'Twine/Solvent';
  if (g.includes('twine') && g.includes('ester')) return 'Twine/Ester';
  if (g.includes('twine')) return 'Twine';
  if (g.includes('solvent') || g.includes('roborant')) return 'Solvent';
  if (g.includes('glaze') || g.includes('shine') || g.includes('polish')) return 'Glaze';
  return opt.slotType;
}

function extractBookEditionLabel(currencyName: string, index: number): string {
  if (/edition i\b|\bmythos i\b|v1\.0|page 1/i.test(currencyName)) return 'Floor 1';
  if (/edition ii\b|\bmythos ii\b|v2\.0|page 2/i.test(currencyName)) return 'Floor 2';
  if (/edition iii\b|\bmythos iii\b|v3\.0|page 3/i.test(currencyName)) return 'Floor 3';
  if (/edition iv\b|\bmythos iv\b|v4\.0|page 4/i.test(currencyName)) return 'Floor 4';
  if (/umbra|fulmination|genesis/i.test(currencyName)) return 'Floor 1';
  if (/litany|furor|inundation/i.test(currencyName)) return 'Floor 2';
  if (/anamorphosis|iconoclasm|awakening/i.test(currencyName)) return 'Floor 3';
  if (/eternity|refulgence|sepulture/i.test(currencyName)) return 'Floor 4';
  return `Book ${index + 1}`;
}

export function scanSavageBookWallet(inventory: InventorySlot[]): ScannedSavageTierWallet[] {
  const byIdCounts = new Map<number, number>();
  const byNameCounts = new Map<string, number>();
  const sampleSlotById = new Map<number, InventorySlot>();

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const qty = Number(slot.quantity) || 0;
    if (qty <= 0) continue;
    byIdCounts.set(slot.itemId, (byIdCounts.get(slot.itemId) || 0) + qty);
    const nKey = slot.item.name.trim().toLowerCase();
    byNameCounts.set(nKey, (byNameCounts.get(nKey) || 0) + qty);
    if (!sampleSlotById.has(slot.itemId)) {
      sampleSlotById.set(slot.itemId, slot);
    }
  }

  const wallets: ScannedSavageTierWallet[] = [];

  const sortedTiers = [...RAID_TIER_CATALOG].sort(
    (a, b) => EXPANSION_ORDER.indexOf(a.expansion) - EXPANSION_ORDER.indexOf(b.expansion)
  );

  for (const tier of sortedTiers) {
    const savageCurrencies = tier.currencies.filter((c) => c.mode === 'savage');
    if (savageCurrencies.length === 0) continue;

    let totalBooksOwned = 0;
    let readyRedemptionCount = 0;

    const books: ScannedSavageBookEntry[] = savageCurrencies.map((currency, idx) => {
      const ownedCount =
        byIdCounts.get(currency.itemId) ?? byNameCounts.get(currency.name.toLowerCase()) ?? 0;
      totalBooksOwned += ownedCount;
      const locations = ownedCount > 0 ? getItemLocations(inventory, currency.itemId, currency.name) : [];

      const turnInBadges: ScannedBookTurnInBadge[] = currency.turnIns.map((opt) => {
        const isReady = opt.costPerTurnIn > 0 && ownedCount >= opt.costPerTurnIn;
        const readyCount = opt.costPerTurnIn > 0 ? Math.floor(ownedCount / opt.costPerTurnIn) : 0;
        if (isReady) readyRedemptionCount += 1;
        return {
          option: opt,
          shortLabel: abbreviateTurnIn(opt),
          cost: opt.costPerTurnIn,
          owned: ownedCount,
          isReady,
          readyCount,
        };
      });

      return {
        currency,
        editionLabel: extractBookEditionLabel(currency.name, idx),
        ownedCount,
        locations,
        turnInBadges,
        sampleSlot: sampleSlotById.get(currency.itemId),
      };
    });

    wallets.push({
      tier,
      books,
      totalBooksOwned,
      readyRedemptionCount,
    });
  }

  return wallets;
}

// ============================================================================
// 2. CRAFTER & GATHERER RELIC TOOL MATRIX (11 DoH/DoL JOBS)
// ============================================================================

export interface DetectedDohDolTool {
  slot: InventorySlot;
  seriesId: DohDolRelicSeriesDefinition['id'];
  jobCode: string;
  step: number;
  locationLabel: string;
  info?: RelicToolInfo;
}

export function detectDohDolRelicTools(
  inventory: InventorySlot[]
): Record<string, Record<string, DetectedDohDolTool[]>> {
  const result: Record<string, Record<string, DetectedDohDolTool[]>> = {};

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const match = identifyRelicTool(slot.item.name);
    if (!match || match.isReplica) continue;

    const formattedLabel = formatSlotLocationLabel(slot);
    const locationLabel = formattedLabel.startsWith('Retainer: ')
      ? formattedLabel.slice('Retainer: '.length)
      : formattedLabel;

    if (!result[match.seriesId]) result[match.seriesId] = {};
    if (!result[match.seriesId][match.jobCode]) result[match.seriesId][match.jobCode] = [];
    result[match.seriesId][match.jobCode].push({
      slot,
      seriesId: match.seriesId,
      jobCode: match.jobCode,
      step: match.step,
      locationLabel,
      info: match,
    });
  }

  return result;
}

export function getEffectiveDohDolStep(
  series: DohDolRelicSeriesDefinition,
  jobCode: string,
  manualSteps: Record<string, Record<string, number>>,
  detectedBySeries: Record<string, Record<string, DetectedDohDolTool[]>>
): {
  effectiveStep: number;
  manualStep: number;
  detectedStep: number;
  detectedTools: DetectedDohDolTool[];
} {
  const detectedTools = detectedBySeries[series.id]?.[jobCode] || [];
  const detectedStep = detectedTools.reduce((max, t) => Math.max(max, t.step), 0);
  const rawManual = Number(manualSteps?.[series.id]?.[jobCode] ?? 0);
  const manualStep = Number.isFinite(rawManual) && rawManual > 0 ? Math.floor(rawManual) : 0;
  return {
    effectiveStep: Math.min(series.totalSteps, Math.max(detectedStep, manualStep)),
    manualStep: Math.min(series.totalSteps, manualStep),
    detectedStep,
    detectedTools,
  };
}

export function getOwnedInfoForDohDolReq(
  inventory: InventorySlot[],
  req: DohDolStepRequirement
): { ownedCount: number; locations: LocationQuantity[] } {
  const aggIds = req.aggregateItemIds ? new Set(req.aggregateItemIds) : null;
  const aggRegex = req.aggregateNameRegex ? new RegExp(req.aggregateNameRegex, 'i') : null;

  if (!aggIds && !aggRegex) {
    const locations = req.itemId > 0 ? getItemLocations(inventory, req.itemId, req.name) : [];
    const ownedCount = locations.reduce((sum, l) => sum + l.quantity, 0);
    return { ownedCount, locations };
  }

  let ownedCount = 0;
  const locMap = new Map<string, LocationQuantity>();
  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const qty = Number(slot.quantity) || 0;
    if (qty <= 0) continue;

    const matchesId = aggIds?.has(slot.itemId) || (req.itemId > 0 && slot.itemId === req.itemId);
    const matchesName = aggRegex ? aggRegex.test(slot.item.name.trim()) : false;
    if (!matchesId && !matchesName) continue;

    ownedCount += qty;
    const cleanRName = cleanRetainerDisplayName(slot.retainerName);
    const isRetainerEquipped = slot.location === 'retainer_equipped';
    const locKey = isRetainerEquipped
      ? `retainer_equipped_${cleanRName || slot.retainerId || 'unknown'}`
      : cleanRName
        ? `retainer_${cleanRName}`
        : slot.location;
    const baseLabel = formatSlotLocationLabel(slot);

    if (locMap.has(locKey)) {
      locMap.get(locKey)!.quantity += qty;
    } else {
      locMap.set(locKey, {
        location: slot.location,
        label: baseLabel,
        quantity: qty,
        isRetainer: !!cleanRName || slot.location.startsWith('retainer_'),
        retainerId: slot.retainerId,
        retainerName: cleanRName,
        containerLabel: slot.containerLabel,
        slotIndex: slot.slotIndex,
      });
    }
  }

  return { ownedCount, locations: Array.from(locMap.values()) };
}

// ============================================================================
// 3. ROLE-BASED RAID & TOMESTONE SET COMPLETION (7 ROLES)
// ============================================================================

export interface DetectedRoleGearPiece {
  slotKey: GearSlotTypeKey;
  inventorySlot: InventorySlot;
  itemName: string;
  locationLabel: string;
  isAugmented: boolean;
  isManual?: boolean;
}

export interface RoleSetProgress {
  role: RoleGearDefinition;
  ownedBySlot: Partial<Record<GearSlotTypeKey, DetectedRoleGearPiece>>;
  ownedCount: number;
  totalSlots: number;
  remainingTomestones: number;
  remainingBooks: { 1: number; 2: number; 3: number; 4: number };
}

export interface RoleGearMatrixSummary {
  tier: RoleGearTierDefinition;
  roles: RoleSetProgress[];
  // Deduplicated grand total across all 7 roles (5 armor slots x 7 + 4 accessory slots x 5 unique suffixes = 55)
  totalUniquePiecesOwned: number;
  totalUniquePiecesMax: number;
  totalRemainingTomestones: number;
  totalRemainingBooks: { 1: number; 2: number; 3: number; 4: number };
  ownedBooksInBag: { 1: number; 2: number; 3: number; 4: number };
}

function classifyGearSlotFromName(name: string): GearSlotTypeKey | null {
  const n = name.toLowerCase();
  if (/\bcoffer\b/i.test(n)) return null;
  if (/\b(earrings?|ear cuffs?)\b/i.test(n)) return 'ears';
  if (/\b(choker|necklace|gorget|ribbon)\b/i.test(n)) return 'neck';
  if (/\b(bracelets?|wristband|wristlet|bangle)\b/i.test(n)) return 'wrists';
  if (/\bring\b/i.test(n)) return 'ring';
  if (/\b(helm|hat|cap|hood|mask|halfmask|circlet|tricorne|bandana|beret|eyepatch|visor|coronet|crown|hairpin|turban|chapeau)\b/i.test(n)) {
    return 'head';
  }
  if (/\b(gloves|gauntlets|halfgloves|clawtips|mitts|bracers|vambraces|armguards|wristguards|dress gloves|fingerless)\b/i.test(n)) {
    return 'hands';
  }
  if (/\b(brais|trousers|chausses|gaskins|hose|sarouel|breeches|slacks|tights|bottoms|hakama|kecks|skirt|culottes|pantaloons|loincloth)\b/i.test(n)) {
    return 'legs';
  }
  if (/\b(greaves|boots|sabatons|shoes|sollerets|caligae|thighboots|sandals|slippers|moccasins|leggings)\b/i.test(n)) {
    return 'feet';
  }
  if (/\b(coat|jacket|cuirass|tunic|robe|bliaud|gilet|vest|surcoat|armor|armour|mail|doublet|brigandine|hauberk|corset|tabard|top|cloak|shirt|dress|jerkin|chiton|dalmatica|cape|bolero)\b/i.test(n)) {
    return 'body';
  }
  return null;
}

function extractRoleSuffix(name: string): string | null {
  const match = name.match(/\bof\s+(Fending|Maiming|Striking|Scouting|Aiming|Casting|Healing|Slaying)\b/i);
  if (!match) return null;
  const raw = match[1].toLowerCase();
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function scanRoleGearCompletion(
  inventory: InventorySlot[],
  tierId: RoleGearTierId,
  equippedItems: (GearItem | null | undefined)[] = []
): RoleGearMatrixSummary {
  const tier = ROLE_GEAR_TIERS.find((t) => t.id === tierId) || ROLE_GEAR_TIERS[0];

  // Track owned armor pieces by `${roleId}:${slotKey}` and accessories by `${accessorySuffix}:${slotKey}`
  const armorDetected = new Map<string, DetectedRoleGearPiece>();
  const accessoryDetected = new Map<string, DetectedRoleGearPiece>();

  const processGearCandidate = (slot: InventorySlot, itemName: string, locationLabel: string) => {
    const matchesTier = tier.prefixes.some((p) => itemName.toLowerCase().startsWith(p.toLowerCase()));
    if (!matchesTier) return;
    if (
      isRetiredOrUnobtainableItem(itemName, {
        category: slot.item?.category,
        uiCategory: slot.item?.uiCategory,
        itemLevel: slot.item?.itemLevel,
        equipSlotCategory: slot.item?.equipSlotCategory,
        unobtainable: slot.item?.unobtainable ?? slot.item?.utility?.unobtainable,
        retiredPatch: slot.item?.retiredPatch ?? slot.item?.utility?.retiredPatch,
      })
    ) {
      return;
    }

    const slotKey = classifyGearSlotFromName(itemName);
    const suffix = extractRoleSuffix(itemName);
    if (!slotKey || !suffix) return;

    const isAugmented = itemName.toLowerCase().startsWith('augmented ');
    const piece: DetectedRoleGearPiece = {
      slotKey,
      inventorySlot: slot,
      itemName,
      locationLabel,
      isAugmented,
    };

    const isAcc = slotKey === 'ears' || slotKey === 'neck' || slotKey === 'wrists' || slotKey === 'ring';
    if (isAcc) {
      const key = `${suffix}:${slotKey}`;
      const existing = accessoryDetected.get(key);
      if (!existing || (isAugmented && !existing.isAugmented)) {
        accessoryDetected.set(key, piece);
      }
    } else {
      const roleObj = SEVEN_GEAR_ROLES.find((r) => r.armorSuffix === suffix);
      if (!roleObj) return;
      const key = `${roleObj.id}:${slotKey}`;
      const existing = armorDetected.get(key);
      if (!existing || (isAugmented && !existing.isAugmented)) {
        armorDetected.set(key, piece);
      }
    }
  };

  for (const eq of equippedItems) {
    if (!eq || !eq.name) continue;
    const eqName = eq.name.trim();
    const numericId = eq.itemId || Number(eq.id) || 0;
    const eqSlot: InventorySlot = {
      id: `equipped-${eq.slot}-${numericId || eqName}`,
      itemId: numericId,
      location: 'equipped',
      quantity: 1,
      isHQ: Boolean(eq.isHQ),
      lastUpdated: new Date().toISOString(),
      item: {
        id: numericId,
        name: eqName,
        icon: eq.icon || '',
        itemLevel: eq.itemLevel || 1,
        equipLevel: eq.equipLevel,
        rarity: eq.rarity || 'rare',
        category: 'Gear & Glamour',
        description: eq.shortSummary || `Currently equipped in ${eq.slotLabel} slot.`,
        stackSize: 1,
        canBeHQ: false,
        utility: {
          expansion: 'Dawntrail',
          verdict: 'bis_gear',
          verdictLabel: 'Equipped Gear',
          verdictReason: `Currently equipped (${eq.slotLabel}).`,
          marketBoard: { isTradable: false, marketEstimateGil: 0, vendorSellPrice: 0 },
        },
      },
    };
    processGearCandidate(eqSlot, eqName, 'Equipped');
  }

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const itemName = slot.item.name.trim();
    const formattedLabel = formatSlotLocationLabel(slot);
    const locationLabel = formattedLabel.startsWith('Retainer: ')
      ? formattedLabel.slice('Retainer: '.length)
      : formattedLabel;
    processGearCandidate(slot, itemName, locationLabel);
  }

  const ownedBooksInBag = { 1: 0, 2: 0, 3: 0, 4: 0 };
  if (tier.savageBookIds) {
    for (const slot of inventory) {
      const qty = Number(slot?.quantity) || 0;
      if (qty <= 0) continue;
      if (slot.itemId === tier.savageBookIds[1]) ownedBooksInBag[1] += qty;
      if (slot.itemId === tier.savageBookIds[2]) ownedBooksInBag[2] += qty;
      if (slot.itemId === tier.savageBookIds[3]) ownedBooksInBag[3] += qty;
      if (slot.itemId === tier.savageBookIds[4]) ownedBooksInBag[4] += qty;
    }
  }

  // Track unique global armor/accessory keys for deduplicated grand totals
  const uniqueArmorKeys = new Set<string>();
  const uniqueAccKeys = new Set<string>();

  const roles: RoleSetProgress[] = SEVEN_GEAR_ROLES.map((role) => {
    const ownedBySlot: Partial<Record<GearSlotTypeKey, DetectedRoleGearPiece>> = {};
    let ownedCount = 0;
    let remainingTomestones = 0;
    const remainingBooks = { 1: 0, 2: 0, 3: 0, 4: 0 };

    for (const slotSpec of ROLE_GEAR_SLOTS) {
      const found = slotSpec.isAccessory
        ? accessoryDetected.get(`${role.accessorySuffix}:${slotSpec.slotKey}`)
        : armorDetected.get(`${role.id}:${slotSpec.slotKey}`);

      if (found) {
        ownedBySlot[slotSpec.slotKey] = found;
        ownedCount++;
        if (slotSpec.isAccessory) {
          uniqueAccKeys.add(`${role.accessorySuffix}:${slotSpec.slotKey}`);
        } else {
          uniqueArmorKeys.add(`${role.id}:${slotSpec.slotKey}`);
        }
      } else {
        remainingTomestones += slotSpec.tomeCost;
        if (slotSpec.savageBookEdition && slotSpec.savageBookCost) {
          remainingBooks[slotSpec.savageBookEdition] += slotSpec.savageBookCost;
        }
      }
    }

    return {
      role,
      ownedBySlot,
      ownedCount,
      totalSlots: ROLE_GEAR_SLOTS.length,
      remainingTomestones,
      remainingBooks,
    };
  });

  // Deduplicated grand totals across all 7 armor sets + 5 unique accessory categories
  let totalRemainingTomestones = 0;
  const totalRemainingBooks = { 1: 0, 2: 0, 3: 0, 4: 0 };

  for (const role of SEVEN_GEAR_ROLES) {
    for (const slotSpec of ROLE_GEAR_SLOTS.filter((s) => !s.isAccessory)) {
      if (!uniqueArmorKeys.has(`${role.id}:${slotSpec.slotKey}`)) {
        totalRemainingTomestones += slotSpec.tomeCost;
        if (slotSpec.savageBookEdition && slotSpec.savageBookCost) {
          totalRemainingBooks[slotSpec.savageBookEdition] += slotSpec.savageBookCost;
        }
      }
    }
  }

  const uniqueSuffixes: AccessorySuffixKey[] = ['Fending', 'Slaying', 'Aiming', 'Casting', 'Healing'];
  for (const suffix of uniqueSuffixes) {
    for (const slotSpec of ROLE_GEAR_SLOTS.filter((s) => s.isAccessory)) {
      if (!uniqueAccKeys.has(`${suffix}:${slotSpec.slotKey}`)) {
        totalRemainingTomestones += slotSpec.tomeCost;
        if (slotSpec.savageBookEdition && slotSpec.savageBookCost) {
          totalRemainingBooks[slotSpec.savageBookEdition] += slotSpec.savageBookCost;
        }
      }
    }
  }

  return {
    tier,
    roles,
    totalUniquePiecesOwned: uniqueArmorKeys.size + uniqueAccKeys.size,
    totalUniquePiecesMax: 7 * 5 + 5 * 4, // 55 unique items across all 7 roles
    totalRemainingTomestones,
    totalRemainingBooks,
    ownedBooksInBag,
  };
}

// ============================================================================
// 4. MSQ & SIDE QUEST DALAMUD RELAY BITMASK SYNC & TURN-IN DETECTION
// ============================================================================

export interface SyncedQuestState {
  characterKey: string;
  completedQuestIds: number[];
  updatedAt: number;
  characterName?: string;
  world?: string;
}

export function getQuestCharacterKey(characterName?: string, world?: string): string {
  const cleanName = String(characterName || '').trim().toLowerCase();
  const cleanWorld = String(world || '').trim().toLowerCase();
  if (!cleanName) return 'default';
  return cleanWorld ? `${cleanName}@${cleanWorld}` : cleanName;
}

export function loadSyncedQuestState(
  characterName?: string,
  world?: string
): SyncedQuestState {
  const characterKey = getQuestCharacterKey(characterName, world);
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_QUEST_SYNC_PREFIX}:${characterKey}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.completedQuestIds)) {
        const ids = Array.from(
          new Set<number>(
            parsed.completedQuestIds
              .map((n: unknown) => Number(n))
              .filter((n: number) => Number.isFinite(n) && n > 0)
          )
        ).sort((a, b) => a - b);
        return {
          characterKey,
          completedQuestIds: ids,
          updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
          characterName:
            typeof parsed.characterName === 'string' ? parsed.characterName : characterName,
          world: typeof parsed.world === 'string' ? parsed.world : world,
        };
      }
    }
  } catch (e) {
    console.error('Failed to load synced quest state:', e);
  }
  return {
    characterKey,
    completedQuestIds: [],
    updatedAt: 0,
    characterName,
    world,
  };
}

export function saveSyncedQuestState(state: SyncedQuestState): void {
  try {
    const key = state.characterKey || getQuestCharacterKey(state.characterName, state.world);
    localStorage.setItem(
      `${STORAGE_KEY_QUEST_SYNC_PREFIX}:${key}`,
      JSON.stringify({
        characterKey: key,
        completedQuestIds: state.completedQuestIds,
        updatedAt: state.updatedAt || Date.now(),
        characterName: state.characterName,
        world: state.world,
      })
    );
  } catch (e) {
    console.error('Failed to save synced quest state:', e);
  }
}

export function extractCompletedQuestIdsFromPayload(payloadData: any): {
  questIds: number[];
  hasQuestPayload: boolean;
} {
  if (!payloadData || typeof payloadData !== 'object') {
    return { questIds: [], hasQuestPayload: false };
  }

  const rawArray =
    payloadData.completedQuestIds ??
    payloadData.CompletedQuestIds ??
    payloadData.questIds ??
    payloadData.QuestIds ??
    payloadData.unlockedQuestIds ??
    payloadData.UnlockedQuestIds ??
    payloadData.data?.completedQuestIds ??
    payloadData.data?.CompletedQuestIds ??
    payloadData.data?.questIds ??
    payloadData.data?.QuestIds;

  if (Array.isArray(rawArray)) {
    const questIds = Array.from(
      new Set<number>(
        rawArray
          .map((id: unknown) => Math.floor(Number(id)))
          .filter((id: number) => Number.isFinite(id) && id > 0)
      )
    ).sort((a, b) => a - b);
    return { questIds, hasQuestPayload: true };
  }

  // Optional hex bitmask support (offset 65536 = bit 0, LSB-first per byte)
  const rawBitmaskHex =
    payloadData.completedQuestBitmaskHex ??
    payloadData.questBitmaskHex ??
    payloadData.data?.completedQuestBitmaskHex ??
    payloadData.data?.questBitmaskHex;

  if (typeof rawBitmaskHex === 'string' && rawBitmaskHex.trim().length > 0) {
    const cleanHex = rawBitmaskHex.trim().replace(/^0x/i, '');
    const ids: number[] = [];
    for (let byteIdx = 0; byteIdx * 2 + 1 < cleanHex.length; byteIdx++) {
      const byteVal = parseInt(cleanHex.slice(byteIdx * 2, byteIdx * 2 + 2), 16);
      if (!Number.isFinite(byteVal) || byteVal === 0) continue;
      for (let bit = 0; bit < 8; bit++) {
        if ((byteVal & (1 << bit)) !== 0) {
          ids.push(65536 + byteIdx * 8 + bit);
        }
      }
    }
    return { questIds: ids, hasQuestPayload: true };
  }

  return { questIds: [], hasQuestPayload: false };
}

export interface DetectedQuestTurnInMatch {
  reqItem: QuestRequiredItem;
  ownedQty: number;
  locations: LocationQuantity[];
  sampleSlot: InventorySlot;
}

export function detectQuestTurnInItemsInInventory(
  inventory: InventorySlot[],
  quests: QuestCatalogEntry[],
  completedQuestSet: Set<number>
): Map<number, DetectedQuestTurnInMatch[]> {
  const result = new Map<number, DetectedQuestTurnInMatch[]>();
  if (!inventory || inventory.length === 0 || !quests || quests.length === 0) {
    return result;
  }

  const slotsByItemId = new Map<number, InventorySlot[]>();
  const slotsByName = new Map<string, InventorySlot[]>();

  for (const slot of inventory) {
    if (!slot || !slot.item?.name) continue;
    const qty = Number(slot.quantity) || 0;
    if (qty <= 0) continue;
    const cleanId = slot.itemId > 1000000 ? slot.itemId % 1000000 : slot.itemId;
    if (cleanId > 0) {
      const list = slotsByItemId.get(cleanId);
      if (list) list.push(slot);
      else slotsByItemId.set(cleanId, [slot]);
    }
    const nKey = slot.item.name.trim().toLowerCase();
    if (nKey) {
      const list = slotsByName.get(nKey);
      if (list) list.push(slot);
      else slotsByName.set(nKey, [slot]);
    }
  }

  const buildLocationsFromSlots = (slots: InventorySlot[]): {
    ownedQty: number;
    locations: LocationQuantity[];
  } => {
    let ownedQty = 0;
    const locMap = new Map<string, LocationQuantity>();
    for (const slot of slots) {
      const qty = Number(slot.quantity) || 0;
      if (qty <= 0) continue;
      ownedQty += qty;
      const cleanRName = cleanRetainerDisplayName(slot.retainerName);
      const isRetainerEquipped = slot.location === 'retainer_equipped';
      const locKey = isRetainerEquipped
        ? `retainer_equipped_${cleanRName || slot.retainerId || 'unknown'}`
        : cleanRName
          ? `retainer_${cleanRName}`
          : slot.location;
      const existing = locMap.get(locKey);
      if (existing) {
        existing.quantity += qty;
      } else {
        locMap.set(locKey, {
          location: slot.location,
          label: formatSlotLocationLabel(slot),
          quantity: qty,
          isRetainer: Boolean(cleanRName) || slot.location.startsWith('retainer_'),
          retainerId: slot.retainerId,
          retainerName: cleanRName,
          containerLabel: slot.containerLabel,
          slotIndex: slot.slotIndex,
        });
      }
    }
    return { ownedQty, locations: Array.from(locMap.values()) };
  };

  for (const quest of quests) {
    if (completedQuestSet.has(quest.id)) continue;
    if (!quest.reqItems || quest.reqItems.length === 0) continue;

    const matches: DetectedQuestTurnInMatch[] = [];
    for (const reqItem of quest.reqItems) {
      const byId = reqItem.itemId > 0 ? slotsByItemId.get(reqItem.itemId) : undefined;
      const byName =
        !byId && reqItem.name ? slotsByName.get(reqItem.name.trim().toLowerCase()) : undefined;
      const matchedSlots = byId || byName;
      if (!matchedSlots || matchedSlots.length === 0) continue;

      const { ownedQty, locations } = buildLocationsFromSlots(matchedSlots);
      if (ownedQty <= 0) continue;

      matches.push({
        reqItem,
        ownedQty,
        locations,
        sampleSlot: matchedSlots[0],
      });
    }

    if (matches.length > 0) {
      result.set(quest.id, matches);
    }
  }

  return result;
}

