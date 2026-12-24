import { InventorySlot } from '../types/ffxiv';
import { CurrencyExchangeItem } from '../data/currencyCheatSheetData';

export const SYNCED_CURRENCIES_STORAGE_KEY = 'ffxiv_synced_currencies_v1';

export type SyncedCurrencyBalances = Record<string, number>;

export interface CurrencyWalletDef {
  key: string;
  itemId: number;
  label: string;
  shortLabel: string;
  cap: number;
  group: 'tomestones' | 'combat_hunt' | 'pvp_saucer' | 'scrips' | 'allied_societies' | 'field_operations' | 'lifestyle';
  icon: string;
}

const xivapiIcon = (folder: string, file: string) =>
  `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${file}_hr1.tex`)}&format=png`;

export const CURRENCY_WALLET_DEFINITIONS: CurrencyWalletDef[] = [
  // Tomestones
  { key: 'mnemonics', itemId: 49, label: 'Allagan Tomestones of Mnemonics', shortLabel: 'Mnemonics', cap: 2000, group: 'tomestones', icon: xivapiIcon('065000', '065137') },
  { key: 'mathematics', itemId: 48, label: 'Allagan Tomestones of Mathematics', shortLabel: 'Mathematics', cap: 2000, group: 'tomestones', icon: xivapiIcon('065000', '065122') },
  { key: 'poetics', itemId: 28, label: 'Allagan Tomestones of Poetics', shortLabel: 'Poetics', cap: 2000, group: 'tomestones', icon: xivapiIcon('065000', '065023') },
  // FATE & Hunt
  { key: 'bicolor_gemstones', itemId: 26807, label: 'Bicolor Gemstones', shortLabel: 'Gemstones', cap: 1500, group: 'combat_hunt', icon: xivapiIcon('065000', '065071') },
  { key: 'sacks_of_nuts', itemId: 26533, label: 'Sacks of Nuts', shortLabel: 'Nuts', cap: 4000, group: 'combat_hunt', icon: xivapiIcon('065000', '065068') },
  { key: 'centurio_seals', itemId: 10307, label: 'Centurio Seals', shortLabel: 'Centurio Seals', cap: 4000, group: 'combat_hunt', icon: xivapiIcon('065000', '065034') },
  { key: 'allied_seals', itemId: 27, label: 'Allied Seals', shortLabel: 'Allied Seals', cap: 4000, group: 'combat_hunt', icon: xivapiIcon('065000', '065024') },
  { key: 'gc_seals', itemId: 20, label: 'Grand Company Seals', shortLabel: 'GC Seals', cap: 90000, group: 'combat_hunt', icon: xivapiIcon('065000', '065004') },
  // PvP & Gold Saucer
  { key: 'wolf_marks', itemId: 25, label: 'Wolf Marks', shortLabel: 'Wolf Marks', cap: 20000, group: 'pvp_saucer', icon: xivapiIcon('065000', '065014') },
  { key: 'trophy_crystals', itemId: 36656, label: 'Trophy Crystals', shortLabel: 'Trophy Crystals', cap: 20000, group: 'pvp_saucer', icon: xivapiIcon('065000', '065090') },
  { key: 'mgp', itemId: 29, label: 'Manderville Gold Saucer Points', shortLabel: 'MGP', cap: 9999999, group: 'pvp_saucer', icon: xivapiIcon('065000', '065025') },
  // Crafter & Gatherer Scrips
  { key: 'orange_crafter_scrips', itemId: 41784, label: "Orange Crafters' Scrips", shortLabel: 'Orange Crafter Scrips', cap: 4000, group: 'scrips', icon: xivapiIcon('065000', '065110') },
  { key: 'purple_crafter_scrips', itemId: 33913, label: "Purple Crafters' Scrips", shortLabel: 'Purple Crafter Scrips', cap: 4000, group: 'scrips', icon: xivapiIcon('065000', '065088') },
  { key: 'orange_gatherer_scrips', itemId: 41785, label: "Orange Gatherers' Scrips", shortLabel: 'Orange Gatherer Scrips', cap: 4000, group: 'scrips', icon: xivapiIcon('065000', '065109') },
  { key: 'purple_gatherer_scrips', itemId: 33914, label: "Purple Gatherers' Scrips", shortLabel: 'Purple Gatherer Scrips', cap: 4000, group: 'scrips', icon: xivapiIcon('065000', '065087') },
  // Allied Society Currencies
  { key: 'pelu_pelplume', itemId: 44472, label: 'Pelu Pelplumes (Pelupelu)', shortLabel: 'Pelu Pelplume', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065111') },
  { key: 'yok_huy_ward', itemId: 46178, label: 'Yok Huy Wards (Yok Huy)', shortLabel: 'Yok Huy Ward', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065132') },
  { key: 'mamool_ja_nanook', itemId: 48084, label: 'Mamool Ja Nanooks (Mamool Ja)', shortLabel: 'Mamool Ja Nanook', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065116') },
  { key: 'arkasodara_pana', itemId: 36657, label: 'Arkasodara Pana', shortLabel: 'Arkasodara Pana', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065091') },
  { key: 'omicron_omnitoken', itemId: 37854, label: 'Omicron Omnitoken', shortLabel: 'Omicron Omnitoken', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065095') },
  { key: 'loporrit_carat', itemId: 38952, label: 'Loporrit Carat', shortLabel: 'Loporrit Carat', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065100') },
  { key: 'fae_fancy', itemId: 28186, label: 'Fae Fancy (Pixies)', shortLabel: 'Fae Fancy', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065074') },
  { key: 'qitari_compliment', itemId: 28187, label: 'Qitari Compliment', shortLabel: 'Qitari Compliment', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065077') },
  { key: 'hammered_frogment', itemId: 28188, label: 'Hammered Frogment (Dwarves)', shortLabel: 'Hammered Frogment', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065080') },
  { key: 'kojin_sango', itemId: 21081, label: 'Kojin Sango', shortLabel: 'Kojin Sango', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065058') },
  { key: 'ananta_dreamstaff', itemId: 21935, label: 'Ananta Dreamstaff', shortLabel: 'Ananta Dreamstaff', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065061') },
  { key: 'namazu_koban', itemId: 22525, label: 'Namazu Koban', shortLabel: 'Namazu Koban', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065064') },
  { key: 'vanu_whitebone', itemId: 21074, label: 'Vanu Whitebone', shortLabel: 'Vanu Whitebone', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065055') },
  { key: 'black_copper_gil', itemId: 21079, label: 'Black Copper Gil (Vath)', shortLabel: 'Black Copper Gil', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065056') },
  { key: 'carved_kupo_nut', itemId: 21080, label: 'Carved Kupo Nut (Moogles)', shortLabel: 'Carved Kupo Nut', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065057') },
  { key: 'ixali_oaknot', itemId: 21073, label: 'Ixali Oaknot', shortLabel: 'Ixali Oaknot', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065054') },
  { key: 'sylphic_goldleaf', itemId: 21075, label: 'Sylphic Goldleaf', shortLabel: 'Sylphic Goldleaf', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065051') },
  { key: 'steel_amaljok', itemId: 21076, label: "Steel Amalj'ok", shortLabel: "Steel Amalj'ok", cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065050') },
  { key: 'rainbowtide_psashp', itemId: 21077, label: 'Rainbowtide Psashp (Sahagin)', shortLabel: 'Rainbowtide Psashp', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065053') },
  { key: 'titan_cobaltpiece', itemId: 21078, label: 'Titan Cobaltpiece (Kobolds)', shortLabel: 'Titan Cobaltpiece', cap: 999, group: 'allied_societies', icon: xivapiIcon('065000', '065052') },
  // Field Operations Currencies
  { key: 'bozjan_cluster', itemId: 31135, label: 'Bozjan Cluster', shortLabel: 'Bozjan Cluster', cap: 99, group: 'field_operations', icon: xivapiIcon('065000', '065082') },
  // Lifestyle Progression Currencies (Island Sanctuary & Cosmic Exploration)
  { key: 'seafarers_cowrie', itemId: 37549, label: "Seafarer's Cowrie", shortLabel: "Seafarer's Cowries", cap: 9999999, group: 'lifestyle', icon: xivapiIcon('065000', '065096') },
  { key: 'cosmocredit', itemId: 45690, label: 'Cosmocredit', shortLabel: 'Cosmocredits', cap: 10000, group: 'lifestyle', icon: xivapiIcon('065000', '065112') },
  { key: 'lunar_credit', itemId: 45691, label: 'Lunar Credit', shortLabel: 'Lunar Credits', cap: 10000, group: 'lifestyle', icon: xivapiIcon('065000', '065126') },
];

export const DEFAULT_RAID_TOTEM_ICON = xivapiIcon('026000', '026663'); // Resilient Totem

export const CATEGORY_PRIMARY_WALLET_KEYS: Record<string, string[]> = {
  tomestones_mnemonics: ['mnemonics'],
  tomestones_mathematics: ['mathematics'],
  tomestones_poetics: ['poetics'],
  bicolor_gemstones: ['bicolor_gemstones'],
  hunt_seals: ['sacks_of_nuts', 'centurio_seals', 'allied_seals'],
  grand_company_seals: ['gc_seals'],
  crafter_gatherer_scrips: [
    'orange_crafter_scrips',
    'purple_crafter_scrips',
    'orange_gatherer_scrips',
    'purple_gatherer_scrips',
  ],
  pvp_marks: ['trophy_crystals', 'wolf_marks'],
  mgp: ['mgp'],
  allied_societies: CURRENCY_WALLET_DEFINITIONS.filter((d) => d.group === 'allied_societies').map(
    (d) => d.key
  ),
};

const CURRENCY_ID_TO_KEY = new Map<number, string>(
  CURRENCY_WALLET_DEFINITIONS.map((def) => [def.itemId, def.key])
);

const CURRENCY_KEY_SET = new Set<string>(CURRENCY_WALLET_DEFINITIONS.map((def) => def.key));

export const CURRENCY_DEF_BY_KEY = new Map<string, CurrencyWalletDef>(
  CURRENCY_WALLET_DEFINITIONS.map((def) => [def.key, def])
);

export const CURRENCY_DEF_BY_ID = new Map<number, CurrencyWalletDef>(
  CURRENCY_WALLET_DEFINITIONS.map((def) => [def.itemId, def])
);

const NORMALIZED_COMPACT_KEY_MAP = new Map<string, string>();
for (const def of CURRENCY_WALLET_DEFINITIONS) {
  NORMALIZED_COMPACT_KEY_MAP.set(def.key.replace(/[^a-z0-9]/g, ''), def.key);
  NORMALIZED_COMPACT_KEY_MAP.set(def.shortLabel.toLowerCase().replace(/[^a-z0-9]/g, ''), def.key);
  const labelCompact = def.label.replace(/\s*\([^)]*\)/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  NORMALIZED_COMPACT_KEY_MAP.set(labelCompact, def.key);
}

export function loadSyncedCurrencies(): SyncedCurrencyBalances {
  try {
    const raw = localStorage.getItem(SYNCED_CURRENCIES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const cleaned: SyncedCurrencyBalances = {};
    for (const [k, v] of Object.entries(parsed)) {
      const n = Number(v);
      if (!isNaN(n) && n >= 0 && CURRENCY_KEY_SET.has(k)) {
        cleaned[k] = Math.floor(n);
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

export function saveSyncedCurrencies(balances: SyncedCurrencyBalances): void {
  try {
    localStorage.setItem(SYNCED_CURRENCIES_STORAGE_KEY, JSON.stringify(balances));
  } catch {
    // ignore storage errors
  }
}

export function extractCurrenciesFromRelayPayload(payloadData: any): SyncedCurrencyBalances {
  const result: SyncedCurrencyBalances = {};
  if (!payloadData || typeof payloadData !== 'object') return result;

  const normalizeKey = (rawKey: string): string | null => {
    const k = rawKey.trim().toLowerCase();
    if (CURRENCY_KEY_SET.has(k)) return k;
    const numericId = Number(k);
    if (!isNaN(numericId) && CURRENCY_ID_TO_KEY.has(numericId)) {
      return CURRENCY_ID_TO_KEY.get(numericId)!;
    }
    if (k === 'poetics' || k.includes('poetic')) return 'poetics';
    if (k === 'mnemonics' || k.includes('mnemonic')) return 'mnemonics';
    if (k === 'mathematics' || k.includes('mathematic')) return 'mathematics';
    if (k === 'mgp' || k.includes('gold saucer')) return 'mgp';
    if (k === 'wolfmarks' || k === 'wolf_marks' || k.includes('wolf mark')) return 'wolf_marks';
    if (k === 'trophycrystals' || k === 'trophy_crystals' || k.includes('trophy crystal')) return 'trophy_crystals';
    if (k === 'bicolorgemstones' || k === 'bicolor_gemstones' || k === 'gemstones' || k.includes('bicolor gemstone')) return 'bicolor_gemstones';
    if (k === 'sacksofnuts' || k === 'sacks_of_nuts' || k === 'nuts' || k.includes('sack of nuts') || k.includes('sacks of nuts')) return 'sacks_of_nuts';
    if (k === 'centurioseals' || k === 'centurio_seals' || k.includes('centurio seal')) return 'centurio_seals';
    if (k === 'alliedseals' || k === 'allied_seals' || k.includes('allied seal')) return 'allied_seals';
    if (
      k === '20' ||
      k === '21' ||
      k === '22' ||
      k === 'gc_seals' ||
      k === 'gcseals' ||
      k === 'companyseal' ||
      k === 'companyseals' ||
      k.includes('company seal') ||
      k.includes('gc seal') ||
      k.includes('storm seal') ||
      k.includes('serpent seal') ||
      k.includes('flame seal')
    ) {
      return 'gc_seals';
    }
    if (k === 'orangecrafterscrips' || k === 'orangecraftersscrips' || k === 'orange_crafter_scrips' || (k.includes('orange') && k.includes('crafter'))) return 'orange_crafter_scrips';
    if (k === 'purplecrafterscrips' || k === 'purplecraftersscrips' || k === 'purple_crafter_scrips' || (k.includes('purple') && k.includes('crafter'))) return 'purple_crafter_scrips';
    if (k === 'orangegathererscrips' || k === 'orangegatherersscrips' || k === 'orange_gatherer_scrips' || (k.includes('orange') && k.includes('gatherer'))) return 'orange_gatherer_scrips';
    if (k === 'purplegathererscrips' || k === 'purplegatherersscrips' || k === 'purple_gatherer_scrips' || (k.includes('purple') && k.includes('gatherer'))) return 'purple_gatherer_scrips';
    if (k === 'bozjancluster' || k === 'bozjan_cluster' || k.includes('bozjan cluster')) return 'bozjan_cluster';
    if (k === '37549' || k === 'seafarers_cowrie' || k === 'seafarer_cowrie' || k.includes("seafarer's cowrie") || k.includes('seafarer cowrie')) return 'seafarers_cowrie';
    if (k === '45690' || k === 'cosmocredit' || k === 'cosmocredits' || k.includes('cosmocredit')) return 'cosmocredit';
    if (k === '45691' || k === 'lunar_credit' || k === 'lunar_credits' || k.includes('lunar credit')) return 'lunar_credit';

    const compact = k.replace(/[^a-z0-9]/g, '');
    if (NORMALIZED_COMPACT_KEY_MAP.has(compact)) {
      return NORMALIZED_COMPACT_KEY_MAP.get(compact)!;
    }
    if (compact.endsWith('s') && NORMALIZED_COMPACT_KEY_MAP.has(compact.slice(0, -1))) {
      return NORMALIZED_COMPACT_KEY_MAP.get(compact.slice(0, -1))!;
    }
    return null;
  };

  const ingestDict = (obj: unknown) => {
    if (!obj || typeof obj !== 'object') return;
    for (const [rawKey, rawVal] of Object.entries(obj as Record<string, unknown>)) {
      const n = Number(rawVal);
      if (isNaN(n) || n < 0) continue;
      const mapped = normalizeKey(rawKey);
      if (mapped) {
        const val = Math.floor(n);
        result[mapped] = mapped === 'gc_seals' ? Math.max(result[mapped] || 0, val) : val;
      }
    }
  };

  const scanContainer = (node: any) => {
    if (!node || typeof node !== 'object') return;
    ingestDict(node.currencies);
    ingestDict(node.Currencies);
    ingestDict(node.currenciesById);
    ingestDict(node.CurrenciesById);
    ingestDict(node.currency);
    ingestDict(node.Currency);
  };

  scanContainer(payloadData);
  if (payloadData.data) scanContainer(payloadData.data);
  if (payloadData.payload) scanContainer(payloadData.payload);

  return result;
}

export interface InventoryTokenLookup {
  byId: Map<number, number>;
  byName: Map<string, number>;
}

export function buildInventoryTokenLookup(inventory: InventorySlot[]): InventoryTokenLookup {
  const byId = new Map<number, number>();
  const byName = new Map<string, number>();

  for (const slot of inventory) {
    if (!slot || slot.quantity <= 0) continue;
    const qty = Number(slot.quantity) || 0;
    if (qty <= 0) continue;
    if (slot.itemId > 0) {
      byId.set(slot.itemId, (byId.get(slot.itemId) || 0) + qty);
    }
    const nameLower = slot.item?.name?.trim().toLowerCase();
    if (nameLower) {
      byName.set(nameLower, (byName.get(nameLower) || 0) + qty);
    }
  }

  return { byId, byName };
}

export interface LiveCurrencyBalanceMap {
  walletBalances: Record<string, number | null>;
  tokenLookup: InventoryTokenLookup;
}

export function buildLiveCurrencyBalanceMap(
  syncedCurrencies: SyncedCurrencyBalances,
  tokenLookup: InventoryTokenLookup
): LiveCurrencyBalanceMap {
  const walletBalances: Record<string, number | null> = {};

  for (const def of CURRENCY_WALLET_DEFINITIONS) {
    const syncedVal = syncedCurrencies[def.key];
    const hasSynced = typeof syncedVal === 'number' && !isNaN(syncedVal);
    const bagById =
      def.key === 'gc_seals'
        ? Math.max(
            tokenLookup.byId.get(20) || 0,
            tokenLookup.byId.get(21) || 0,
            tokenLookup.byId.get(22) || 0
          )
        : tokenLookup.byId.get(def.itemId) || 0;
    const shortLower = def.shortLabel.toLowerCase();
    const labelClean = def.label.replace(/\s*\([^)]*\)/g, '').toLowerCase();
    const singularLabel = labelClean.endsWith('s') ? labelClean.slice(0, -1) : labelClean;
    const bagByName = Math.max(
      tokenLookup.byName.get(shortLower) || 0,
      tokenLookup.byName.get(labelClean) || 0,
      tokenLookup.byName.get(singularLabel) || 0
    );
    const bagVal = Math.max(bagById, bagByName);

    if (bagVal > 0) {
      walletBalances[def.key] = Math.max(hasSynced ? syncedVal : 0, bagVal);
    } else if (hasSynced) {
      walletBalances[def.key] = syncedVal;
    } else {
      walletBalances[def.key] = null;
    }
  }

  return { walletBalances, tokenLookup };
}

export function resolveWalletKeyForExchangeItem(
  item: CurrencyExchangeItem,
  balanceMap?: LiveCurrencyBalanceMap
): string | null {
  const unitLower = item.currencyUnit.trim().toLowerCase();
  const nameLower = item.currencyName.trim().toLowerCase();

  if (unitLower === 'mnemonics' || nameLower.includes('mnemonics')) return 'mnemonics';
  if (unitLower === 'mathematics' || nameLower.includes('mathematics')) return 'mathematics';
  if (unitLower === 'poetics' || nameLower.includes('poetics')) return 'poetics';
  if (unitLower === 'mgp' || nameLower === 'mgp') return 'mgp';
  if (unitLower === 'wolf marks' || nameLower.includes('wolf mark')) return 'wolf_marks';
  if (unitLower === 'trophy crystals' || nameLower.includes('trophy crystal')) return 'trophy_crystals';
  if (unitLower === 'gemstones' || nameLower.includes('bicolor gemstone')) return 'bicolor_gemstones';
  if (unitLower === 'nuts' || nameLower.includes('sack of nuts') || nameLower.includes('sacks of nuts')) return 'sacks_of_nuts';
  if (unitLower === 'centurio seals' || nameLower.includes('centurio seal')) return 'centurio_seals';
  if (unitLower === 'allied seals' || nameLower.includes('allied seal')) return 'allied_seals';
  if (unitLower === 'gc seals' || nameLower.includes('company seal') || nameLower.includes('gc seal')) return 'gc_seals';

  // Scrips (handle combined "Purple Crafter / Gatherer Scrip" or generic "Purple Scrip")
  if (nameLower.includes('orange') && nameLower.includes('crafter')) return 'orange_crafter_scrips';
  if (nameLower.includes('orange') && nameLower.includes('gatherer')) return 'orange_gatherer_scrips';
  if (nameLower.includes('purple') && nameLower.includes('crafter') && !nameLower.includes('gatherer')) return 'purple_crafter_scrips';
  if (nameLower.includes('purple') && nameLower.includes('gatherer') && !nameLower.includes('crafter')) return 'purple_gatherer_scrips';
  if (unitLower === 'orange scrips') {
    return item.name.toLowerCase().includes('gather') ? 'orange_gatherer_scrips' : 'orange_crafter_scrips';
  }
  if (unitLower === 'purple scrips') {
    if (item.name.toLowerCase().includes('gather')) return 'purple_gatherer_scrips';
    if (item.name.toLowerCase().includes('craft')) return 'purple_crafter_scrips';
    if (balanceMap) {
      const cBal = balanceMap.walletBalances.purple_crafter_scrips ?? -1;
      const gBal = balanceMap.walletBalances.purple_gatherer_scrips ?? -1;
      if (gBal > cBal) return 'purple_gatherer_scrips';
    }
    return 'purple_crafter_scrips';
  }

  // Allied Society Currencies
  for (const def of CURRENCY_WALLET_DEFINITIONS) {
    if (def.group !== 'allied_societies') continue;
    const defShort = def.shortLabel.toLowerCase();
    if (unitLower === defShort || nameLower.includes(defShort)) {
      return def.key;
    }
  }

  return null;
}

export function resolveCurrencyIconForItem(
  item: CurrencyExchangeItem,
  resolvedTokenIcons?: Record<number, string>
): { itemId?: number; iconUrl: string } {
  const walletKey = resolveWalletKeyForExchangeItem(item);
  if (walletKey) {
    const def = CURRENCY_DEF_BY_KEY.get(walletKey);
    if (def) {
      return { itemId: def.itemId, iconUrl: def.icon };
    }
  }
  if (item.currencyTokenId && item.currencyTokenId > 0) {
    const defById = CURRENCY_DEF_BY_ID.get(item.currencyTokenId);
    if (defById) {
      return { itemId: defById.itemId, iconUrl: defById.icon };
    }
    const dynamicIcon = resolvedTokenIcons?.[item.currencyTokenId] || item.currencyIcon || '';
    return { itemId: item.currencyTokenId, iconUrl: dynamicIcon || DEFAULT_RAID_TOTEM_ICON };
  }
  return { iconUrl: DEFAULT_RAID_TOTEM_ICON };
}

export function resolveCategoryCurrencyIcon(categoryId: string): { itemId?: number; iconUrl: string } {
  const keys = CATEGORY_PRIMARY_WALLET_KEYS[categoryId];
  if (keys && keys.length > 0) {
    const def = CURRENCY_DEF_BY_KEY.get(keys[0]);
    if (def) {
      return { itemId: def.itemId, iconUrl: def.icon };
    }
  }
  return { itemId: 43540, iconUrl: DEFAULT_RAID_TOTEM_ICON };
}

export interface CurrencyAffordabilityResult {
  balance: number | null;
  hasKnownBalance: boolean;
  canAfford: boolean;
  deficit: number;
  walletKey: string | null;
  isInventoryToken: boolean;
  cap?: number;
}

export function evaluateCurrencyAffordability(
  item: CurrencyExchangeItem,
  syncedCurrencies: SyncedCurrencyBalances,
  tokenLookup: InventoryTokenLookup,
  precomputedBalanceMap?: LiveCurrencyBalanceMap
): CurrencyAffordabilityResult {
  const balanceMap = precomputedBalanceMap || buildLiveCurrencyBalanceMap(syncedCurrencies, tokenLookup);
  const walletKey = resolveWalletKeyForExchangeItem(item, balanceMap);

  // Special case: "Ty'aitya Whistle" costs 500 Turali Bicolor Gemstone Vouchers (50,000 gemstones equivalent)
  if (item.name === "Ty'aitya Whistle") {
    const voucherQty = balanceMap.tokenLookup.byName.get('turali bicolor gemstone voucher') || 0;
    const gemBalance = balanceMap.walletBalances.bicolor_gemstones;
    const effective =
      voucherQty > 0
        ? voucherQty * 100 + (typeof gemBalance === 'number' ? gemBalance : 0)
        : typeof gemBalance === 'number'
        ? gemBalance
        : null;
    if (effective !== null) {
      return {
        balance: effective,
        hasKnownBalance: true,
        canAfford: effective >= item.costQuantity,
        deficit: Math.max(0, item.costQuantity - effective),
        walletKey: 'bicolor_gemstones',
        isInventoryToken: false,
        cap: 1500,
      };
    }
  }

  if (walletKey) {
    const def = CURRENCY_DEF_BY_KEY.get(walletKey);
    const effective = balanceMap.walletBalances[walletKey] ?? null;

    return {
      balance: effective,
      hasKnownBalance: effective !== null,
      canAfford: effective !== null && effective >= item.costQuantity,
      deficit: effective !== null ? Math.max(0, item.costQuantity - effective) : item.costQuantity,
      walletKey,
      isInventoryToken: false,
      cap: def?.cap,
    };
  }

  // Physical token currency (Extreme Trial Totems, Raid Books/Manifestos, Holo-tokens)
  const tokenById =
    item.currencyTokenId && item.currencyTokenId > 0
      ? balanceMap.tokenLookup.byId.get(item.currencyTokenId) || 0
      : 0;
  const tokenByName =
    balanceMap.tokenLookup.byName.get(item.currencyName.trim().toLowerCase()) ||
    balanceMap.tokenLookup.byName.get(item.currencyUnit.trim().toLowerCase()) ||
    0;
  const physicalCount = Math.max(tokenById, tokenByName);

  return {
    balance: physicalCount,
    hasKnownBalance: true,
    canAfford: physicalCount >= item.costQuantity,
    deficit: Math.max(0, item.costQuantity - physicalCount),
    walletKey: null,
    isInventoryToken: true,
  };
}

