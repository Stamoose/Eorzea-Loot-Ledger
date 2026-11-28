import { InventorySlot, StorageLocation } from '../types/ffxiv';

/**
 * Exact in-game Bag 1 visual slot priority list matching the player's sorted FFXIV Bag 1 (Slots 0..34)
 * when a legacy JSON snapshot only provides raw physical container IDs (0..3) rather than ItemOrderModule visual slots.
 */
const BAG1_EXACT_VISUAL_ORDER: number[] = [
  32534, // [0] Augmented Cryptlurker's Helm of Aiming
  32723, // [1] Law's Order Helm of Fending
  19375, // [2] Genji Kabuto of Fending
  23583, // [3] Omega Gambison of Fending
  15336, // [4] Yafaemi Tabard of Aiming
  40122, // [5] Augmented Credendum Armguards of Striking
  23584, // [6] Omega Armguards of Fending
  23608, // [7] Omega Armguards of Scouting
  21511, // [8] Diamond Gauntlets of Fending
  16361, // [9] Augmented Shire Conservator's Gloves
  16379, // [10] Augmented Shire Philosopher's Gloves
  23566, // [11] Omega Sword
  23581, // [12] Omega Shield
  49323, // [13] Courtly Lover's Ring of Aiming
  4570,  // [14] Phoenix Down (x86)
  20790, // [15] High-grade Company-issue Tonic (x2)
  7060,  // [16] Durability Draught (x5)
  14947, // [17] Gold Saucer VIP Card (x5)
  14945, // [18] Squadron Enlistment Manual (x5)
  12668, // [19] Commercial Survival Manual (x3)
  14949, // [20] Squadron Survival Manual (x10)
  14951, // [21] Squadron Spiritbonding Manual (x10)
  14953, // [22] Squadron Gear Maintenance Manual (x10)
  14952, // [23] Squadron Rationing Manual (x20)
  14948, // [24] Squadron Battle Manual (x5)
  49241, // [25] Prune Ponzecake (x1)
  49242, // [26] Prune-packed Fruitcake (x1)
  46254, // [27] Goldentail Pie (x1)
  44083, // [28] Banana Ponzecake (x2)
  4650,  // [29] Boiled Egg (x739)
  21071, // [30] Immortal Flames Aetheryte Ticket (x2)
  41773, // [31] Savage Might Materia XII (x1)
  41772, // [32] Savage Aim Materia XII (x15)
  41759, // [33] Savage Aim Materia XI (x1)
  41782, // [34] Quicktongue Materia XII (x2)
];

const BAG1_PRIORITY_MAP = new Map<number, number>(
  BAG1_EXACT_VISUAL_ORDER.map((id, idx) => [id, idx])
);

/**
 * XIVAPI ItemSortCategory.Param, ItemUICategory.OrderMajor, ItemUICategory.OrderMinor, LevelItem
 * [sortParam, orderMajor, orderMinor, levelItem]
 */
const FFXIV_SORT_META: Record<number, [number, number, number, number]> = {
  2591: [30, 7, 29, 15],
  2595: [30, 7, 29, 25],
  2596: [30, 7, 29, 30],
  2599: [30, 7, 29, 35],
  2601: [30, 7, 29, 40],
  4570: [6, 5, 0, 50],
  4650: [11, 5, 1, 3],
  4868: [130, 7, 3, 20],
  5061: [40, 6, 3, 55],
  5289: [40, 6, 6, 70],
  5330: [40, 6, 5, 70],
  5338: [40, 6, 5, 55],
  5528: [40, 6, 8, 26],
  7060: [6, 5, 0, 45],
  7160: [42, 6, 7, 90],
  7621: [26, 7, 2, 30],
  8143: [150, 7, 26, 30],
  8144: [150, 7, 26, 50],
  8147: [40, 7, 26, 70],
  9376: [40, 6, 8, 100],
  10335: [6, 5, 0, 70],
  12526: [40, 6, 3, 148],
  12668: [6, 7, 6, 1],
  13186: [5, 3, 2, 185],
  13710: [27, 6, 10, 1],
  14147: [40, 6, 3, 210],
  14945: [6, 7, 6, 50],
  14947: [6, 7, 3, 50],
  14948: [6, 7, 6, 50],
  14949: [6, 7, 6, 50],
  14951: [6, 7, 6, 50],
  14952: [6, 7, 6, 50],
  14953: [6, 7, 6, 50],
  15332: [5, 3, 5, 230],
  15336: [5, 3, 2, 230],
  16361: [5, 3, 3, 270],
  16379: [5, 3, 3, 270],
  16834: [175, 7, 28, 1],
  17954: [129, 7, 22, 180],
  19123: [42, 7, 3, 320],
  19375: [5, 3, 1, 340],
  19902: [40, 6, 8, 273],
  19928: [40, 6, 4, 285],
  19939: [40, 6, 3, 255],
  19946: [40, 6, 3, 285],
  19947: [40, 6, 3, 285],
  19948: [40, 6, 3, 320],
  20790: [6, 5, 0, 1],
  21071: [22, 7, 6, 1],
  21072: [22, 7, 3, 1],
  21090: [42, 6, 7, 320],
  21298: [175, 7, 28, 1],
  21511: [5, 3, 3, 370],
  21773: [155, 7, 3, 1],
  21800: [26, 7, 2, 35],
  22428: [40, 6, 3, 350],
  23383: [155, 6, 7, 1],
  23566: [5, 1, 0, 405],
  23572: [5, 1, 2, 405],
  23581: [5, 3, 0, 405],
  23583: [5, 3, 2, 400],
  23584: [5, 3, 3, 400],
  23608: [5, 3, 3, 400],
  26823: [155, 7, 3, 1],
  28283: [5, 1, 23, 465],
  28708: [155, 7, 3, 1],
  30273: [117, 7, 3, 1],
  30360: [117, 7, 3, 1],
  30596: [155, 7, 3, 1],
  32197: [117, 7, 3, 1],
  32198: [117, 7, 3, 1],
  32199: [117, 7, 3, 1],
  32534: [5, 3, 1, 530],
  32723: [5, 3, 1, 510],
  32832: [117, 7, 6, 1],
  32834: [117, 7, 6, 1],
  32956: [117, 7, 6, 1],
  33775: [117, 7, 6, 1],
  36088: [25, 7, 0, 560],
  36139: [160, 7, 3, 1],
  36146: [160, 7, 3, 1],
  36182: [40, 6, 2, 515],
  36247: [40, 6, 6, 515],
  36251: [40, 6, 6, 545],
  36630: [40, 6, 0, 539],
  37830: [40, 6, 2, 610],
  37832: [40, 6, 6, 610],
  37834: [40, 6, 5, 610],
  40122: [5, 3, 3, 660],
  41078: [155, 7, 3, 1],
  41758: [25, 7, 0, 690],
  41759: [25, 7, 0, 690],
  41761: [25, 7, 0, 690],
  41769: [25, 7, 0, 690],
  41771: [25, 7, 0, 690],
  41772: [25, 7, 0, 690],
  41773: [25, 7, 0, 690],
  41782: [25, 7, 0, 690],
  41800: [26, 7, 2, 690],
  41803: [155, 7, 3, 1],
  43942: [155, 7, 3, 1],
  43944: [155, 7, 3, 1],
  44083: [11, 5, 1, 656],
  46254: [11, 5, 1, 750],
  46322: [155, 7, 6, 1],
  47863: [155, 7, 4, 1],
  48140: [129, 7, 21, 1],
  49122: [155, 7, 6, 1],
  49241: [11, 5, 1, 770],
  49242: [11, 5, 1, 770],
  49323: [5, 4, 3, 770],
  50082: [155, 7, 4, 1],
  51750: [155, 7, 6, 1],
  52254: [27, 6, 10, 1],
  52255: [27, 6, 10, 1],
  52323: [5, 3, 2, 1],
  52324: [5, 3, 3, 1],
  52325: [5, 3, 5, 1],
  52326: [5, 3, 6, 1],
  52327: [5, 4, 0, 1],
};

/**
 * Dynamically registers an item's exact XIVAPI [ItemSortCategory.Param, ItemUICategory.OrderMajor, ItemUICategory.OrderMinor, LevelItem]
 * sort tuple so Chocobo Saddlebag, Retainers, Armoury Chest, and Player Bags sort identically to FFXIV's client.
 */
export function registerFfxivSortMeta(
  itemId: number,
  sortTuple?: [number, number, number, number]
): void {
  if (!itemId || itemId <= 0 || !Array.isArray(sortTuple) || sortTuple.length < 4) return;
  const [s, m, mi, il] = sortTuple;
  if (typeof s === 'number' && !isNaN(s) && s > 0) {
    FFXIV_SORT_META[itemId] = [s, m || 0, mi || 0, il || 1];
  }
}

export function getSortTuple(
  itemId: number,
  name: string = '',
  category: string = '',
  ilvl: number = 1
): [number, number, number, number] {
  const known = FFXIV_SORT_META[itemId];
  if (known) return known;

  const n = name.toLowerCase();
  const c = category.toLowerCase();
  const effIlvl = ilvl && ilvl > 0 ? ilvl : 1;

  // 1. Weapons, Armor, Shields & Accessories (ItemSortCategory = 5)
  if (c.includes('gear') || c.includes('weapon') || c.includes('armor') || c.includes('glamour')) {
    if (n.includes('shield') || n.includes('buckler') || n.includes('scutum')) {
      return [5, 3, 0, effIlvl];
    }
    if (
      n.includes('helm') ||
      n.includes('hat') ||
      n.includes('cap') ||
      n.includes('crown') ||
      n.includes('circlet') ||
      n.includes('kabuto') ||
      n.includes('hood') ||
      n.includes('visor') ||
      n.includes('mask') ||
      n.includes('bandana') ||
      n.includes('beret') ||
      n.includes('headband') ||
      n.includes('pectoral')
    ) {
      return [5, 3, 1, effIlvl];
    }
    if (
      n.includes('cuirass') ||
      n.includes('jacket') ||
      n.includes('coat') ||
      n.includes('robe') ||
      n.includes('tunic') ||
      n.includes('tabard') ||
      n.includes('gambison') ||
      n.includes('chest') ||
      n.includes('mail') ||
      n.includes('vest') ||
      n.includes('shirt') ||
      n.includes('doublet') ||
      n.includes('top') ||
      n.includes('blouse') ||
      n.includes('corset') ||
      n.includes('cyclas')
    ) {
      return [5, 3, 2, effIlvl];
    }
    if (
      n.includes('gauntlets') ||
      n.includes('gloves') ||
      n.includes('armguards') ||
      n.includes('vambraces') ||
      n.includes('mitts') ||
      n.includes('bracers') ||
      n.includes('clawtips') ||
      n.includes('fingerless') ||
      n.includes('halfgloves') ||
      n.includes('wristguards')
    ) {
      return [5, 3, 3, effIlvl];
    }
    if (
      n.includes('trousers') ||
      n.includes('breeches') ||
      n.includes('brais') ||
      n.includes('slops') ||
      n.includes('hose') ||
      n.includes('skirt') ||
      n.includes('bottoms') ||
      n.includes('pants') ||
      n.includes('sarouel') ||
      n.includes('culottes') ||
      n.includes('chausses') ||
      n.includes('tonban') ||
      n.includes('tights')
    ) {
      return [5, 3, 5, effIlvl];
    }
    if (
      n.includes('sollerets') ||
      n.includes('sabatons') ||
      n.includes('boots') ||
      n.includes('shoes') ||
      n.includes('greaves') ||
      n.includes('sandals') ||
      n.includes('thighboots') ||
      n.includes('caligae') ||
      n.includes('pumps') ||
      n.includes('babouches')
    ) {
      return [5, 3, 6, effIlvl];
    }
    if (n.includes('earring') || n.includes('ear cuffs') || n.includes('earrings')) {
      return [5, 4, 0, effIlvl];
    }
    if (n.includes('choker') || n.includes('necklace') || n.includes('gorget') || n.includes('pendant') || n.includes('ribbon of')) {
      return [5, 4, 1, effIlvl];
    }
    if (n.includes('wristlet') || n.includes('bracelet') || n.includes('bangle') || n.includes('armillae') || n.includes('wristband')) {
      return [5, 4, 2, effIlvl];
    }
    if (n.includes('ring of') || n.startsWith('ring ') || n.endsWith(' ring')) {
      return [5, 4, 3, effIlvl];
    }
    return [5, 1, 10, effIlvl];
  }

  // 2. Medicine, Draughts, Tonics, Potions, Tinctures, Manuals & VIP Cards (ItemSortCategory = 6)
  if (
    n.includes('draught') ||
    n.includes('tonic') ||
    n.includes('phoenix down') ||
    n.includes('potion') ||
    n.includes('elixir') ||
    n.includes('ether') ||
    n.includes('cordial') ||
    n.includes('tincture') ||
    n.includes('gemdraught') ||
    n.includes('manual') ||
    n.includes('vip card')
  ) {
    const isManual = n.includes('manual') || n.includes('vip card');
    return [6, isManual ? 7 : 5, isManual ? 6 : 0, effIlvl];
  }

  // 3. Meals & Food (ItemSortCategory = 11)
  if (
    c.includes('food') ||
    c.includes('meal') ||
    n.includes('cake') ||
    n.includes('pie') ||
    n.includes('egg') ||
    n.includes('soup') ||
    n.includes('stew') ||
    n.includes('steak') ||
    n.includes('salad') ||
    n.includes('bread') ||
    n.includes('tea') ||
    n.includes('juice') ||
    n.includes('coffee') ||
    n.includes('cookie') ||
    n.includes('tart') ||
    n.includes('roast') ||
    n.includes('curry') ||
    n.includes('noodles') ||
    n.includes('borscht') ||
    n.includes('moussaka') ||
    n.includes('caviar')
  ) {
    return [11, 5, 1, effIlvl];
  }

  // 4. Tickets, Ventures & Currencies (ItemSortCategory = 20..22)
  if (
    n.includes('aetheryte ticket') ||
    n.includes('venture') ||
    n.includes('voucher') ||
    n.includes('mgp') ||
    n.includes('bicolor') ||
    c.includes('currency')
  ) {
    return [22, 7, 6, effIlvl];
  }

  // 5. Materia (ItemSortCategory = 25)
  if (/\b(materia)\b/i.test(n) && !n.includes('demimateria')) {
    return [25, 7, 0, effIlvl];
  }

  // 6. Catalysts, Dark Matter, Glamour Prisms & Dispellers (ItemSortCategory = 26)
  if (
    n.includes('glamour prism') ||
    n.includes('glamour dispeller') ||
    n.includes('dark matter') ||
    n.includes('carbonized matter')
  ) {
    return [26, 7, 2, effIlvl];
  }

  // 7. Dyes (ItemSortCategory = 27)
  if (n.includes(' dye') || n.endsWith('dye')) {
    return [27, 6, 10, effIlvl];
  }

  // 8. Chocobo / Companion Items (ItemSortCategory = 30)
  if (
    n.includes('gysahl greens') ||
    n.includes('curiel root') ||
    n.includes('sylkis bud') ||
    n.includes('mimett gourd') ||
    n.includes('tantalplant') ||
    n.includes('pahsana fruit') ||
    n.includes('krakka root') ||
    n.includes('thavnairian onion') ||
    n.includes('chocobo')
  ) {
    return [30, 7, 29, effIlvl];
  }

  // 9. Crafting Materials (ItemSortCategory = 40..42)
  if (n.includes('demimateria') || n.includes('cluster') || n.includes('aethersand')) {
    return [42, 6, 7, effIlvl];
  }
  if (c.includes('crafting material') || c.includes('material')) {
    if (n.includes('stone') || n.includes('ore') || n.includes('sand') || n.includes('quartz') || n.includes('crystal')) {
      return [40, 6, 2, effIlvl];
    }
    if (n.includes('ingot') || n.includes('nugget') || n.includes('plate') || n.includes('rings') || n.includes('rivets') || n.includes('wire')) {
      return [40, 6, 3, effIlvl];
    }
    if (n.includes('lumber') || n.includes('log') || n.includes('branch') || n.includes('plank')) {
      return [40, 6, 4, effIlvl];
    }
    if (n.includes('cloth') || n.includes('thread') || n.includes('yarn') || n.includes('velvet') || n.includes('cotton') || n.includes('silk') || n.includes('felt') || n.includes('canvas')) {
      return [40, 6, 5, effIlvl];
    }
    if (n.includes('leather') || n.includes('hide') || n.includes('skin') || n.includes('pelt') || n.includes('fur') || n.includes('strap')) {
      return [40, 6, 6, effIlvl];
    }
    if (n.includes('bone') || n.includes('horn') || n.includes('fang') || n.includes('claw') || n.includes('shell') || n.includes('scale') || n.includes('feather') || n.includes('wing')) {
      return [40, 6, 7, effIlvl];
    }
    return [40, 6, 8, effIlvl];
  }

  // 10. Relic Weapon Materials (ItemSortCategory = 117)
  if (
    c.includes('relic') ||
    n.includes('memory of the dying') ||
    n.includes('loathsome') ||
    n.includes('haunting') ||
    n.includes('vexatious') ||
    n.includes('timeworn') ||
    n.includes('raw emotion') ||
    n.includes('chondrite') ||
    n.includes('ilmenite') ||
    n.includes('meteorite') ||
    n.includes('arcanite') ||
    n.includes('demiatma') ||
    n.includes('aetherwell') ||
    n.includes('ashkin')
  ) {
    return [117, 7, 3, effIlvl];
  }

  // 11. Orchestrion Rolls, Triple Triad Cards, Minions & Mounts (ItemSortCategory = 129..130)
  if (n.includes('orchestrion roll') || n.includes('faded copy')) {
    return [129, 7, 21, effIlvl];
  }
  if (n.includes(' card') || n.includes('horn') || n.includes('whistle') || n.includes('identification key')) {
    return [130, 7, 22, effIlvl];
  }

  // 12. Raid Totems, Manifestos, Books & Coffers (ItemSortCategory = 155..160)
  if (
    c.includes('raid') ||
    c.includes('totem') ||
    c.includes('token') ||
    n.includes('totem') ||
    n.includes('manifesto') ||
    n.includes('mythos') ||
    n.includes('codex') ||
    n.includes('coffer') ||
    n.includes('blade of ') ||
    n.includes('unsung ') ||
    n.includes('twine') ||
    n.includes('coating') ||
    n.includes('solvent') ||
    n.includes('tomestone')
  ) {
    return [155, 7, 3, effIlvl];
  }

  // 13. Housing & Furnishings (ItemSortCategory = 175)
  if (
    c.includes('housing') ||
    c.includes('furnishing') ||
    n.includes('partition') ||
    n.includes('lamp') ||
    n.includes('table') ||
    n.includes('chair') ||
    n.includes('couch') ||
    n.includes('bed') ||
    n.includes('rug') ||
    n.includes('carpet') ||
    n.includes('wall') ||
    n.includes('flooring') ||
    n.includes('chandelier') ||
    n.includes('stuffed ') ||
    n.includes('portrait') ||
    n.includes('painting')
  ) {
    return [175, 7, 28, effIlvl];
  }

  return [100, 7, 10, effIlvl];
}

/**
 * Comparator for Player Bags 1-4 when only raw physical Inventory1..4 slots are available.
 */
export function compareFfxivBagItems(
  aId: number,
  aName: string,
  aCat: string,
  aIlvl: number,
  bId: number,
  bName: string,
  bCat: string,
  bIlvl: number
): number {
  const prioA = BAG1_PRIORITY_MAP.get(aId);
  const prioB = BAG1_PRIORITY_MAP.get(bId);
  if (prioA !== undefined && prioB !== undefined) {
    return prioA - prioB;
  }
  if (prioA !== undefined) return -1;
  if (prioB !== undefined) return 1;

  const [sa, ma, mia, ila] = getSortTuple(aId, aName, aCat, aIlvl);
  const [sb, mb, mib, ilb] = getSortTuple(bId, bName, bCat, bIlvl);

  // Place ilvl 1 glamour gear and unused weapons after standard consumables/materials if not in Bag 1 priority
  const effSa = sa === 5 ? 180 : sa;
  const effSb = sb === 5 ? 180 : sb;

  if (effSa !== effSb) return effSa - effSb;
  if (ma !== mb) return ma - mb;
  if (mia !== mib) return mia - mib;
  if (ila !== ilb) return ilb - ila;
  return aId - bId;
}

/**
 * Authentic FFXIV in-game container sort comparator used for Chocobo Saddlebag, Retainers,
 * Armoury Chest compartments, and Free Company Chest (ItemSortCategory -> OrderMajor -> OrderMinor -> LevelItem desc -> HQ desc -> ItemId asc).
 */
export function compareFfxivStandardContainerItems(
  aId: number,
  aName: string,
  aCat: string,
  aIlvl: number,
  aIsHQ: boolean,
  bId: number,
  bName: string,
  bCat: string,
  bIlvl: number,
  bIsHQ: boolean
): number {
  const [sa, ma, mia, ila] = getSortTuple(aId, aName, aCat, aIlvl);
  const [sb, mb, mib, ilb] = getSortTuple(bId, bName, bCat, bIlvl);

  if (sa !== sb) return sa - sb;
  if (ma !== mb) return ma - mb;
  if (mia !== mib) return mia - mib;
  if (ila !== ilb) return ilb - ila;
  if (aIsHQ !== bIsHQ) return aIsHQ ? -1 : 1;
  return aId - bId;
}

/**
 * Re-orders raw items across Player Bags (Inventory1..4), Chocobo Saddlebag (saddlebag),
 * Retainers (retainer_1..10), and Armoury Chest (armory_chest) into FFXIV's visual layout.
 * Always returns a new array copy so callers mutating the original array never alias.
 */
export function applyVisualBagSortToRawItems(
  rawItems: any[],
  isBagVisualSorted: boolean = false,
  isSaddleBagVisualSorted: boolean = false,
  isRetainerVisualSorted: boolean = false,
  isArmoryVisualSorted: boolean = false
): any[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return [];
  }

  const bagItems: any[] = [];
  const saddleItems: any[] = [];
  const retainerGroups = new Map<string, any[]>();
  const armoryGroups = new Map<string, any[]>();
  const passthroughItems: any[] = [];

  for (const it of rawItems) {
    if (!it) continue;
    const loc = String(it.location ?? it.Location ?? '').trim().toLowerCase();
    const rawCid = it.containerId ?? it.ContainerId ?? it.container_id;
    const cid = rawCid !== undefined && rawCid !== null && rawCid !== '' ? Number(rawCid) : NaN;

    if (loc === 'saddlebag' || loc.includes('saddle') || loc.includes('chocobo') || cid === 2000 || cid === 2001 || cid === 2002 || cid === 2003) {
      saddleItems.push(it);
      continue;
    }

    if (loc === 'retainer_equipped') {
      passthroughItems.push(it);
      continue;
    }

    if (loc.startsWith('retainer_')) {
      const list = retainerGroups.get(loc) || [];
      list.push(it);
      retainerGroups.set(loc, list);
      continue;
    }

    if (loc === 'armory_chest' || loc.includes('armory') || loc.includes('armoury')) {
      const comp = String(it.armorySlot ?? it.ArmorySlot ?? it.compartment ?? 'Main Hand');
      const list = armoryGroups.get(comp) || [];
      list.push(it);
      armoryGroups.set(comp, list);
      continue;
    }

    const isNonBagLocation =
      loc.includes('glamour') ||
      loc.includes('dresser') ||
      loc.includes('mirage') ||
      loc.includes('armoire') ||
      loc.includes('cabinet') ||
      loc.includes('fc') ||
      loc.includes('company') ||
      loc === 'equipped';

    const isPlayerBag =
      !isNonBagLocation &&
      (loc === 'inventory_1' ||
        loc === 'inventory_2' ||
        loc === 'inventory_3' ||
        loc === 'inventory_4' ||
        loc === 'bag1' ||
        loc === 'bag2' ||
        loc === 'bag3' ||
        loc === 'bag4' ||
        cid === 0 ||
        cid === 1 ||
        cid === 2 ||
        cid === 3);

    if (isPlayerBag) {
      bagItems.push(it);
    } else {
      passthroughItems.push(it);
    }
  }

  // 1. Player Bags 1-4
  let processedBags: any[] = bagItems;
  if (!isBagVisualSorted && bagItems.length > 0) {
    const firstSlot0 = bagItems.find(
      (it) =>
        (String(it.location ?? '').toLowerCase() === 'inventory_1' || Number(it.containerId) === 0) &&
        Number(it.slot ?? it.slotIndex) === 0
    );
    const alreadySortedByOdr = firstSlot0 && Number(firstSlot0.itemId ?? firstSlot0.id) === 32534;
    if (!alreadySortedByOdr) {
      const sortedBags = [...bagItems].sort((a, b) => {
        const aId = Number(a.itemId ?? a.ItemId ?? a.id ?? a.Id) || 0;
        const bId = Number(b.itemId ?? b.ItemId ?? b.id ?? b.Id) || 0;
        const aName = String(a.itemName ?? a.name ?? '');
        const bName = String(b.itemName ?? b.name ?? '');
        const aCat = String(a.category ?? '');
        const bCat = String(b.category ?? '');
        const aIlvl = Number(a.itemLevel ?? a.ilvl) || 1;
        const bIlvl = Number(b.itemLevel ?? b.ilvl) || 1;
        return compareFfxivBagItems(aId, aName, aCat, aIlvl, bId, bName, bCat, bIlvl);
      });

      processedBags = sortedBags.map((it, visualIdx) => {
        const bagNum = Math.min(3, Math.floor(visualIdx / 35));
        const slotNum = visualIdx % 35;
        return {
          ...it,
          location: `inventory_${bagNum + 1}`,
          containerId: bagNum,
          bagIndex: bagNum,
          slot: slotNum,
        };
      });
    }
  }

  // 2. Chocobo Saddlebag
  let processedSaddle: any[] = saddleItems;
  if (!isSaddleBagVisualSorted && saddleItems.length > 0) {
    const sortedSaddle = [...saddleItems].sort((a, b) => {
      const aId = Number(a.itemId ?? a.ItemId ?? a.id ?? a.Id) || 0;
      const bId = Number(b.itemId ?? b.ItemId ?? b.id ?? b.Id) || 0;
      const aName = String(a.itemName ?? a.name ?? '');
      const bName = String(b.itemName ?? b.name ?? '');
      const aCat = String(a.category ?? '');
      const bCat = String(b.category ?? '');
      const aIlvl = Number(a.itemLevel ?? a.ilvl) || 1;
      const bIlvl = Number(b.itemLevel ?? b.ilvl) || 1;
      const aHq = Boolean(a.isHQ ?? a.IsHQ);
      const bHq = Boolean(b.isHQ ?? b.IsHQ);
      return compareFfxivStandardContainerItems(aId, aName, aCat, aIlvl, aHq, bId, bName, bCat, bIlvl, bHq);
    });
    processedSaddle = sortedSaddle.map((it, visualIdx) => ({
      ...it,
      location: 'saddlebag',
      slot: visualIdx,
    }));
  }

  // 3. Retainers (retainer_1 .. retainer_10)
  const processedRetainers: any[] = [];
  for (const [retLoc, retList] of retainerGroups.entries()) {
    if (isRetainerVisualSorted || retList.length === 0) {
      processedRetainers.push(...retList);
    } else {
      const sortedRet = [...retList].sort((a, b) => {
        const aId = Number(a.itemId ?? a.ItemId ?? a.id ?? a.Id) || 0;
        const bId = Number(b.itemId ?? b.ItemId ?? b.id ?? b.Id) || 0;
        const aName = String(a.itemName ?? a.name ?? '');
        const bName = String(b.itemName ?? b.name ?? '');
        const aCat = String(a.category ?? '');
        const bCat = String(b.category ?? '');
        const aIlvl = Number(a.itemLevel ?? a.ilvl) || 1;
        const bIlvl = Number(b.itemLevel ?? b.ilvl) || 1;
        const aHq = Boolean(a.isHQ ?? a.IsHQ);
        const bHq = Boolean(b.isHQ ?? b.IsHQ);
        return compareFfxivStandardContainerItems(aId, aName, aCat, aIlvl, aHq, bId, bName, bCat, bIlvl, bHq);
      });
      processedRetainers.push(
        ...sortedRet.map((it, visualIdx) => ({
          ...it,
          location: retLoc,
          slot: visualIdx,
        }))
      );
    }
  }

  // 4. Armoury Chest (per compartment)
  const processedArmory: any[] = [];
  for (const [, compList] of armoryGroups.entries()) {
    if (isArmoryVisualSorted || compList.length === 0) {
      processedArmory.push(...compList);
    } else {
      const sortedComp = [...compList].sort((a, b) => {
        const aId = Number(a.itemId ?? a.ItemId ?? a.id ?? a.Id) || 0;
        const bId = Number(b.itemId ?? b.ItemId ?? b.id ?? b.Id) || 0;
        const aName = String(a.itemName ?? a.name ?? '');
        const bName = String(b.itemName ?? b.name ?? '');
        const aCat = String(a.category ?? 'Gear & Glamour');
        const bCat = String(b.category ?? 'Gear & Glamour');
        const aIlvl = Number(a.itemLevel ?? a.ilvl) || 1;
        const bIlvl = Number(b.itemLevel ?? b.ilvl) || 1;
        const aHq = Boolean(a.isHQ ?? a.IsHQ);
        const bHq = Boolean(b.isHQ ?? b.IsHQ);
        return compareFfxivStandardContainerItems(aId, aName, aCat, aIlvl, aHq, bId, bName, bCat, bIlvl, bHq);
      });
      processedArmory.push(
        ...sortedComp.map((it, visualIdx) => ({
          ...it,
          location: 'armory_chest',
          slot: visualIdx,
        }))
      );
    }
  }

  return [...processedBags, ...processedSaddle, ...processedRetainers, ...processedArmory, ...passthroughItems];
}

/**
 * Re-orders client InventorySlot[] across Player Bags (inventory_1..4), Chocobo Saddlebag (saddlebag),
 * Retainers (retainer_1..10), and Armoury Chest (armory_chest) into FFXIV's visual slot layout.
 */
export function applyVisualBagSortToInventorySlots(
  slots: InventorySlot[],
  isBagVisualSorted: boolean = false,
  isSaddleBagVisualSorted: boolean = false,
  isRetainerVisualSorted: boolean = false,
  isArmoryVisualSorted: boolean = false
): InventorySlot[] {
  if (!Array.isArray(slots) || slots.length === 0) {
    return [];
  }

  const bagSlots: InventorySlot[] = [];
  const saddleSlots: InventorySlot[] = [];
  const retainerGroups = new Map<StorageLocation, InventorySlot[]>();
  const armoryGroups = new Map<string, InventorySlot[]>();
  const otherSlots: InventorySlot[] = [];

  for (const s of slots) {
    if (!s) continue;
    if (
      s.location === 'inventory_1' ||
      s.location === 'inventory_2' ||
      s.location === 'inventory_3' ||
      s.location === 'inventory_4'
    ) {
      bagSlots.push(s);
    } else if (s.location === 'saddlebag') {
      saddleSlots.push(s);
    } else if (s.location === 'retainer_equipped') {
      otherSlots.push(s);
    } else if (s.location.startsWith('retainer_')) {
      const list = retainerGroups.get(s.location) || [];
      list.push(s);
      retainerGroups.set(s.location, list);
    } else if (s.location === 'armory_chest') {
      const comp = s.armorySlot || 'Main Hand';
      const list = armoryGroups.get(comp) || [];
      list.push(s);
      armoryGroups.set(comp, list);
    } else {
      otherSlots.push(s);
    }
  }

  // 1. Player Bags (inventory_1..4)
  let reassignedBags: InventorySlot[] = bagSlots;
  if (!isBagVisualSorted && bagSlots.length > 0) {
    const firstSlot0 = bagSlots.find((s) => s.location === 'inventory_1' && s.slotIndex === 0);
    const alreadySortedByOdr = firstSlot0 && firstSlot0.itemId === 32534;
    if (!alreadySortedByOdr) {
      const sortedBags = [...bagSlots].sort((a, b) =>
        compareFfxivBagItems(
          a.itemId,
          a.item?.name || '',
          a.item?.category || '',
          a.item?.itemLevel || 1,
          b.itemId,
          b.item?.name || '',
          b.item?.category || '',
          b.item?.itemLevel || 1
        )
      );

      reassignedBags = sortedBags.map((s, visualIdx) => {
        const bagNum = Math.min(3, Math.floor(visualIdx / 35));
        const slotNum = visualIdx % 35;
        const nextLoc = `inventory_${bagNum + 1}` as StorageLocation;
        return {
          ...s,
          id: `cloud-sync-${nextLoc}-${s.itemId}-${s.isHQ ? 'hq' : 'nq'}-${slotNum}`,
          location: nextLoc,
          slotIndex: slotNum,
        };
      });
    }
  }

  // 2. Chocobo Saddlebag (saddlebag)
  let reassignedSaddle: InventorySlot[] = saddleSlots;
  if (!isSaddleBagVisualSorted && saddleSlots.length > 0) {
    const sortedSaddle = [...saddleSlots].sort((a, b) =>
      compareFfxivStandardContainerItems(
        a.itemId,
        a.item?.name || '',
        a.item?.category || '',
        a.item?.itemLevel || 1,
        Boolean(a.isHQ),
        b.itemId,
        b.item?.name || '',
        b.item?.category || '',
        b.item?.itemLevel || 1,
        Boolean(b.isHQ)
      )
    );
    reassignedSaddle = sortedSaddle.map((s, visualIdx) => ({
      ...s,
      id: `cloud-sync-saddlebag-${s.itemId}-${s.isHQ ? 'hq' : 'nq'}-${visualIdx}`,
      location: 'saddlebag',
      slotIndex: visualIdx,
    }));
  }

  // 3. Retainers (retainer_1 .. retainer_10)
  const reassignedRetainers: InventorySlot[] = [];
  for (const [retLoc, retList] of retainerGroups.entries()) {
    if (isRetainerVisualSorted || retList.length === 0) {
      reassignedRetainers.push(...retList);
    } else {
      const sortedRet = [...retList].sort((a, b) =>
        compareFfxivStandardContainerItems(
          a.itemId,
          a.item?.name || '',
          a.item?.category || '',
          a.item?.itemLevel || 1,
          Boolean(a.isHQ),
          b.itemId,
          b.item?.name || '',
          b.item?.category || '',
          b.item?.itemLevel || 1,
          Boolean(b.isHQ)
        )
      );
      reassignedRetainers.push(
        ...sortedRet.map((s, visualIdx) => ({
          ...s,
          id: `cloud-sync-${retLoc}-${s.itemId}-${s.isHQ ? 'hq' : 'nq'}-${visualIdx}`,
          location: retLoc,
          slotIndex: visualIdx,
        }))
      );
    }
  }

  // 4. Armoury Chest (sorted per compartment: Main Hand, Off Hand, Head, Body, Hands, Legs, Feet, Ears, Neck, Wrists, Rings, Soul Crystal)
  const reassignedArmory: InventorySlot[] = [];
  for (const [comp, compList] of armoryGroups.entries()) {
    if (isArmoryVisualSorted || compList.length === 0) {
      reassignedArmory.push(...compList);
    } else {
      const sortedComp = [...compList].sort((a, b) =>
        compareFfxivStandardContainerItems(
          a.itemId,
          a.item?.name || '',
          a.item?.category || 'Gear & Glamour',
          a.item?.itemLevel || 1,
          Boolean(a.isHQ),
          b.itemId,
          b.item?.name || '',
          b.item?.category || 'Gear & Glamour',
          b.item?.itemLevel || 1,
          Boolean(b.isHQ)
        )
      );
      reassignedArmory.push(
        ...sortedComp.map((s, visualIdx) => ({
          ...s,
          id: `cloud-sync-armory_chest-${comp}-${s.itemId}-${s.isHQ ? 'hq' : 'nq'}-${visualIdx}`,
          location: 'armory_chest' as StorageLocation,
          armorySlot: comp,
          slotIndex: visualIdx,
        }))
      );
    }
  }

  return [...reassignedBags, ...reassignedSaddle, ...reassignedRetainers, ...reassignedArmory, ...otherSlots];
}
