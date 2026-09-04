import { FFXIVItem, InventorySlot, ItemCategory, StorageLocation, VerdictType } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { apiFetch } from './apiConfig';
import { identifyRelicWeapon } from '../utils/relicWeaponData';

// Fast O(1) indexed lookup maps
const ffxivDbById = new Map<number, FFXIVItem>();
const ffxivDbByName = new Map<string, FFXIVItem>();

FFXIV_DATABASE.forEach((item) => {
  if (item && item.id) {
    ffxivDbById.set(item.id, item);
  }
  if (item && item.name) {
    ffxivDbByName.set(item.name.toLowerCase().trim(), item);
  }
});

// In-memory cache for resolved FFXIV items (prevents localStorage quota errors)
const itemMemoryCache = new Map<number, FFXIVItem>();

// Clean up any legacy localStorage cache keys to immediately free up browser storage
try {
  localStorage.removeItem('ffxiv_api_item_cache_v3');
  localStorage.removeItem('ffxiv_api_item_cache_v2');
  localStorage.removeItem('ffxiv_api_item_cache');
} catch {
  // Ignore
}

function getLocalCache(): Record<number, FFXIVItem> {
  const result: Record<number, FFXIVItem> = {};
  itemMemoryCache.forEach((val, key) => {
    result[key] = val;
  });
  return result;
}

function saveToLocalCache(item: FFXIVItem) {
  if (item && item.id && item.name && !item.name.startsWith('Item #')) {
    if (itemMemoryCache.size > 3000) {
      const firstKey = itemMemoryCache.keys().next().value;
      if (firstKey !== undefined) itemMemoryCache.delete(firstKey);
    }
    itemMemoryCache.set(item.id, item);
  }
}

// Smart heuristic icon guess based on item keywords for instant responsive UI before XIVAPI returns
export function getSmartIconFallback(name: string, itemId?: number): string {
  const n = name.toLowerCase();

  // Currencies and Scrips
  if (n.includes('nuts') || n.includes('scrip') || n.includes('voucher') || n.includes('poetics') || n.includes('causality') || n.includes('comedy') || n.includes('heliometry') || n.includes('aesthetics')) {
    return 'https://xivapi.com/i/065000/065089.png';
  }

  // Totems and Ex Trial tokens
  if (n.includes('totem') || n.includes('feather') || n.includes('wing') || n.includes('holosleeve') || n.includes('recording') || n.includes('puppet\'s coin') || n.includes('copied coin') || n.includes('breach coin')) {
    return 'https://xivapi.com/i/026000/026168.png';
  }

  // Potions and Alchemy
  if (n.includes('tincture') || n.includes('potion') || n.includes('draught') || n.includes('dissolvent') || n.includes('ether') || n.includes('elixir')) {
    return 'https://xivapi.com/i/020000/020501.png';
  }

  // Materia
  if (n.includes('materia')) {
    return 'https://xivapi.com/i/020000/020801.png';
  }

  // For all gear slots and custom items, return empty string so FFXIVItemIcon displays the crisp slot-accurate badge (HEAD, BOTTOMS, BOOTS, CLOAK, WEAPON, etc.)
  return '';
}

// Category mapping helper
export function mapItemUICategoryToAppCategory(categoryInput?: string | number, itemName?: string): ItemCategory {
  const n = (itemName || '').toLowerCase();

  // Explicit FFXIV Gear Role & Equipment Keywords
  const isGearByName =
    n.includes('of aiming') ||
    n.includes('of healing') ||
    n.includes('of fending') ||
    n.includes('of striking') ||
    n.includes('of maiming') ||
    n.includes('of scouting') ||
    n.includes('of casting') ||
    n.includes('of gathering') ||
    n.includes('of crafting') ||
    n.includes('yorha') ||
    n.includes('cloak') ||
    n.includes('jacket') ||
    n.includes('bottoms') ||
    n.includes('thighboots') ||
    n.includes('halfgloves') ||
    n.includes('halfmask') ||
    n.includes('halfrobe') ||
    n.includes('breeches') ||
    n.includes('trousers') ||
    n.includes('cuirass') ||
    n.includes('sollerets') ||
    n.includes('sabotons') ||
    n.includes('gauntlets') ||
    n.includes('bracers') ||
    n.includes('vambraces') ||
    n.includes('greaves') ||
    n.includes('chiton') ||
    n.includes('dalmatica') ||
    n.includes('doublet') ||
    n.includes('gambeson') ||
    n.includes('surcoat') ||
    n.includes('chapeau') ||
    n.includes('coronet') ||
    n.includes('bustier') ||
    n.includes('subligar') ||
    n.includes('sarouel') ||
    n.includes('culottes') ||
    n.includes('sarong') ||
    n.includes('chausses') ||
    n.includes('tights') ||
    n.includes('caligae') ||
    n.includes('slippers') ||
    n.includes('boots') ||
    n.includes('shoes') ||
    n.includes('gloves') ||
    n.includes('headgear') ||
    n.includes('headwear') ||
    n.includes('helm') ||
    n.includes('helmet') ||
    n.includes('circlet') ||
    n.includes('beret') ||
    n.includes('hood') ||
    n.includes('mask') ||
    n.includes('eyepatch') ||
    n.includes('goggles') ||
    n.includes('monocle') ||
    n.includes('spectacles') ||
    n.includes('coif') ||
    n.includes('casque') ||
    n.includes('armet') ||
    n.includes('sallet') ||
    n.includes('barbut') ||
    n.includes('kabuto') ||
    n.includes('turban') ||
    n.includes('headdress') ||
    n.includes('visor') ||
    n.includes('visage') ||
    n.includes('veil') ||
    n.includes('bandana') ||
    n.includes('hairpin') ||
    n.includes('ribbon') ||
    n.includes('tiara') ||
    n.includes('crown') ||
    n.includes('diadem') ||
    n.includes('faceguard') ||
    n.includes('blindfold') ||
    n.includes('hat') ||
    n.includes('cap') ||
    n.includes('chapeau') ||
    n.includes('bonnet') ||
    n.includes('mitre') ||
    n.includes('coronet') ||
    n.includes('crest') ||
    n.includes('horns') ||
    n.includes('ears') ||
    n.includes('hairband') ||
    n.includes('snood') ||
    n.includes('fascinator') ||
    n.includes('wreath') ||
    n.includes('laurel') ||
    n.includes('cowl') ||
    n.includes('capeline') ||
    n.includes('fedora') ||
    n.includes('trilby') ||
    n.includes('pelt') ||
    n.includes('guise') ||
    n.includes('halfmask') ||
    n.includes('galea') ||
    n.includes('morion') ||
    n.includes('celata') ||
    n.includes('bascinet') ||
    n.includes('kettle hat') ||
    n.includes('pot helm') ||
    n.includes('skullcap') ||
    n.includes('headband') ||
    n.includes('coat') ||
    n.includes('robe') ||
    n.includes('tunic') ||
    n.includes('vest') ||
    n.includes('mail') ||
    n.includes('armor') ||
    n.includes('armour') ||
    n.includes('dress') ||
    n.includes('sword') ||
    n.includes('blade') ||
    n.includes('greatsword') ||
    n.includes('claymore') ||
    n.includes('katana') ||
    n.includes('axe') ||
    n.includes('greataxe') ||
    n.includes('bow') ||
    n.includes('spear') ||
    n.includes('lance') ||
    n.includes('gun') ||
    n.includes('revolver') ||
    n.includes('gunblade') ||
    n.includes('scythe') ||
    n.includes('staff') ||
    n.includes('rod') ||
    n.includes('cane') ||
    n.includes('wand') ||
    n.includes('grimoire') ||
    n.includes('codex') ||
    n.includes('daggers') ||
    n.includes('dagger') ||
    n.includes('knuckles') ||
    n.includes('claws') ||
    n.includes('fists') ||
    n.includes('rapier') ||
    n.includes('astrometer') ||
    n.includes('buckler') ||
    n.includes('scutum') ||
    n.includes('rondache') ||
    n.includes('target') ||
    n.includes('shield');

  // Specific token, raid catalog, and currency overrides
  const isRaidToken =
    n.includes('catalog') ||
    n.includes('totem') ||
    n.includes('feather') ||
    n.includes('coffer') ||
    n.includes('holosleeve') ||
    n.includes('recording') ||
    n.includes('deltascape') ||
    n.includes('sigmascape') ||
    n.includes('alphascape') ||
    n.includes('edengate') ||
    n.includes('edengrace') ||
    n.includes('edenmorn') ||
    n.includes('edenpromise') ||
    n.includes('asphodelos') ||
    n.includes('abyssos') ||
    n.includes('anabaseios') ||
    n.includes('light-heavy') ||
    n.includes('cruiser') ||
    n.includes('puppet\'s coin') ||
    n.includes('copied coin') ||
    n.includes('breach coin') ||
    n.includes('aglaia coin') ||
    n.includes('euphrosyne coin') ||
    n.includes('thaleia coin');

  const isRelicMat =
    n.includes('meteorite') ||
    n.includes('scalepowder') ||
    n.includes('crystal sand') ||
    n.includes('raw emotion') ||
    n.includes('singing cluster') ||
    n.includes('memory of the dying') ||
    n.includes('timeworn artifact') ||
    n.includes('compact axilite') ||
    n.includes('amplifying achondrite') ||
    n.includes('complementary chondrite');

  const isCurrencyOrVoucher =
    n.includes('voucher') ||
    n.includes('bicolor') ||
    n.includes('nuts') ||
    n.includes('scrip') ||
    n.includes('poetics') ||
    n.includes('coin') ||
    n.includes('tomestone') ||
    n.includes('token') ||
    n.includes('ticket');

  const isFishingOrSeafood =
    n.includes('fish') ||
    n.includes('seafood') ||
    n.includes('bait') ||
    n.includes('lure') ||
    n.includes('jig') ||
    n.includes('minnow') ||
    n.includes('salmon') ||
    n.includes('trout') ||
    n.includes('crab') ||
    n.includes('squid') ||
    n.includes('shrimp') ||
    n.includes('clam');

  if (isRaidToken) return 'Raid Totem & Token';
  if (isRelicMat) return 'Relic Weapon Material';
  if (isCurrencyOrVoucher) return 'Currency & Scrip';
  if (isFishingOrSeafood && !n.includes('rod') && !n.includes('tackle')) return 'Crafting Material';

  // Handle numeric Lumina ItemUICategory row IDs if passed as numbers or numeric strings
  const numCat = typeof categoryInput === 'number' ? categoryInput : (typeof categoryInput === 'string' && /^\d+$/.test(categoryInput.trim())) ? parseInt(categoryInput.trim(), 10) : NaN;
  if (!isNaN(numCat)) {
    if ((numCat >= 1 && numCat <= 43) || (numCat >= 84 && numCat <= 112) || numCat === 62) {
      return 'Gear & Glamour';
    }
    if ((numCat >= 65 && numCat <= 82) || numCat === 57 || numCat === 80 || numCat === 79) {
      return 'Housing & Furnishing';
    }
    if (numCat === 44 || numCat === 46) {
      return 'Food & Tincture';
    }
    if (numCat === 58 || numCat === 59 || numCat === 60) {
      return 'Materia & Catalyst';
    }
    if (numCat >= 45 && numCat <= 56) {
      return 'Crafting Material';
    }
    if (numCat === 61 || numCat === 63 || numCat === 85) {
      if (isRaidToken) return 'Raid Totem & Token';
      if (isCurrencyOrVoucher) return 'Currency & Scrip';
      if (isRelicMat) return 'Relic Weapon Material';
      return 'Miscellany & Salvage';
    }
  }

  const categoryName = typeof categoryInput === 'string' ? categoryInput : '';

  if (!categoryName) {
    if (isRaidToken) return 'Raid Totem & Token';
    if (n.includes('materia')) return 'Materia & Catalyst';
    if (isCurrencyOrVoucher) return 'Currency & Scrip';
    if (isRelicMat) return 'Relic Weapon Material';
    if (
      n.includes('advertisement') ||
      n.includes('make it rain') ||
      n.includes('poster') ||
      n.includes('standee') ||
      n.includes('furnishing') ||
      n.includes('tabletop') ||
      n.includes('orchestrion roll') ||
      n.includes('enquire within') ||
      n.includes('chandelier') ||
      n.includes('lamp')
    ) {
      return 'Housing & Furnishing';
    }
    if (n.includes('tincture') || n.includes('potion') || n.includes('draught') || n.includes('soup') || n.includes('tea') || n.includes('meal') || n.includes('food')) return 'Food & Tincture';
    if (isGearByName && !isFishingOrSeafood) return 'Gear & Glamour';
    return 'Crafting Material';
  }

  const cat = String(categoryName).toLowerCase();
  if (
    cat.includes('furnishing') ||
    cat.includes('housing') ||
    cat.includes('tabletop') ||
    cat.includes('wall-mounted') ||
    cat.includes('painting') ||
    cat.includes('rug') ||
    n.includes('advertisement') ||
    n.includes('make it rain') ||
    n.includes('poster') ||
    n.includes('standee') ||
    n.includes('furnishing') ||
    n.includes('tabletop')
  ) {
    return 'Housing & Furnishing';
  }
  if (cat.includes('token') || cat.includes('catalog')) return 'Raid Totem & Token';
  if (cat.includes('currency') || cat.includes('scrip') || cat.includes('coin') || cat.includes('tomestone') || cat.includes('voucher')) return 'Currency & Scrip';
  if (
    (cat.includes('weapon') ||
    cat.includes('arm') ||
    cat.includes('shield') ||
    cat.includes('head') ||
    cat.includes('body') ||
    cat.includes('hands') ||
    cat.includes('legs') ||
    cat.includes('feet') ||
    cat.includes('earrings') ||
    cat.includes('necklace') ||
    cat.includes('bracelets') ||
    cat.includes('ring') ||
    cat.includes('soul crystal') ||
    isGearByName) && !isFishingOrSeafood && !isRaidToken
  ) {
    return 'Gear & Glamour';
  }
  if (cat.includes('meal') || cat.includes('medicine') || cat.includes('potion') || cat.includes('drink')) {
    return 'Food & Tincture';
  }
  if (cat.includes('materia') || cat.includes('catalyst') || cat.includes('crystal')) {
    return 'Materia & Catalyst';
  }
  if (
    cat.includes('lumber') ||
    cat.includes('metal') ||
    cat.includes('cloth') ||
    cat.includes('leather') ||
    cat.includes('bone') ||
    cat.includes('stone') ||
    cat.includes('reagent') ||
    cat.includes('ingredient') ||
    cat.includes('part') ||
    cat.includes('miscellaneous') ||
    cat.includes('material') ||
    cat.includes('seafood')
  ) {
    return 'Crafting Material';
  }

  return 'Miscellany & Salvage';
}

export function getItemRarityVisuals(
  itemName: string,
  rawRarity?: string,
  itemLevel?: number,
  isDarkMode: boolean = true
) {
  const relicInfo = identifyRelicWeapon(itemName);
  let effectiveRarity = rawRarity || 'common';

  if (relicInfo) {
    effectiveRarity = 'relic';
  } else if (rawRarity === 'relic' || (itemName && (itemName.includes('Relic') || itemName.includes('Manderville') || itemName.includes('Resistance') || itemName.includes('Anima') || itemName.includes('Zodiac')))) {
    effectiveRarity = 'relic';
  }

  if (effectiveRarity === 'relic' || relicInfo) {
    const label = relicInfo ? relicInfo.badgeLabel : 'Relic Tier';
    return {
      effectiveRarity: 'relic',
      relicInfo,
      badgeClass: isDarkMode
        ? 'bg-fuchsia-950/80 text-fuchsia-300 border border-fuchsia-500/50 shadow-[0_0_10px_rgba(217,70,239,0.3)]'
        : 'bg-fuchsia-100 text-fuchsia-900 border border-fuchsia-300 shadow-xs',
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-fuchsia-950/25 via-[#0B101B] to-[#0B101B] border-fuchsia-500/50 hover:border-fuchsia-400 shadow-[0_0_16px_rgba(217,70,239,0.15)] hover:shadow-[0_0_24px_rgba(217,70,239,0.3)]'
        : 'bg-white border-fuchsia-300 hover:border-fuchsia-400 shadow-sm hover:shadow-md',
      label,
    };
  }

  if (effectiveRarity === 'rare') {
    return {
      effectiveRarity: 'rare',
      badgeClass: isDarkMode
        ? 'bg-blue-950/80 text-cyan-300 border border-cyan-500/40'
        : 'bg-sky-100 text-sky-800 border border-sky-200',
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-blue-950/20 via-[#0B101B] to-[#0B101B] border-blue-500/45 hover:border-cyan-400 shadow-[0_0_15px_rgba(59,130,246,0.12)]'
        : 'bg-white border-blue-200 hover:border-blue-400 shadow-sm',
      label: 'Rare',
    };
  }

  if (effectiveRarity === 'uncommon') {
    return {
      effectiveRarity: 'uncommon',
      badgeClass: isDarkMode
        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
        : 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      cardClass: isDarkMode
        ? 'bg-gradient-to-b from-emerald-950/20 via-[#0B101B] to-[#0B101B] border-emerald-500/45 hover:border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.12)]'
        : 'bg-white border-emerald-200 hover:border-emerald-400 shadow-sm',
      label: 'Uncommon',
    };
  }

  return {
    effectiveRarity: 'common',
    badgeClass: isDarkMode
      ? 'bg-[#07090E] text-slate-400 border border-cyan-950/80'
      : 'bg-slate-100 text-slate-600 border border-slate-200',
    cardClass: isDarkMode
      ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-cyan-500/50 backdrop-blur-md'
      : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm',
    label: (itemLevel && itemLevel > 1) ? `iLv ${itemLevel}` : 'Standard',
  };
}

// Map storage locations from Allagan Tools, Dalamud, or CSV
const retainerMap = new Map<string, StorageLocation>();

export function parseStorageLocation(
  rawLocation?: string | number,
  slotIndex?: number,
  rawContainerId?: number
): StorageLocation {
  // Normalize slot index if numeric
  const slot = typeof slotIndex === 'number' ? slotIndex : typeof slotIndex === 'string' ? parseInt(slotIndex, 10) : NaN;
  const hasSlot = !isNaN(slot);

  // Normalize container ID if provided
  const containerId = typeof rawContainerId === 'number' ? rawContainerId : typeof rawContainerId === 'string' ? parseInt(rawContainerId, 10) : NaN;

  // 1. High-range and standard Container IDs (Dalamud / Lumina / Official FFXIV InventoryType Enums)
  if (!isNaN(containerId)) {
    // Equipped Gear (InventoryType.EquippedItems = 1000)
    if (containerId === 1000) {
      return 'equipped';
    }
    // Saddlebag Enums: 2000 (SaddleBag0), 2001 (SaddleBag1), 2002 (PremiumSaddleBag0), 2003 (PremiumSaddleBag1), 4000..4100
    if ((containerId >= 2000 && containerId <= 2005) || (containerId >= 4000 && containerId <= 4100)) {
      return 'saddlebag';
    }
    // Armoury Chest Enums: 3200..3500 (3200 OffHand, 3201 Head, ..., 3300 Rings, 3400 SoulCrystal, 3500 MainHand)
    if (containerId >= 3200 && containerId <= 3500) {
      return 'armory_chest';
    }
    // Retainers 1 through 10
    // Container range 10000..10069 (10 retainers * 7 inventory tabs each)
    if (containerId >= 10000 && containerId <= 10069) {
      const retainerIndex = Math.floor((containerId - 10000) / 7) + 1; // 1..10
      const locKey = `retainer_${Math.min(10, Math.max(1, retainerIndex))}` as StorageLocation;
      return locKey;
    }
    // Free Company Chest: 20000..20004
    if (containerId >= 20000 && containerId <= 20004) {
      return 'fc_chest';
    }
    // Player Inventory Bags 1..4 (InventoryType.Inventory1 = 0, Inventory2 = 1, Inventory3 = 2, Inventory4 = 3)
    if (containerId === 3) return 'inventory_4';
    if (containerId === 2) return 'inventory_3';
    if (containerId === 1) return 'inventory_2';
    if (containerId === 0) return 'inventory_1';
    if (containerId === 4) return 'inventory_4';
  }

  // 2. String & Named Container matching
  if (rawLocation !== undefined && rawLocation !== null && rawLocation !== '') {
    const locStr = String(rawLocation).trim().toLowerCase();

    // Equipped Gear keywords
    if (
      locStr === 'equipped' ||
      locStr.startsWith('equip') ||
      locStr === 'gear_equipped' ||
      locStr.includes('currently_equipped')
    ) {
      return 'equipped';
    }

    // Saddlebag keywords
    if (
      locStr.includes('saddle') ||
      locStr.includes('chocobo') ||
      locStr.includes('csb')
    ) {
      return 'saddlebag';
    }

    // Armoury Chest keywords
    if (
      locStr.includes('armour') ||
      locStr.includes('armory') ||
      locStr.includes('armory_chest') ||
      locStr.includes('armoury_chest')
    ) {
      return 'armory_chest';
    }

    // Glamour Dresser & Armoire
    if (locStr.includes('armoire') || locStr.includes('cabinet')) {
      return 'armoire';
    }
    if (locStr.includes('glamour') || locStr.includes('dresser') || locStr.includes('mirage') || locStr.includes('glam')) {
      return 'glamour_dresser';
    }

    // Free Company Chest
    if (
      locStr.includes('fc') ||
      locStr.includes('free company') ||
      locStr.includes('freecompany') ||
      locStr.includes('company chest') ||
      locStr.includes('companychest')
    ) {
      return 'fc_chest';
    }

    // Retainers 1 through 10 regex/keyword check
    const retainerMatch = locStr.match(/retainer\s*([0-9]+)|r([0-9]+)/i);
    if (retainerMatch) {
      const num = parseInt(retainerMatch[1] || retainerMatch[2], 10);
      if (num >= 1 && num <= 10) {
        return `retainer_${num}` as StorageLocation;
      }
    }

    if (locStr.startsWith('retainer') || locStr.includes('retainer:') || locStr.includes('retainer')) {
      if (!retainerMap.has(locStr)) {
        const nextNum = (retainerMap.size % 10) + 1;
        const nextRetainer: StorageLocation = `retainer_${nextNum}` as StorageLocation;
        retainerMap.set(locStr, nextRetainer);
      }
      return retainerMap.get(locStr) || 'retainer_1';
    }

    // Explicit Bag / Inventory Tab checks:
    // BAG 4
    if (
      locStr.includes('inventory4') ||
      locStr.includes('inventory 4') ||
      locStr.includes('inventory_4') ||
      locStr.includes('inventory-4') ||
      locStr.includes('bag4') ||
      locStr.includes('bag 4') ||
      locStr.includes('bag_4') ||
      locStr.includes('bag-4') ||
      locStr.includes('page4') ||
      locStr.includes('page 4') ||
      locStr.includes('page_4') ||
      locStr.includes('page-4') ||
      locStr.includes('tab4') ||
      locStr.includes('tab 4') ||
      locStr.includes('tab_4') ||
      locStr.includes('tab-4') ||
      locStr.includes('inv4') ||
      locStr.includes('inv 4') ||
      locStr.includes('inv_4') ||
      locStr.includes('inv-4') ||
      locStr === '4'
    ) {
      return 'inventory_4';
    }

    // BAG 3
    if (
      locStr.includes('inventory3') ||
      locStr.includes('inventory 3') ||
      locStr.includes('inventory_3') ||
      locStr.includes('inventory-3') ||
      locStr.includes('bag3') ||
      locStr.includes('bag 3') ||
      locStr.includes('bag_3') ||
      locStr.includes('bag-3') ||
      locStr.includes('page3') ||
      locStr.includes('page 3') ||
      locStr.includes('page_3') ||
      locStr.includes('page-3') ||
      locStr.includes('tab3') ||
      locStr.includes('tab 3') ||
      locStr.includes('tab_3') ||
      locStr.includes('tab-3') ||
      locStr.includes('inv3') ||
      locStr.includes('inv 3') ||
      locStr.includes('inv_3') ||
      locStr.includes('inv-3') ||
      locStr === '3'
    ) {
      return 'inventory_3';
    }

    // BAG 2
    if (
      locStr.includes('inventory2') ||
      locStr.includes('inventory 2') ||
      locStr.includes('inventory_2') ||
      locStr.includes('inventory-2') ||
      locStr.includes('bag2') ||
      locStr.includes('bag 2') ||
      locStr.includes('bag_2') ||
      locStr.includes('bag-2') ||
      locStr.includes('page2') ||
      locStr.includes('page 2') ||
      locStr.includes('page_2') ||
      locStr.includes('page-2') ||
      locStr.includes('tab2') ||
      locStr.includes('tab 2') ||
      locStr.includes('tab_2') ||
      locStr.includes('tab-2') ||
      locStr.includes('inv2') ||
      locStr.includes('inv 2') ||
      locStr.includes('inv_2') ||
      locStr.includes('inv-2') ||
      locStr === '2'
    ) {
      return 'inventory_2';
    }

    // BAG 1
    if (
      locStr.includes('inventory1') ||
      locStr.includes('inventory 1') ||
      locStr.includes('inventory_1') ||
      locStr.includes('inventory-1') ||
      locStr.includes('bag1') ||
      locStr.includes('bag 1') ||
      locStr.includes('bag_1') ||
      locStr.includes('bag-1') ||
      locStr.includes('page1') ||
      locStr.includes('page 1') ||
      locStr.includes('page_1') ||
      locStr.includes('page-1') ||
      locStr.includes('tab1') ||
      locStr.includes('tab 1') ||
      locStr.includes('tab_1') ||
      locStr.includes('tab-1') ||
      locStr.includes('inv1') ||
      locStr.includes('inv 1') ||
      locStr.includes('inv_1') ||
      locStr.includes('inv-1') ||
      locStr === '1' ||
      locStr === '0'
    ) {
      if (hasSlot) {
        if (slot >= 105) return 'inventory_4';
        if (slot >= 70) return 'inventory_3';
        if (slot >= 35) return 'inventory_2';
      }
      return 'inventory_1';
    }

    // If numeric value passed as string or number
    const num = typeof rawLocation === 'number' ? rawLocation : parseInt(locStr, 10);
    if (!isNaN(num) && String(num) === locStr) {
      if (num === 4) return 'inventory_4';
      if (num === 3) return 'inventory_3';
      if (num === 2) return 'inventory_2';
      if (num === 1 || num === 0) return 'inventory_1';
    }
  }

  // 3. Fallback to 0-indexed Dalamud ContainerId (0 = Inventory1, 1 = Inventory2, 2 = Inventory3, 3 = Inventory4)
  if (!isNaN(containerId)) {
    if (containerId === 3) return 'inventory_4';
    if (containerId === 2) return 'inventory_3';
    if (containerId === 1) return 'inventory_2';
    if (containerId === 0) return 'inventory_1';
    if (containerId === 4) return 'inventory_4';
  }

  // 4. Global Slot Disambiguation (e.g. slots 0..139 across normal inventory bags of 35 items each)
  if (hasSlot) {
    // Check global slot index (0..139 or 1..140)
    if (slot >= 105) return 'inventory_4';
    if (slot >= 70) return 'inventory_3';
    if (slot >= 35) return 'inventory_2';
    if (slot >= 0) return 'inventory_1';
  }

  return 'inventory_1';
}

// Helper to determine FFXIV expansion from Item Level
export function getExpansionFromItemLevel(ilvl: number): 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail' {
  if (ilvl <= 135) return 'A Realm Reborn';
  if (ilvl <= 275) return 'Heavensward';
  if (ilvl <= 405) return 'Stormblood';
  if (ilvl <= 535) return 'Shadowbringers';
  if (ilvl <= 665) return 'Endwalker';
  return 'Dawntrail';
}

// Master FFXIV expansion and patch version resolver
export function getExpansionAndPatchForItem(
  name: string = '',
  itemLevel: number = 1,
  equipLevel: number = 0,
  explicitPatch?: string | number
): { expansion: 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail'; patchVersion: string } {
  // 1. Relic weapon check (Zodiac, Anima, Eureka, Resistance, Manderville) - 100% authentic historic metadata
  const relicInfo = identifyRelicWeapon(name);
  if (relicInfo) {
    return {
      expansion: relicInfo.expansion,
      patchVersion: relicInfo.patchVersion,
    };
  }

  const lower = (name || '').toLowerCase().trim();

  // Expansion Keyword Identifiers
  const isShB =
    lower.includes("law's order") ||
    lower.includes("laws' order") ||
    lower.includes("blade's ") ||
    lower.includes('recollection') ||
    lower.includes('crownsblade') ||
    lower.includes('crowns blade') ||
    lower.includes("crown's blade") ||
    lower.includes('bozja') ||
    lower.includes('zadnor') ||
    lower.includes('memories of the dying') ||
    lower.includes('memory of the dying') ||
    lower.includes('timeworn artifact') ||
    lower.includes('raw emotion') ||
    lower.includes('scalepowder') ||
    lower.includes('resistance') ||
    lower.includes('gunnhildr') ||
    lower.includes('delubrum') ||
    lower.includes('dalriada') ||
    lower.includes('castrum lacus litore') ||
    lower.includes('crystarium') ||
    lower.includes('cryptlurker') ||
    lower.includes('edenchoir') ||
    lower.includes('edenmorn') ||
    lower.includes('edengrace') ||
    lower.includes('edengate') ||
    lower.includes('edenverse') ||
    lower.includes('edenpromise') ||
    lower.includes('neo-ishgardian') ||
    lower.includes('exarchic') ||
    lower.includes('shadowless') ||
    lower.includes('hades totem') ||
    lower.includes('innocence totem') ||
    lower.includes('titania totem') ||
    lower.includes('ruby totem') ||
    lower.includes('emerald totem') ||
    lower.includes('diamond totem') ||
    lower.includes('gwiber') ||
    lower.includes('allegory');

  const isEW =
    lower.includes('manderville') ||
    lower.includes('mandervillous') ||
    lower.includes('lunar envoy') ||
    lower.includes('credendum') ||
    lower.includes("radiant's") ||
    lower.includes('abyssos') ||
    lower.includes('asphodelos') ||
    lower.includes('anabaseios') ||
    lower.includes('blue feather totem') ||
    lower.includes('lynx of ') ||
    lower.includes('windswept archfiend') ||
    lower.includes('dark matter grade 8') ||
    lower.includes('causality') ||
    lower.includes('astronomy') ||
    lower.includes('comedy') ||
    lower.includes('aglaia') ||
    lower.includes('euphrosyne') ||
    lower.includes('thaleia') ||
    lower.includes('moonward') ||
    lower.includes('classical') ||
    lower.includes('rinascita') ||
    lower.includes('diadochos') ||
    lower.includes('hypostatic') ||
    lower.includes('umbral totem') ||
    lower.includes('righteous fire totem');

  const isSB =
    lower.includes('eureka') ||
    lower.includes('anemos') ||
    lower.includes('pagos') ||
    lower.includes('pyros') ||
    lower.includes('hydatos') ||
    lower.includes('physeos') ||
    lower.includes('byakko totem') ||
    lower.includes('tsukuyomi totem') ||
    lower.includes('suzaku totem') ||
    lower.includes('seiryu totem') ||
    lower.includes('shinryu totem') ||
    lower.includes('lakshmi totem') ||
    lower.includes('susano totem') ||
    lower.includes('alphascape') ||
    lower.includes('sigmascape') ||
    lower.includes('deltascape') ||
    lower.includes('omega ') ||
    lower.includes('kamuy') ||
    lower.includes('rabanastre') ||
    lower.includes('ridorana') ||
    lower.includes('orbonne') ||
    lower.includes('scaeven') ||
    lower.includes('lost allagan') ||
    lower.includes('ryumyaku') ||
    lower.includes('mendacity') ||
    lower.includes('genesis') ||
    lower.includes('creation');

  const isHW =
    lower.includes('anima ') ||
    lower.includes('awoken') ||
    lower.includes('hyperconductive') ||
    lower.includes('reconditioned') ||
    lower.includes('sharpened') ||
    lower.endsWith(' lux') ||
    lower.includes('yafaemi') ||
    lower.includes('gordian') ||
    lower.includes('midan') ||
    lower.includes('alexandrian') ||
    lower.includes('sophia totem') ||
    lower.includes('zurvan totem') ||
    lower.includes('sephirot totem') ||
    lower.includes('thordan totem') ||
    lower.includes('nidhogg totem') ||
    lower.includes('bismarck totem') ||
    lower.includes('ravana totem') ||
    lower.includes('lanner') ||
    lower.includes('singing cluster') ||
    lower.includes('crystal sand') ||
    lower.includes('umbrite') ||
    lower.includes('void ark') ||
    lower.includes('dun scaith') ||
    lower.includes('weeping city') ||
    lower.includes('shire ') ||
    lower.includes('lore') ||
    lower.includes('scripture') ||
    lower.includes('esoterics');

  const isARR =
    lower.endsWith(' zeta') ||
    lower.endsWith(' nexus') ||
    lower.endsWith(' novus') ||
    lower.endsWith(' animus') ||
    lower.endsWith(' atma') ||
    lower.endsWith(' zenith') ||
    lower.startsWith('unfinished ') ||
    lower.includes('thavnairian mist') ||
    lower.includes('alexandrite') ||
    lower.includes('trials of the braves') ||
    lower.includes('poetics') ||
    lower.includes('allagan ') ||
    lower.includes('high allagan') ||
    lower.includes('dreadwyrm') ||
    lower.includes('ironworks') ||
    lower.includes('crystal tower') ||
    lower.includes('syrcus') ||
    lower.includes('world of darkness') ||
    lower.includes('labyrinth of the ancients');

  const isDT =
    lower.includes('heliometry') ||
    lower.includes('aesthetics') ||
    lower.includes('historia ') ||
    lower.includes('courtly lover') ||
    lower.includes('wings of resolve') ||
    lower.includes('wings of ruin') ||
    lower.includes('wings of radiance') ||
    lower.includes('aac light-heavy') ||
    lower.includes('brachyura') ||
    lower.includes('gron slate') ||
    lower.includes('make it rain campaign mmxxiv') ||
    lower.includes('make it rain campaign mmxxv') ||
    lower.includes('dark matter grade 9') ||
    lower.includes('archeo kingdom') ||
    lower.includes("ra'kaznar");

  // 2. Explicit patch provided (e.g. from GarlandTools / official catalog: 5.41, 5.25, 6.0, 7.05, 2.0, 3.4)
  if (explicitPatch !== undefined && explicitPatch !== null && explicitPatch !== '') {
    const pStr = String(explicitPatch).trim();
    const pNum = parseFloat(pStr);
    if (!isNaN(pNum)) {
      // CRITICAL SANITIZATION:
      // Remote APIs (XIVAPI/GarlandTools) frequently return 7.0 for legacy items because the database was rebuilt or updated in Patch 7.0.
      // If the item belongs to an earlier expansion by keywords, equipLevel, or itemLevel, sanitize it away from 7.0!
      if (pNum >= 7.0 && !isDT) {
        if (isShB || equipLevel === 80 || (equipLevel >= 71 && equipLevel <= 80) || (itemLevel >= 430 && itemLevel <= 535)) {
          return { expansion: 'Shadowbringers', patchVersion: '5.0' };
        }
        if (isEW || equipLevel === 90 || (equipLevel >= 81 && equipLevel <= 90) || (itemLevel >= 560 && itemLevel <= 665)) {
          return { expansion: 'Endwalker', patchVersion: '6.0' };
        }
        if (isSB || equipLevel === 70 || (equipLevel >= 61 && equipLevel <= 70) || (itemLevel >= 290 && itemLevel <= 405)) {
          return { expansion: 'Stormblood', patchVersion: '4.0' };
        }
        if (isHW || equipLevel === 60 || (equipLevel >= 51 && equipLevel <= 60) || (itemLevel >= 150 && itemLevel <= 275)) {
          return { expansion: 'Heavensward', patchVersion: '3.0' };
        }
        if (isARR || (equipLevel > 0 && equipLevel <= 50) || (itemLevel > 1 && itemLevel <= 135)) {
          return { expansion: 'A Realm Reborn', patchVersion: '2.0' };
        }
      }

      let exp: 'A Realm Reborn' | 'Heavensward' | 'Stormblood' | 'Shadowbringers' | 'Endwalker' | 'Dawntrail';
      if (pNum >= 7.0) exp = 'Dawntrail';
      else if (pNum >= 6.0) exp = 'Endwalker';
      else if (pNum >= 5.0) exp = 'Shadowbringers';
      else if (pNum >= 4.0) exp = 'Stormblood';
      else if (pNum >= 3.0) exp = 'Heavensward';
      else exp = 'A Realm Reborn';
      return { expansion: exp, patchVersion: pStr };
    }
  }

  // 3. Name-based keyword heuristics
  if (isShB) return { expansion: 'Shadowbringers', patchVersion: '5.35' };
  if (isEW) return { expansion: 'Endwalker', patchVersion: '6.0' };
  if (isDT) return { expansion: 'Dawntrail', patchVersion: '7.0' };
  if (isSB) return { expansion: 'Stormblood', patchVersion: '4.0' };
  if (isHW) return { expansion: 'Heavensward', patchVersion: '3.0' };
  if (isARR) return { expansion: 'A Realm Reborn', patchVersion: '2.0' };

  // 4. Equip Level
  if (equipLevel >= 91) return { expansion: 'Dawntrail', patchVersion: '7.0' };
  if (equipLevel >= 81) return { expansion: 'Endwalker', patchVersion: '6.0' };
  if (equipLevel >= 71) return { expansion: 'Shadowbringers', patchVersion: '5.0' };
  if (equipLevel >= 61) return { expansion: 'Stormblood', patchVersion: '4.0' };
  if (equipLevel >= 51) return { expansion: 'Heavensward', patchVersion: '3.0' };
  if (equipLevel > 0 && equipLevel <= 50) return { expansion: 'A Realm Reborn', patchVersion: '2.0' };

  // 5. Item Level
  if (itemLevel >= 690) return { expansion: 'Dawntrail', patchVersion: '7.0' };
  if (itemLevel >= 560) return { expansion: 'Endwalker', patchVersion: '6.0' };
  if (itemLevel >= 430) return { expansion: 'Shadowbringers', patchVersion: '5.0' };
  if (itemLevel >= 290) return { expansion: 'Stormblood', patchVersion: '4.0' };
  if (itemLevel >= 150) return { expansion: 'Heavensward', patchVersion: '3.0' };

  return { expansion: 'A Realm Reborn', patchVersion: '2.0' };
}

// Universal Item Resolver: returns full FFXIVItem with real defaults
export function resolveItemSynchronous(
  itemId: number,
  fallbackName?: string,
  isHQ: boolean = false,
  fallbackIcon?: string,
  fallbackIlvl?: number,
  fallbackCategory?: string | number
): FFXIVItem {
  const hasSpecificName = Boolean(fallbackName && fallbackName.trim() !== '' && !fallbackName.startsWith('Item #'));

  // 1. Instant lookup in pre-indexed database by ID (Unique Primary Key in FFXIV)
  if (itemId && itemId > 0) {
    const idMatch = ffxivDbById.get(itemId);
    if (idMatch) {
      return {
        ...idMatch,
        canBeHQ: isHQ ? true : idMatch.canBeHQ,
        rarity: isHQ ? 'rare' : idMatch.rarity,
      };
    }
  }

  // 2. Instant lookup in pre-indexed database by Name
  if (hasSpecificName) {
    const nameMatch = ffxivDbByName.get(fallbackName!.toLowerCase().trim());
    if (nameMatch) return nameMatch;
  }

  // 3. Check local memory cache (ignore if cached as generic Item # when a real name is supplied)
  const cached = itemMemoryCache.get(itemId);
  if (cached) {
    if (fallbackName && !fallbackName.startsWith('Item #') && cached.name.startsWith('Item #')) {
      cached.name = fallbackName;
    }
    if (fallbackIcon && (!cached.icon || cached.icon.includes('020000/020001.png'))) {
      cached.icon = fallbackIcon;
    }
    return cached;
  }

  let cleanName = fallbackName;
  if (!cleanName || cleanName.toLowerCase() === 'false' || cleanName.toLowerCase() === 'true' || cleanName.toLowerCase() === 'null') {
    cleanName = `Item #${itemId}`;
  }

  const category = fallbackCategory
    ? mapItemUICategoryToAppCategory(fallbackCategory, cleanName)
    : mapItemUICategoryToAppCategory(undefined, cleanName);

  const icon = (fallbackIcon && fallbackIcon.trim() !== '' && !fallbackIcon.includes('020000/020001.png'))
    ? fallbackIcon
    : getSmartIconFallback(cleanName, itemId);

  // Determine realistic market estimate
  const isTradable = !cleanName.toLowerCase().includes('totem') && !cleanName.toLowerCase().includes('feather') && !cleanName.toLowerCase().includes('scrip');
  const marketEstimateGil = isTradable ? (category === 'Gear & Glamour' ? 45000 : category === 'Crafting Material' ? 1200 : 3500) : 0;

  // Estimated fallback ilvl (will be enriched via live XIVAPI/GarlandTools in the background)
  const defaultIlvl = fallbackIlvl && fallbackIlvl > 0 ? fallbackIlvl : category === 'Gear & Glamour' ? 400 : 1;
  const defaultEquipLevel = category === 'Gear & Glamour' ? 70 : 0;
  const expAndPatch = getExpansionAndPatchForItem(cleanName, defaultIlvl, defaultEquipLevel);

  let fallbackVerdict: any = 'raid_exchange';
  let fallbackVerdictLabel = 'In-game Item';
  let fallbackVerdictReason = `Auto-cataloged item (${category}).`;

  if (category === 'Gear & Glamour') {
    fallbackVerdict = 'gc_turnin';
    fallbackVerdictLabel = isTradable ? 'Equipment / GC Seals' : 'Expert Delivery / Glamour';
    fallbackVerdictReason = isTradable ? 'Wearable equipment — can be traded, sold, or turned in for Grand Company Seals.' : 'Untradable gear — turn in for GC Seals, place in Glamour Dresser, or desynthesize.';
  } else if (category === 'Relic Weapon Material') {
    fallbackVerdict = 'relic_essential';
    fallbackVerdictLabel = 'Relic Weapon Step';
    fallbackVerdictReason = 'Essential progression component for FFXIV Relic Weapons.';
  } else if (category === 'Raid Totem & Token') {
    fallbackVerdict = 'raid_exchange';
    fallbackVerdictLabel = 'Raid Token / Exchange';
    fallbackVerdictReason = 'Exchangeable at endgame raid vendors for weapons, gear, or mounts.';
  } else if (category === 'Currency & Scrip') {
    fallbackVerdict = 'currency_token';
    fallbackVerdictLabel = 'Currency & Scrip';
    fallbackVerdictReason = 'In-game exchange currency for crafters, gatherers, or endgame vendors.';
  } else if (category === 'Food & Tincture') {
    fallbackVerdict = 'food_buff';
    fallbackVerdictLabel = 'Consumable Buff';
    fallbackVerdictReason = 'Provides stat enhancements or raiding buffs.';
  } else if (category === 'Materia & Catalyst') {
    fallbackVerdict = 'materia_meld';
    fallbackVerdictLabel = 'Materia / Melding';
    fallbackVerdictReason = 'Used for advanced gear melding and equipment stat customization.';
  } else if (category === 'Crafting Material') {
    fallbackVerdict = isTradable ? 'high_value_craft' : 'raid_exchange';
    fallbackVerdictLabel = isTradable ? 'Crafting / Market' : 'Untradable Material';
    fallbackVerdictReason = isTradable ? 'Crafting ingredient active on the Market Board.' : 'Untradable crafting material.';
  } else {
    fallbackVerdict = isTradable ? 'sell_market' : 'safe_vendor';
    fallbackVerdictLabel = isTradable ? 'Market Tradable' : 'Miscellany';
    fallbackVerdictReason = isTradable ? 'Tradable miscellaneous item.' : 'General inventory asset.';
  }

  const relicInfo = identifyRelicWeapon(cleanName);
  if (relicInfo) {
    fallbackVerdict = 'glamour_priority';
    fallbackVerdictLabel = relicInfo.badgeLabel;
    fallbackVerdictReason = `${relicInfo.series} Relic Weapon (${relicInfo.expansion} Patch ${relicInfo.patchVersion}). Stage ${relicInfo.step}/${relicInfo.totalSteps}: ${relicInfo.stepName}.`;
  }

  const item: FFXIVItem = {
    id: itemId,
    name: cleanName,
    icon,
    itemLevel: defaultIlvl,
    equipLevel: defaultEquipLevel,
    rarity: isHQ ? 'rare' : relicInfo ? 'relic' : 'common',
    category,
    description: relicInfo ? `${relicInfo.series} Relic Weapon (${relicInfo.stepName}) for ${relicInfo.baseJob}.` : `Tracked in-game item (ID: ${itemId}).`,
    stackSize: category === 'Gear & Glamour' ? 1 : 999,
    canBeHQ: isHQ,
    utility: {
      expansion: expAndPatch.expansion,
      patchVersion: expAndPatch.patchVersion,
      verdict: fallbackVerdict,
      verdictLabel: fallbackVerdictLabel,
      verdictReason: fallbackVerdictReason,
      isGlamourEligible: Boolean(relicInfo || category === 'Gear & Glamour'),
      isArmoireEligible: false,
      marketBoard: {
        isTradable: relicInfo ? false : isTradable,
        marketEstimateGil: relicInfo ? 0 : marketEstimateGil,
        vendorSellPrice: 100,
      },
    },
  };

  return item;
}

// Fetch live item details from GarlandTools / XIVAPI + Universalis asynchronously
export async function fetchLiveItemData(itemId: number, itemName?: string, dataCenter = 'North-America'): Promise<Partial<FFXIVItem> | null> {
  try {
    let resolvedId = itemId;
    let resolvedName = itemName || '';
    let resolvedIcon = '';
    let resolvedIlvl: number | null = null;
    let resolvedEquipLevel: number | null = null;
    let resolvedCategoryName: string | undefined = undefined;
    let resolvedDescription = '';
    let canBeHq = false;
    let vendorPrice = 0;

    // 1. Check if item exists in curated database with full accuracy
    const hasSpecificName = Boolean(itemName && itemName.trim() !== '' && !itemName.startsWith('Item #'));
    const nameMatch = hasSpecificName ? FFXIV_DATABASE.find((i) => i.name.toLowerCase() === itemName!.toLowerCase()) : null;
    if (nameMatch && nameMatch.icon) return nameMatch;

    const idMatch = itemId ? FFXIV_DATABASE.find((i) => i.id === itemId) : null;
    if (idMatch && idMatch.icon && (!hasSpecificName || idMatch.name.toLowerCase() === itemName!.toLowerCase())) {
      return idMatch;
    }

    // 2. Query GarlandTools Direct Item Doc or Search API (Fast, comprehensive, official CDN icons)
    let garlandFetched = false;
    if (resolvedId && resolvedId > 100) {
      try {
        const gtDocRes = await fetch(`https://www.garlandtools.org/db/doc/item/en/3/${resolvedId}.json`);
        if (gtDocRes.ok) {
          const gtDoc = await gtDocRes.json();
          if (gtDoc && gtDoc.item) {
            const itemObj = gtDoc.item;
            resolvedName = itemObj.name || resolvedName;
            if (itemObj.icon) {
              resolvedIcon = `https://www.garlandtools.org/files/icons/item/${itemObj.icon}.png`;
            }
            if (typeof itemObj.ilvl === 'number') {
              resolvedIlvl = itemObj.ilvl;
            }
            if (typeof itemObj.elvl === 'number') {
              resolvedEquipLevel = itemObj.elvl;
            }
            garlandFetched = true;
          }
        }
      } catch (e) {
        // Fall back to search
      }
    }

    if (!garlandFetched && itemName && itemName.length > 2) {
      try {
        const gtSearchRes = await fetch(`https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(itemName)}&lang=en&type=item`);
        if (gtSearchRes.ok) {
          const gtData = await gtSearchRes.json();
          if (Array.isArray(gtData) && gtData.length > 0) {
            const first = gtData.find((x: any) => x.obj?.n?.toLowerCase() === itemName.toLowerCase()) || gtData[0];
            const obj = first.obj || {};
            resolvedId = Number(first.id || obj.i) || resolvedId;
            resolvedName = first.value || obj.n || resolvedName;
            if (obj.c) {
              resolvedIcon = `https://www.garlandtools.org/files/icons/item/${obj.c}.png`;
            }
            if (typeof obj.l === 'number') {
              resolvedIlvl = obj.l;
            }
            if (typeof obj.e === 'number') {
              resolvedEquipLevel = obj.e;
            }
            garlandFetched = true;
          }
        }
      } catch (e) {
        // Garland search fallback
      }
    }

    // 3. Query XIVAPI by ID or Search
    if (!garlandFetched || !resolvedIcon || resolvedIlvl === null) {
      try {
        let xivData: any = null;
        if (resolvedId && resolvedId > 100) {
          const res = await fetch(`https://xivapi.com/Item/${resolvedId}?columns=ID,Name,Icon,LevelItem,LevelEquip,Rarity,ItemUICategory,PriceLow,PriceMid,CanBeHq,Description`, {
            headers: { Accept: 'application/json' },
          });
          if (res.ok) {
            xivData = await res.json();
          }
        }

        if (!xivData && resolvedName && resolvedName.length > 2) {
          const searchRes = await fetch(`https://xivapi.com/search?indexes=Item&string=${encodeURIComponent(resolvedName)}&limit=1`);
          if (searchRes.ok) {
            const searchJson = await searchRes.json();
            if (searchJson.Results && searchJson.Results.length > 0) {
              xivData = searchJson.Results[0];
            }
          }
        }

        if (xivData) {
          resolvedId = Number(xivData.ID) || resolvedId;
          resolvedName = xivData.Name || resolvedName;
          if (xivData.Icon) {
            const p = xivData.Icon;
            resolvedIcon = p.startsWith('http') ? p : `https://xivapi.com${p.startsWith('/') ? '' : '/'}${p}`;
          }
          if (typeof xivData.LevelItem === 'number') {
            resolvedIlvl = xivData.LevelItem;
          }
          if (typeof xivData.LevelEquip === 'number') {
            resolvedEquipLevel = xivData.LevelEquip;
          }
          resolvedCategoryName = xivData.ItemUICategory?.Name;
          resolvedDescription = xivData.Description || '';
          canBeHq = !!xivData.CanBeHq;
          vendorPrice = xivData.PriceLow || 0;
        }
      } catch (e) {
        // Ignore XIVAPI fetch errors
      }
    }

    // 4. Query Universalis for real live market prices (avoid querying for known untradable tokens/currencies)
    let marketPrice = 0;
    let isTradable = false;

    const n = (resolvedName || itemName || '').toLowerCase();
    const isUntradableKeyword =
      n.includes('totem') ||
      n.includes('feather') ||
      n.includes('scrip') ||
      n.includes('poetics') ||
      n.includes('nuts') ||
      n.includes('voucher') ||
      n.includes('coin') ||
      n.includes('tomestone') ||
      n.includes('memory of') ||
      n.includes('soul of the') ||
      n.includes('crystal sand') ||
      n.includes('raw emotion') ||
      n.includes('singing cluster') ||
      n.includes('meteorite') ||
      n.includes('holosleeve') ||
      n.includes('recording') ||
      n.includes('unidentified') ||
      n.includes('manderville') ||
      n.includes('dark matter');

    if (!isUntradableKeyword && resolvedId && resolvedId > 100) {
      try {
        const proxyRes = await fetch(`/api/market/price?itemId=${resolvedId}&world=${encodeURIComponent(dataCenter)}`).catch(() => null);
        if (proxyRes && proxyRes.ok) {
          const uniData = await proxyRes.json();
          if (uniData && (uniData.minPrice || uniData.currentAveragePrice || uniData.averagePrice)) {
            isTradable = true;
            marketPrice = Math.round(uniData.minPrice || uniData.currentAveragePrice || uniData.averagePrice || 0);
          }
        }
      } catch (e) {
        // Untradable or offline
      }
    }

    const category = mapItemUICategoryToAppCategory(resolvedCategoryName, resolvedName || itemName);
    const finalIlvl = resolvedIlvl !== null ? resolvedIlvl : category === 'Gear & Glamour' ? 400 : 1;
    const finalEquip = resolvedEquipLevel !== null ? resolvedEquipLevel : category === 'Gear & Glamour' ? 70 : 0;
    const finalIcon = resolvedIcon || getSmartIconFallback(resolvedName || itemName || '', resolvedId);
    const expansion = getExpansionFromItemLevel(finalIlvl);
    const isGear = category === 'Gear & Glamour';

    const partialItem: Partial<FFXIVItem> = {
      id: resolvedId,
      name: resolvedName || itemName || `Item #${resolvedId}`,
      icon: finalIcon,
      itemLevel: finalIlvl,
      equipLevel: finalEquip,
      category,
      canBeHQ: canBeHq,
      description: resolvedDescription || `Final Fantasy XIV item (${resolvedName || `ID ${resolvedId}`}).`,
      utility: {
        expansion,
        verdict: isGear ? 'gc_turnin' : (isTradable ? 'high_value_craft' : 'raid_exchange'),
        verdictLabel: isGear
          ? (isTradable ? 'Grand Company Supply / Market' : 'Expert Delivery / Glamour')
          : (isUntradableKeyword
            ? 'Untradable Token'
            : (isTradable ? 'Market Tradable' : 'In-game Asset')),
        verdictReason: isGear
          ? (isTradable
            ? `Active on Market Board (Est: ${marketPrice.toLocaleString()} Gil) & GC turn-in.`
            : 'Untradable gear — turn in for GC Seals, place in Glamour Dresser, or desynthesize.')
          : (isTradable
            ? `Active on Market Board (Est: ${marketPrice.toLocaleString()} Gil)`
            : 'Untradable in-game currency, token, or quest asset.'),
        marketBoard: {
          isTradable,
          marketEstimateGil: marketPrice,
          vendorSellPrice: vendorPrice || 120,
        },
      },
    };

    // Cache locally
    if (partialItem.id) {
      saveToLocalCache({
        ...resolveItemSynchronous(partialItem.id, partialItem.name),
        ...partialItem,
      } as FFXIVItem);
    }

    return partialItem;
  } catch (e) {
    console.warn(`Failed live sync for item ${itemId}:`, e);
    return null;
  }
}

// Live Search: searches online XIVAPI + GarlandTools for any item in FFXIV
export async function searchFFXIVItemsOnline(query: string): Promise<FFXIVItem[]> {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) return [];

  const results: FFXIVItem[] = [];
  const seenIds = new Set<number>();

  // 1. First check local curated database
  const localMatches = FFXIV_DATABASE.filter(
    (i) => i.name.toLowerCase().includes(trimmed.toLowerCase()) || i.id.toString() === trimmed
  );
  for (const item of localMatches) {
    results.push(item);
    seenIds.add(item.id);
  }

  // 2. Query GarlandTools Search API
  try {
    const gtRes = await fetch(`https://www.garlandtools.org/api/search.php?text=${encodeURIComponent(trimmed)}&lang=en&type=item`);
    if (gtRes.ok) {
      const gtData = await gtRes.json();
      if (Array.isArray(gtData)) {
        for (const entry of gtData.slice(0, 15)) {
          const id = Number(entry.id || entry.obj?.i);
          if (!id || seenIds.has(id)) continue;

          const obj = entry.obj || {};
          const name = entry.value || obj.n || `Item #${id}`;
          const ilvl = typeof obj.l === 'number' ? obj.l : 1;
          const equipLevel = typeof obj.e === 'number' ? obj.e : 0;
          const icon = obj.c ? `https://www.garlandtools.org/files/icons/item/${obj.c}.png` : getSmartIconFallback(name, id);
          const category = mapItemUICategoryToAppCategory(undefined, name);
          const expAndPatch = getExpansionAndPatchForItem(name, ilvl, equipLevel, obj.patch || (typeof obj.p === 'number' ? obj.p : undefined));
          const relicInfo = identifyRelicWeapon(name);

          const item: FFXIVItem = {
            id,
            name,
            icon,
            itemLevel: ilvl,
            equipLevel,
            rarity: relicInfo ? 'relic' : 'common',
            category,
            description: relicInfo ? `${relicInfo.series} Relic Weapon (${relicInfo.stepName}) for ${relicInfo.baseJob}.` : `Final Fantasy XIV item (${name}).`,
            stackSize: category === 'Gear & Glamour' ? 1 : 999,
            canBeHQ: true,
            utility: {
              expansion: expAndPatch.expansion,
              patchVersion: expAndPatch.patchVersion,
              verdict: relicInfo ? 'glamour_priority' : (category === 'Gear & Glamour' ? 'gc_turnin' : 'high_value_craft'),
              verdictLabel: relicInfo ? relicInfo.badgeLabel : (category === 'Gear & Glamour' ? 'Gear / Glamour' : 'Crafting / Materials'),
              verdictReason: relicInfo
                ? `${relicInfo.series} Relic Weapon (${relicInfo.expansion} Patch ${relicInfo.patchVersion}). Stage ${relicInfo.step}/${relicInfo.totalSteps}: ${relicInfo.stepName}.`
                : `Resolved from FFXIV online catalog.`,
              isGlamourEligible: Boolean(relicInfo || category === 'Gear & Glamour'),
              isArmoireEligible: false,
              marketBoard: {
                isTradable: relicInfo ? false : true,
                marketEstimateGil: relicInfo ? 0 : (category === 'Gear & Glamour' ? 25000 : 1500),
                vendorSellPrice: 100,
              },
            },
          };

          results.push(item);
          seenIds.add(id);
        }
      }
    }
  } catch (e) {
    // Ignore GarlandTools errors
  }

  // 3. Query XIVAPI Search if we have fewer than 5 results
  if (results.length < 5) {
    try {
      const xivRes = await fetch(`https://xivapi.com/search?indexes=Item&string=${encodeURIComponent(trimmed)}&limit=10`);
      if (xivRes.ok) {
        const xivJson = await xivRes.json();
        if (Array.isArray(xivJson.Results)) {
          for (const res of xivJson.Results) {
            const id = Number(res.ID);
            if (!id || seenIds.has(id)) continue;

            const name = res.Name || `Item #${id}`;
            const iconPath = res.Icon || '';
            const icon = iconPath
              ? iconPath.startsWith('http')
                ? iconPath
                : `https://xivapi.com${iconPath.startsWith('/') ? '' : '/'}${iconPath}`
              : getSmartIconFallback(name, id);
            const category = mapItemUICategoryToAppCategory(undefined, name);
            const itemLevel = category === 'Gear & Glamour' ? 400 : 1;
            const equipLevel = category === 'Gear & Glamour' ? 70 : 0;
            const expAndPatch = getExpansionAndPatchForItem(name, itemLevel, equipLevel);
            const relicInfo = identifyRelicWeapon(name);

            const item: FFXIVItem = {
              id,
              name,
              icon,
              itemLevel,
              equipLevel,
              rarity: relicInfo ? 'relic' : 'common',
              category,
              description: relicInfo ? `${relicInfo.series} Relic Weapon (${relicInfo.stepName}) for ${relicInfo.baseJob}.` : `Final Fantasy XIV item (${name}).`,
              stackSize: category === 'Gear & Glamour' ? 1 : 999,
              canBeHQ: true,
              utility: {
                expansion: expAndPatch.expansion,
                patchVersion: expAndPatch.patchVersion,
                verdict: relicInfo ? 'glamour_priority' : (category === 'Gear & Glamour' ? 'gc_turnin' : 'high_value_craft'),
                verdictLabel: relicInfo ? relicInfo.badgeLabel : 'In-Game Catalog',
                verdictReason: relicInfo
                  ? `${relicInfo.series} Relic Weapon (${relicInfo.expansion} Patch ${relicInfo.patchVersion}). Stage ${relicInfo.step}/${relicInfo.totalSteps}: ${relicInfo.stepName}.`
                  : `Resolved from XIVAPI.`,
                isGlamourEligible: Boolean(relicInfo || category === 'Gear & Glamour'),
                isArmoireEligible: false,
                marketBoard: {
                  isTradable: relicInfo ? false : true,
                  marketEstimateGil: relicInfo ? 0 : 2000,
                  vendorSellPrice: 100,
                },
              },
            };

            results.push(item);
            seenIds.add(id);
          }
        }
      }
    } catch (e) {
      // Ignore XIVAPI search errors
    }
  }

  return results;
}

// Batch resolve items from our server proxy with Garland fallback
export async function batchResolveItemsFromServer(itemIds: number[]): Promise<Record<number, Partial<FFXIVItem>>> {
  if (!itemIds || itemIds.length === 0) return {};
  const unique = Array.from(new Set(itemIds.filter((id) => id && id > 0)));
  if (unique.length === 0) return {};

  const resolvedMap: Record<number, Partial<FFXIVItem>> = {};

  try {
    const res = await apiFetch('/api/items/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: unique }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.items) {
        Object.entries(data.items).forEach(([idStr, rawItem]: [string, any]) => {
          const id = Number(idStr);
          const name = rawItem.name || `Item #${id}`;
          if (name.startsWith('Item #')) return; // Do not accept unresolved names
          const cat = mapItemUICategoryToAppCategory(rawItem.category, name);
          const icon = rawItem.icon || getSmartIconFallback(name, id);
          const ilvl = rawItem.itemLevel || 1;
          const equipLevel = rawItem.equipLevel || 0;
          const expAndPatch = getExpansionAndPatchForItem(name, ilvl, equipLevel, rawItem.patchVersion || rawItem.patch);

          const itemObj: Partial<FFXIVItem> = {
            id,
            name,
            icon,
            itemLevel: ilvl,
            equipLevel,
            rarity: rawItem.rarity || 'common',
            category: cat,
            description: rawItem.description || `Final Fantasy XIV item (${name}).`,
            canBeHQ: rawItem.canBeHQ ?? true,
            stackSize: cat === 'Gear & Glamour' ? 1 : 999,
            utility: {
              expansion: expAndPatch.expansion,
              patchVersion: expAndPatch.patchVersion,
              verdict: cat === 'Gear & Glamour' ? 'gc_turnin' : 'high_value_craft',
              verdictLabel: cat === 'Gear & Glamour' ? 'Gear / GC Seals' : 'Crafting / Market',
              verdictReason: `Auto-cataloged item (${cat}).`,
              marketBoard: {
                isTradable: true,
                marketEstimateGil: cat === 'Gear & Glamour' ? 35000 : 1200,
                vendorSellPrice: rawItem.vendorSellPrice || 100,
              },
            },
          };
          resolvedMap[id] = itemObj;
          saveToLocalCache(itemObj as FFXIVItem);
        });
      }
    }
  } catch (e) {
    console.warn('[Item Resolver] Server batch resolve error:', e);
  }

  // Client-side fallback for any IDs still missing
  const missingIds = unique.filter((id) => !resolvedMap[id]);
  if (missingIds.length > 0) {
    await Promise.all(
      missingIds.slice(0, 30).map(async (id) => {
        try {
          const gRes = await fetch(`https://www.garlandtools.org/db/doc/item/en/3/${id}.json`);
          if (gRes.ok) {
            const gData = await gRes.json();
            if (gData && gData.item && gData.item.name) {
              const it = gData.item;
              const name = it.name;
              const iconNum = it.icon;
              const icon = iconNum ? `https://www.garlandtools.org/files/icons/item/${iconNum}.png` : getSmartIconFallback(name, id);
              const ilvl = it.ilvl || 1;
              const equipLevel = it.elvl || 0;
              const cat = it.category || (ilvl > 1 || equipLevel > 0 ? 'Gear & Glamour' : 'Crafting Material');
              const expAndPatch = getExpansionAndPatchForItem(name, ilvl, equipLevel, it.patch);

              const itemObj: Partial<FFXIVItem> = {
                id,
                name,
                icon,
                itemLevel: ilvl,
                equipLevel,
                rarity: it.rarity >= 3 ? 'rare' : 'common',
                category: mapItemUICategoryToAppCategory(cat, name),
                description: `Final Fantasy XIV item (${name}).`,
                canBeHQ: Boolean(it.hq),
                stackSize: cat === 'Gear & Glamour' ? 1 : 999,
                utility: {
                  expansion: expAndPatch.expansion,
                  patchVersion: expAndPatch.patchVersion,
                  verdict: cat === 'Gear & Glamour' ? 'gc_turnin' : 'high_value_craft',
                  verdictLabel: cat === 'Gear & Glamour' ? 'Gear / GC Seals' : 'Crafting / Market',
                  verdictReason: `Auto-cataloged item (${cat}).`,
                  marketBoard: {
                    isTradable: true,
                    marketEstimateGil: cat === 'Gear & Glamour' ? 35000 : 1200,
                    vendorSellPrice: it.price || 100,
                  },
                },
              };
              resolvedMap[id] = itemObj;
              saveToLocalCache(itemObj as FFXIVItem);
            }
          }
        } catch {
          // Ignore Garland fallback errors
        }
      })
    );
  }

  return resolvedMap;
}

// Background batch enrichment for inventory items with session deduplication
const enrichedSlotIds = new Set<string>();

export async function enrichInventoryItems(
  slots: InventorySlot[],
  onUpdate: (updatedSlots: InventorySlot[]) => void,
  dataCenter = 'North-America'
) {
  if (!slots || slots.length === 0) return;

  // Filter slots that haven't been successfully enriched with real names
  const uncheckedSlots = slots.filter((slot) => {
    if (!slot || !slot.id || !slot.item) return false;
    // Always re-check slots that still have placeholder "Item #" names
    if (!slot.item.name || slot.item.name.startsWith('Item #')) return true;
    return !enrichedSlotIds.has(slot.id);
  });
  if (uncheckedSlots.length === 0) return;

  // Mark valid named slots as checked
  slots.forEach((s) => {
    if (s?.id && s.item?.name && !s.item.name.startsWith('Item #')) {
      enrichedSlotIds.add(s.id);
    }
  });

  let hasImmediateFixes = false;
  const immediateSlots = slots.map((slot) => {
    if (!slot || !slot.item) return slot;
    const { item } = slot;
    const hasSpecificName = item.name && item.name.trim() !== '' && !item.name.startsWith('Item #');

    // 1. Instant local database check by ID first
    let dbMatch: FFXIVItem | undefined = undefined;
    if (slot.itemId && slot.itemId > 0) {
      dbMatch = ffxivDbById.get(slot.itemId);
    }
    // 2. Fallback to lookup by Name
    if (!dbMatch && hasSpecificName) {
      dbMatch = ffxivDbByName.get(item.name.toLowerCase().trim());
    }

    if (dbMatch) {
      const isPlaceholderName = !item.name || item.name.startsWith('Item #');
      const isMismatched =
        isPlaceholderName ||
        slot.itemId !== dbMatch.id ||
        item.id !== dbMatch.id ||
        item.icon !== dbMatch.icon ||
        item.category !== dbMatch.category ||
        (dbMatch.itemLevel && item.itemLevel !== dbMatch.itemLevel);

      if (isMismatched) {
        hasImmediateFixes = true;
        return {
          ...slot,
          itemId: dbMatch.id,
          item: {
            ...item,
            ...dbMatch,
            canBeHQ: slot.isHQ ? true : dbMatch.canBeHQ,
            utility: {
              ...dbMatch.utility,
              ...item.utility,
              marketBoard: {
                ...dbMatch.utility.marketBoard,
                ...(item.utility?.marketBoard || {}),
              },
            },
          },
        };
      }
    }
    return slot;
  });

  if (hasImmediateFixes) {
    onUpdate(immediateSlots);
  }

  const currentWorkingSlots = hasImmediateFixes ? immediateSlots : slots;
  
  // Identify all slots that are missing names (Item #...) or missing icons
  const slotsNeedingServerResolve = currentWorkingSlots.filter((slot) => {
    if (!slot || !slot.item) return false;
    const { item } = slot;
    const isUnnamed = !item.name || item.name.startsWith('Item #');
    const isMissingIcon = !item.icon || item.icon.trim() === '' || item.icon.includes('020000/020001.png');
    return isUnnamed || isMissingIcon;
  });

  if (slotsNeedingServerResolve.length > 0) {
    const idsToResolve = slotsNeedingServerResolve.map((s) => s.itemId);
    const resolvedBatch = await batchResolveItemsFromServer(idsToResolve);
    
    if (Object.keys(resolvedBatch).length > 0) {
      const updatedAfterBatch = currentWorkingSlots.map((slot) => {
        const resolved = resolvedBatch[slot.itemId];
        if (resolved && resolved.name && !resolved.name.startsWith('Item #')) {
          return {
            ...slot,
            itemId: resolved.id || slot.itemId,
            item: {
              ...slot.item,
              ...resolved,
              utility: {
                ...slot.item.utility,
                ...(resolved.utility || {}),
                marketBoard: {
                  ...slot.item.utility?.marketBoard,
                  ...(resolved.utility?.marketBoard || {}),
                },
              },
            },
          };
        }
        return slot;
      });
      onUpdate(updatedAfterBatch);
      // Continue with updatedAfterBatch as working slots for any remaining thumbnails/market price fetches
      currentWorkingSlots.splice(0, currentWorkingSlots.length, ...updatedAfterBatch);
    }
  }

  // Find slots that still need remote enrichment
  const slotsToEnrich = currentWorkingSlots.filter((slot) => {
    if (!slot || !slot.item) return false;
    const { item } = slot;

    const dbMatch = FFXIV_DATABASE.find((dbItem) => dbItem.name.toLowerCase() === item.name.toLowerCase());
    if (dbMatch && dbMatch.icon && !dbMatch.icon.includes('020000/020001.png')) return false;

    const hasMissingIcon = !item.icon || item.icon.trim() === '' || item.icon.includes('020000/020001.png');
    const isSuspectOreIcon =
      Boolean(
        item.icon &&
        (item.icon.includes('21203') || item.icon.includes('021000/021203')) &&
        item.category !== 'Crafting Material' &&
        !item.name.toLowerCase().includes('ore')
      );
    const isGear = item.category === 'Gear & Glamour';
    const hasSuspectIlvl = isGear && (item.itemLevel === 1 || item.itemLevel === 400);

    return hasMissingIcon || isSuspectOreIcon || hasSuspectIlvl;
  });

  if (slotsToEnrich.length === 0) return;

  const updatedSlotsMap = new Map<string, InventorySlot>();

  // Process in small batches of 5 items
  for (let i = 0; i < Math.min(slotsToEnrich.length, 25); i += 5) {
    const chunk = slotsToEnrich.slice(i, i + 5);
    await Promise.all(
      chunk.map(async (slot) => {
        try {
          const liveData = await fetchLiveItemData(slot.itemId, slot.item.name, dataCenter);
          if (liveData) {
            const enrichedSlot: InventorySlot = {
              ...slot,
              itemId: liveData.id || slot.itemId,
              item: {
                ...slot.item,
                ...liveData,
                utility: {
                  ...slot.item.utility,
                  ...(liveData.utility || {}),
                  marketBoard: {
                    ...slot.item.utility?.marketBoard,
                    ...(liveData.utility?.marketBoard || {}),
                  },
                },
              },
            };
            updatedSlotsMap.set(slot.id, enrichedSlot);
          }
        } catch (e) {
          // Ignore individual sync errors
        }
      })
    );
  }

  if (updatedSlotsMap.size > 0) {
    const finalSlots = currentWorkingSlots.map((s) => updatedSlotsMap.get(s.id) || s);
    onUpdate(finalSlots);
  }
}

// Helper to extract items from any nested or multi-container payload (Bags, Saddlebag, Retainers, Armory, etc.)
export function extractAllInventoryItems(payload: any): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  const collected: any[] = [];

  const containerSections = [
    { keys: ['saddleBag', 'saddlebag', 'SaddleBag', 'Saddlebag', 'chocoboSaddleBag', 'chocoboSaddlebag', 'ChocoboSaddleBag', 'ChocoboSaddlebag', 'chocobo', 'Chocobo', 'csb', 'CSB', 'saddleBags', 'SaddleBags'], defaultLoc: 'saddlebag' },
    { keys: ['armouryChest', 'armoryChest', 'ArmouryChest', 'ArmoryChest', 'armoury', 'armory', 'Armoury', 'Armory', 'equipment', 'Equipment', 'gear', 'Gear'], defaultLoc: 'armory_chest' },
    { keys: ['freeCompany', 'FreeCompany', 'fcChest', 'FcChest', 'fcInventory', 'companyChest'], defaultLoc: 'fc_chest' },
    { keys: ['glamourDresser', 'GlamourDresser', 'dresser', 'miragePrismBox', 'mirageBox'], defaultLoc: 'glamour_dresser' },
    { keys: ['armoire', 'Armoire', 'cabinet', 'Cabinet'], defaultLoc: 'armoire' },
    { keys: ['inventory', 'Inventory', 'mainInventory', 'MainInventory', 'bags', 'Bags', 'playerInventory', 'bagItems'], defaultLoc: 'inventory_1' },
    { keys: ['bag0', 'Bag0', 'inv0', 'Inv0', 'tab0', 'Tab0', 'page0', 'Page0'], defaultLoc: 'inventory_1' },
    { keys: ['bag1', 'Bag1', 'inv1', 'Inv1', 'tab1', 'Tab1', 'page1', 'Page1'], defaultLoc: 'inventory_1' },
    { keys: ['bag2', 'Bag2', 'inv2', 'Inv2', 'tab2', 'Tab2', 'page2', 'Page2'], defaultLoc: 'inventory_2' },
    { keys: ['bag3', 'Bag3', 'inv3', 'Inv3', 'tab3', 'Tab3', 'page3', 'Page3'], defaultLoc: 'inventory_3' },
    { keys: ['bag4', 'Bag4', 'inv4', 'Inv4', 'tab4', 'Tab4', 'page4', 'Page4'], defaultLoc: 'inventory_4' },
    { keys: ['saddleBag0', 'SaddleBag0', 'saddlebag0', 'saddle0', 'Saddle0'], defaultLoc: 'saddlebag' },
    { keys: ['saddleBag1', 'SaddleBag1', 'saddlebag1', 'saddle1', 'Saddle1'], defaultLoc: 'saddlebag' },
  ];

  const processedKeys = new Set(['character', 'Character', 'player', 'Player', 'playerName', 'PlayerName', 'world', 'World', 'server', 'Server', 'worldName', 'WorldName', 'timestamp', 'Timestamp', 'receivedAt', 'type', 'Type', 'channel', 'Channel']);

  // 1. Process container sections
  for (const section of containerSections) {
    for (const key of section.keys) {
      if (Array.isArray(payload[key])) {
        processedKeys.add(key);
        for (const item of payload[key]) {
          if (item && typeof item === 'object') {
            const rawSlot = typeof item.slot === 'number' ? item.slot : typeof item.Slot === 'number' ? item.Slot : undefined;
            let computedLoc = item.location || item.Location || item.container || item.Container || item.bag || item.Bag;
            if (!computedLoc) {
              if (section.defaultLoc === 'inventory_1' && typeof rawSlot === 'number') {
                if (rawSlot >= 105) computedLoc = 'inventory_4';
                else if (rawSlot >= 70) computedLoc = 'inventory_3';
                else if (rawSlot >= 35) computedLoc = 'inventory_2';
                else computedLoc = 'inventory_1';
              } else {
                computedLoc = section.defaultLoc;
              }
            }
            collected.push({
              ...item,
              location: computedLoc,
              armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
            });
          }
        }
      }
    }
  }

  // 2. Process retainers
  const retainerKeys = ['retainers', 'Retainers', 'retainerItems', 'RetainerItems', 'retainerInventory', 'RetainerInventory'];
  for (const rKey of retainerKeys) {
    if (payload[rKey]) {
      processedKeys.add(rKey);
      if (Array.isArray(payload[rKey])) {
        payload[rKey].forEach((ret: any, rIdx: number) => {
          const retLoc = `retainer_${rIdx + 1}`;
          const rName = ret.name || ret.Name || ret.retainerName || ret.RetainerName || `Retainer ${rIdx + 1}`;
          const retItems = Array.isArray(ret.items) ? ret.items : Array.isArray(ret.Items) ? ret.Items : Array.isArray(ret.inventory) ? ret.inventory : Array.isArray(ret) ? ret : [];
          for (const item of retItems) {
            if (item && typeof item === 'object') {
              collected.push({
                ...item,
                retainerName: item.retainerName || item.RetainerName || rName,
                location: item.location || item.Location || retLoc,
                armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
              });
            }
          }
        });
      } else if (typeof payload[rKey] === 'object') {
        Object.entries(payload[rKey]).forEach(([retName, retData]: [string, any], rIdx: number) => {
          const retLoc = `retainer_${rIdx + 1}`;
          const rName = (retData && typeof retData === 'object' && (retData.name || retData.Name || retData.retainerName || retData.RetainerName)) || retName || `Retainer ${rIdx + 1}`;
          const retItems = Array.isArray(retData) ? retData : (retData && typeof retData === 'object' && Array.isArray(retData.items)) ? retData.items : [];
          for (const item of retItems) {
            if (item && typeof item === 'object') {
              collected.push({
                ...item,
                retainerName: item.retainerName || item.RetainerName || rName,
                location: item.location || item.Location || retLoc,
                armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
              });
            }
          }
        });
      }
    }
  }

  // 3. Generic items / data.items / payload.items
  const genericListKeys = ['items', 'Items', 'slots', 'Slots'];
  for (const gKey of genericListKeys) {
    if (Array.isArray(payload[gKey])) {
      processedKeys.add(gKey);
      for (const item of payload[gKey]) {
        if (item && typeof item === 'object') {
          const locStr = String(item.location ?? item.Location ?? '').toLowerCase();
          // Exclude equipped gear from general inventory collection
          if (locStr === 'equipped' || locStr === 'gear_equipped' || locStr.includes('currently_equipped')) {
            continue;
          }
          collected.push({
            ...item,
            armorySlot: item.armorySlot || item.ArmorySlot || item.compartment || item.Compartment,
          });
        }
      }
    }
  }

  if (payload.data && typeof payload.data === 'object') {
    const dataItems = extractAllInventoryItems(payload.data);
    collected.push(...dataItems);
  }
  if (payload.payload && typeof payload.payload === 'object') {
    const payloadItems = extractAllInventoryItems(payload.payload);
    collected.push(...payloadItems);
  }

  // 4. Any remaining unhandled array properties that look like item arrays
  for (const [key, val] of Object.entries(payload)) {
    if (!processedKeys.has(key) && Array.isArray(val) && val.length > 0) {
      const isItemArray = val.some((it: any) => it && typeof it === 'object' && (it.itemId || it.ItemId || it.id || it.Id || it.name || it.Name));
      if (isItemArray) {
        collected.push(...val);
      }
    }
  }

  return collected;
}
