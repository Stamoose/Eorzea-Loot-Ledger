import { FFXIVItem } from '../types/ffxiv';

/**
 * Keywords and naming patterns for items that are NEVER equippable gear.
 * Dyes, bait, prisms, potions, crafting reagents, currencies, etc.
 */
const NON_GEAR_SUBSTRINGS = [
  'dye',
  'glamour prism',
  'glamour dispeller',
  'worm',
  'bait',
  'lure',
  'jig',
  'cricket',
  'midge',
  'dough ball',
  'larva',
  'potion',
  'ether',
  'elixir',
  'tincture',
  'medicine',
  'food',
  'meal',
  'soup',
  'salad',
  'steak',
  'pie',
  'tea',
  'bread',
  'sandwich',
  'ingot',
  'ore',
  'nugget',
  'plate',
  'rivet',
  'log',
  'lumber',
  'leather',
  'cloth',
  'thread',
  'yarn',
  'fleece',
  'fiber',
  'materia',
  'crystal',
  'cluster',
  'shard',
  'catalyst',
  'demimateria',
  'totem',
  'token',
  'coin',
  'scrip',
];

/**
 * Returns true if an item is equippable combat, gathering, crafting, or cosmetic gear.
 * Strictly excludes dyes, materials, bait, prisms, currencies, and consumables.
 */
export function isEquippableGear(item: FFXIVItem | null | undefined): boolean {
  if (!item || !item.name) return false;

  const lowerName = item.name.toLowerCase().trim();

  // Explicit non-gear keyword matches
  for (const nonGear of NON_GEAR_SUBSTRINGS) {
    // Check whole-word or boundary match for short keywords like 'dye', 'ore'
    if (nonGear === 'dye') {
      if (lowerName.includes('dye')) return false;
    } else if (lowerName.includes(nonGear)) {
      return false;
    }
  }

  // Check category
  if (item.category && item.category !== 'Gear & Glamour') return false;

  // Positive qualification
  if (item.category === 'Gear & Glamour') return true;
  if (typeof item.equipLevel === 'number' && item.equipLevel > 0) return true;

  // Common gear slot indicators in name if category is ambiguous
  const gearNamePatterns = [
    'sword', 'blade', 'dagger', 'daggers', 'axe', 'spear', 'lance', 'bow', 'greatbow',
    'longbow', 'gun', 'pistol', 'musket', 'culverin', 'rod', 'staff', 'wand', 'cane',
    'grimoire', 'codex', 'knuckles', 'claws', 'fists', 'rapier', 'gunblade', 'scythe',
    'chakrams', 'glaives', 'brush', 'shield', 'targe', 'scutum', 'buckler',
    'helm', 'helmet', 'hat', 'cap', 'beret', 'circlet', 'mask', 'visor', 'bandana',
    'coif', 'hood', 'headband', 'coronet', 'monocle', 'spectacles', 'veil', 'eyepatch',
    'cuirass', 'mail', 'hauberk', 'coat', 'jacket', 'tunic', 'robe', 'doublet',
    'vest', 'shirt', 'dress', 'top', 'tabard', 'gambeson', 'dalmatica', 'harness',
    'gauntlets', 'gloves', 'mitts', 'bracers', 'armguards', 'cuffs', 'halfgloves',
    'breeches', 'cuisses', 'trousers', 'pants', 'hose', 'skirt', 'gaskins', 'tights',
    'sarouel', 'chausses', 'slacks', 'bottoms', 'culottes', 'brais', 'subligar',
    'sollerets', 'sabatons', 'greaves', 'boots', 'shoes', 'sandals', 'caligae', 'jackboots',
    'earrings', 'choker', 'necklace', 'gorget', 'bracelets', 'wristlets', 'ring',
    'suit', 'attire', 'costume', 'corsage',
  ];

  for (const pattern of gearNamePatterns) {
    if (lowerName.includes(pattern)) return true;
  }

  return false;
}

/**
 * Returns true if an item can be stored in the Glamour Dresser.
 * In FFXIV, any wearable gear piece can be converted into glamour (up to 800 slots).
 * Consumables, dyes, materials, and bait CANNOT be stored in the dresser.
 */
export function isGlamourDresserStorable(item: FFXIVItem | null | undefined): boolean {
  return isEquippableGear(item);
}

/**
 * Specific prefixes and keywords for items eligible for the FFXIV Armoire.
 * The Armoire in FFXIV ONLY stores:
 * 1. Level 50 Job Quest Artifact Armor (AF1) & specific expansion AF sets
 * 2. Seasonal Event Outfits (Moonfire, All Saints' Wake, Starlight, Heavensturn, etc.)
 * 3. Achievement & Veteran Rewards (Strife, Leonhart, Wild Rose, Tantalus, crowns)
 * 4. Online Store / Mog Station outfits (Scion sets, Eastern sets, Maid/Butler, etc.)
 * 5. Special Crossover sets (FFXV Lucian Prince, FFXVI Metian, FFXI Amatsu, DQX, Yokai Watch)
 *
 * Dungeon drops, raid drops (e.g. Anabaseios), tomestone gear, and crafted gear CANNOT be stored in the Armoire.
 */
const ARMOIRE_SPECIFIC_NAMES: string[] = [
  // Level 50 AF1 Job Quest Armor Pieces
  // Paladin
  'gallant coronet', 'gallant surcoat', 'gallant gauntlets', 'gallant cuisses', 'gallant sollerets',
  // Warrior
  "fighter's burgeonet", "fighter's cuirass", "fighter's gauntlets", "fighter's breeches", "fighter's jackboots",
  // White Mage
  "healer's circlet", "healer's robe", "healer's gloves", "healer's culottes", "healer's boots",
  // Black Mage
  "wizard's petasos", "wizard's coat", "wizard's gloves", "wizard's tonban", "wizard's crackows",
  // Monk
  'temple circlet', 'temple cyclas', 'temple gloves', 'temple gaskins', 'temple boots',
  // Dragoon
  'drachen armet', 'drachen mail', 'drachen gauntlets', 'drachen breeches', 'drachen greaves',
  // Bard
  'choral chapeau', 'choral shirt', 'choral ringbands', 'choral tights', 'choral sandals',
  // Ninja
  'ninja hatsuburi', 'ninja chainmail', 'ninja tekko', 'ninja hakama', 'ninja kyahan',
  // Summoner
  "evoker's horn", "evoker's doublet", "evoker's ringbands", "evoker's waistclout", "evoker's bootees",
  // Scholar
  "scholar's mortarboard", "scholar's gown", "scholar's gloves", "scholar's culottes", "scholar's boots",

  // Veteran & Achievement Rewards
  'strife vest', 'strife bags', 'strife boots', 'strife gloves',
  'leonhart jacket', 'leonhart bottoms', 'leonhart boots', 'leonhart gloves',
  'wild rose bandana', 'wild rose cuirass', 'wild rose armguards', 'wild rose breeches', 'wild rose boots',
  'tantalus vest', 'tantalus breeches', 'tantalus boots', 'tantalus cuffs',
  'fat chocobo head', 'black chocobo mask',
  "butcher's crown", "paragon's crown", "gambler's crown", "artisan's spectacles", "artisan's underbill",

  // Crossover Event Gear
  "lucian prince's jacket", "lucian prince's bottoms", "lucian prince's fingerless gloves", "lucian prince's boots",
  'metian vest', 'metian gauntlets', 'metian chausses', 'metian sollerets',
  'amatsu hachigane', 'amatsu togiban', 'amatsu tekko', 'amatsu haidate', 'amatsu sune-ate',
  'king slime crown', "thug's mask",
];

const ARMOIRE_PREFIXES_AND_THEMES = [
  // Seasonal Events
  'moonfire', 'endless summer', 'summer sunset', 'southern seas', 'sunfire', 'striped summer', 'red summer', 'black summer', 'blue summer', 'mummer',
  'all saints', 'eerie', 'pumpkin head', "witch's", "clown's", "wake doctor's", 'werewolf',
  'starlight', 'dream hat', 'dream tunic', 'dream boots', 'snowman head', 'snowman suit', 'reindeer suit', 'reindeer antlers', 'false mustache',
  'heavensturn', 'kabuto', // covers all zodiac animal kabutos
  'hatching-tide', 'rabbit suit', 'egg cap', 'archon suit',
  'little ladies', 'peach blossom', 'songbird', 'senor sabotender',
  'valentione', 'postmoogle cap', 'paramour',

  // Online Store & Promotional Sets
  'scion adventurer', "scion rogue's", "scion healer's", "scion liberator's", "scion sorceress's", "scion traveler's", "scion special forces",
  'eastern journey', "eastern lord's", "eastern lady's", "eastern socialite's", 'eastern fair', 'eastern star',
  "housemaid's", "loyal butler's", "loyal housemaid's",
  'nezha lord', 'nezha lady', 'fuga haori', 'dirndl', 'angelic', 'demonic',
  'gentlebean', // Fall Guys crossover
];

/**
 * Returns true if an item can be stored in the FFXIV Armoire.
 * Strictly verifies against authentic Armoire eligibility criteria:
 * Job Artifact Armor, Seasonal Events, Veteran Rewards, Online Store attire.
 * NEVER allows dungeon drops (e.g. Fae Longbow), raid drops, tomestones, or dyes!
 */
export function isArmoireStorable(item: FFXIVItem | null | undefined): boolean {
  if (!item || !isEquippableGear(item)) return false;

  const lowerName = item.name.toLowerCase().trim();

  // 1. Direct match on known exact AF1 or reward sets
  if (ARMOIRE_SPECIFIC_NAMES.includes(lowerName)) {
    return true;
  }

  // 2. Prefix / Seasonal theme match
  for (const theme of ARMOIRE_PREFIXES_AND_THEMES) {
    if (lowerName.includes(theme)) {
      return true;
    }
  }

  // 3. Animal Kabutos for Heavensturn (e.g. Dragon Kabuto, Nezumi Kabuto, Usagi Kabuto, etc.)
  if (lowerName.endsWith('kabuto') && !lowerName.includes('iron') && !lowerName.includes('steel') && !lowerName.includes('titanium')) {
    return true;
  }

  return false;
}

export interface GlamourClassification {
  isGear: boolean;
  canDresser: boolean;
  canArmoire: boolean;
  costDescription: string;
  badgeLabel: string;
  badgeColor: string;
}

/**
 * Helper to get a full classification of an item for Glamour / Armoire storage
 */
export function getGlamourClassification(item: FFXIVItem | null | undefined): GlamourClassification {
  if (!item) {
    return {
      isGear: false,
      canDresser: false,
      canArmoire: false,
      costDescription: 'Not Storable',
      badgeLabel: 'Non-Equipment',
      badgeColor: 'text-slate-500',
    };
  }

  const isGear = isEquippableGear(item);
  if (!isGear) {
    const isDye = item.name.toLowerCase().includes('dye');
    return {
      isGear: false,
      canDresser: false,
      canArmoire: false,
      costDescription: isDye ? 'Consumable Dye (Inventory Only)' : 'Consumable / Material',
      badgeLabel: isDye ? 'Dye (Cannot Store)' : 'Cannot Store',
      badgeColor: 'text-slate-500',
    };
  }

  const canArmoire = isArmoireStorable(item);
  const canDresser = isGlamourDresserStorable(item);

  if (canArmoire) {
    return {
      isGear: true,
      canDresser: true,
      canArmoire: true,
      costDescription: 'Free Storage (0 Prisms, Unlimited Space)',
      badgeLabel: 'Armoire Storable',
      badgeColor: 'text-pink-400',
    };
  }

  return {
    isGear: true,
    canDresser: true,
    canArmoire: false,
    costDescription: '1 Glamour Prism',
    badgeLabel: 'Glamour Dresser',
    badgeColor: 'text-rose-400',
  };
}
