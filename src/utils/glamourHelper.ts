import { FFXIVItem } from '../types/ffxiv';
import { isRetiredBeltOrWaistItem } from './itemClassificationHelper';

/**
 * Keywords and naming patterns for items that are NEVER equippable gear.
 * Dyes, bait, prisms, potions, crafting reagents, currencies, etc.
 */
const NON_GEAR_SUBSTRINGS = [
  'dye',
  'glamour prism',
  'glamour dispeller',
  'coffer',
  'soul of the ',
  'voucher',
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
  'orchestrion',
  'faded copy',
  'furnishing',
  'wall-mounted',
  'painting',
  'wallpaper',
  'flooring',
  'tabletop',
];

/**
 * Returns true if an item is equippable combat, gathering, crafting, or cosmetic gear.
 * Strictly excludes dyes, materials, bait, prisms, coffers, soul crystals, currencies, housing, orchestrion rolls, and consumables.
 */
export function isEquippableGear(item: FFXIVItem | null | undefined): boolean {
  if (!item || !item.name) return false;
  if (typeof item.equipSlotCategory === 'number' && item.equipSlotCategory <= 0) return false;
  if (item.utility?.isGlamourEligible === false) return false;

  const lowerName = item.name.toLowerCase().trim();
  const uiCatLower = (item.uiCategory || '').toLowerCase();
  if (uiCatLower === 'soul crystal' || uiCatLower === 'waist') return false;
  if (
    isRetiredBeltOrWaistItem(item.name, {
      category: item.category,
      uiCategory: item.uiCategory,
      equipSlotCategory: item.equipSlotCategory,
    })
  ) {
    return false;
  }

  // Explicit non-gear keyword matches
  for (const nonGear of NON_GEAR_SUBSTRINGS) {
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
  if (typeof item.equipLevel === 'number' && item.equipLevel > 1) return true;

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

const ARMOIRE_SPECIFIC_NAMES: string[] = [
  // Level 50 AF1 Job Quest Armor Pieces
  'gallant coronet', 'gallant surcoat', 'gallant gauntlets', 'gallant cuisses', 'gallant sollerets',
  "fighter's burgeonet", "fighter's cuirass", "fighter's gauntlets", "fighter's breeches", "fighter's jackboots",
  "healer's circlet", "healer's robe", "healer's gloves", "healer's culottes", "healer's boots",
  "wizard's petasos", "wizard's coat", "wizard's gloves", "wizard's tonban", "wizard's crackows",
  'temple circlet', 'temple cyclas', 'temple gloves', 'temple gaskins', 'temple boots',
  'drachen armet', 'drachen mail', 'drachen gauntlets', 'drachen breeches', 'drachen greaves',
  'choral chapeau', 'choral shirt', 'choral ringbands', 'choral tights', 'choral sandals',
  'ninja hatsuburi', 'ninja chainmail', 'ninja tekko', 'ninja hakama', 'ninja kyahan',
  "evoker's horn", "evoker's doublet", "evoker's ringbands", "evoker's waistclout", "evoker's bootees",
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
  'heavensturn',
  'hatching-tide', 'rabbit suit', 'egg cap', 'archon suit',
  'little ladies', 'peach blossom', 'songbird', 'senor sabotender',
  'valentione', 'postmoogle cap', 'paramour',

  // Online Store & Promotional Sets
  'scion adventurer', "scion rogue's", "scion healer's", "scion liberator's", "scion sorceress's", "scion traveler's", "scion special forces",
  'eastern journey', "eastern lord's", "eastern lady's", "eastern socialite's", 'eastern fair', 'eastern star',
  "housemaid's", "loyal butler's", "loyal housemaid's",
  'nezha lord', 'nezha lady', 'fuga haori', 'dirndl', 'angelic', 'demonic',
  'gentlebean',
];

/**
 * Returns true if an item can be stored in the FFXIV Armoire (fallback heuristic when Cabinet sheet is unavailable).
 * Never matches Outfit Glamour bundles ('Outfits') or combat raid/dungeon kabutos (e.g. Genji Kabuto).
 */
export function isArmoireStorable(item: FFXIVItem | null | undefined): boolean {
  if (!item || !isEquippableGear(item)) return false;

  const lowerName = item.name.toLowerCase().trim();
  const uiCatLower = (item.uiCategory || '').toLowerCase();

  // Condensed Outfit Glamour bundles go into Glamour Dresser only, never Armoire
  if (uiCatLower === 'outfits') {
    return false;
  }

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

  // 3. Seasonal Heavensturn Animal Kabutos only (exclude combat/raid armor like Genji Kabuto of Fending)
  if (
    lowerName.endsWith('kabuto') &&
    (item.itemLevel || 1) <= 50 &&
    (item.equipLevel || 1) <= 1 &&
    !/\bof (fending|maiming|striking|scouting|aiming|casting|healing|slaying)\b/i.test(lowerName) &&
    !lowerName.includes('genji') &&
    !lowerName.includes('rakshasa') &&
    !lowerName.includes('iron') &&
    !lowerName.includes('steel') &&
    !lowerName.includes('titanium')
  ) {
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

export type GlamourRoleFilter =
  | 'All Roles'
  | 'All Classes / Lv 1'
  | 'Tank'
  | 'Healer'
  | 'Melee'
  | 'Ranged'
  | 'Caster'
  | 'DoH / DoL';

export const GLAMOUR_ROLE_FILTERS: GlamourRoleFilter[] = [
  'All Roles',
  'All Classes / Lv 1',
  'Tank',
  'Healer',
  'Melee',
  'Ranged',
  'Caster',
  'DoH / DoL',
];

export type GlamourSlotFilter =
  | 'All'
  | 'Weapons'
  | 'Head'
  | 'Body'
  | 'Hands'
  | 'Legs'
  | 'Feet'
  | 'Accessories'
  | 'Outfits';

export const GLAMOUR_SLOT_FILTERS: GlamourSlotFilter[] = [
  'All',
  'Weapons',
  'Head',
  'Body',
  'Hands',
  'Legs',
  'Feet',
  'Accessories',
  'Outfits',
];

export type GlamourDyeFilter =
  | 'All Dyes'
  | '2 Dye Channels'
  | '1 Dye Channel'
  | 'Undyeable';

export const GLAMOUR_DYE_FILTERS: GlamourDyeFilter[] = [
  'All Dyes',
  '2 Dye Channels',
  '1 Dye Channel',
  'Undyeable',
];

const EXCLUDED_SINGLE_SLOT_OUTFIT_NAMES = new Set([
  'brand-new attire of casting',
  'brand-new armor of fending',
  'brand-new tabard',
]);

/**
 * Single-slot Hall of the Novice chest pieces that share names or MirageStoreSet references
 * with outfits but must render as single Body gear pieces rather than Outfit Set bundles.
 */
export function isExcludedFromOutfitSet(name?: string): boolean {
  const n = (name || '').toLowerCase().trim();
  return EXCLUDED_SINGLE_SLOT_OUTFIT_NAMES.has(n);
}

export function getGlamourSlotCategory(
  item: FFXIVItem,
  overrideUiCategory?: string
): Exclude<GlamourSlotFilter, 'All'> {
  const ui = (overrideUiCategory || item.uiCategory || '').toLowerCase().trim();
  const name = (item.name || '').toLowerCase();

  if (isExcludedFromOutfitSet(item.name)) {
    return 'Body';
  }
  if (ui === 'outfits') {
    return 'Outfits';
  }
  if (
    ui.endsWith('arm') ||
    ui.includes('grimoire') ||
    ui.includes('shield') ||
    ui.includes('primary tool') ||
    ui.includes('secondary tool')
  ) {
    return 'Weapons';
  }
  if (ui === 'head') return 'Head';
  if (ui === 'body') return 'Body';
  if (ui === 'hands') return 'Hands';
  if (ui === 'legs') return 'Legs';
  if (ui === 'feet') return 'Feet';
  if (ui === 'earrings' || ui === 'necklace' || ui === 'bracelets' || ui === 'ring') {
    return 'Accessories';
  }

  // Name fallback when uiCategory is unavailable
  if (
    /\b(earring|earrings|choker|necklace|gorget|pendant|bracelet|bracelets|wristlet|wristwraps|armillae|ring)\b/.test(
      name
    )
  ) {
    return 'Accessories';
  }
  if (
    /\b(blade|sword|greatsword|shamshir|falchion|scimitar|rapier|estoc|tuck|foil|bow|greatbow|longbow|axe|battleaxe|bardiche|spear|lance|halberd|glaive|trident|rod|staff|cane|wand|grimoire|codex|daggers|knives|kris|twinfangs|knuckles|cesti|claws|fists|gunblade|bayonet|scythe|zaghnal|shield|buckler|scutum|targe|hoplon|aegis|aspis|parma|wall of|brush|chakram|chakrams|war quoits|astrometer|star globe|planisphere|nouliths|wings|musketoon|pistol|revolver|firearm|culverin|burtgang|glanzfaust|conqueror|liberator|rosenbogen|yagrush|laevateinn|vajra|machetes|thunderhead|thundersparks|thunderdart|cleavers|law of levin|fanged wolf|white night|gavel|omnitome|mogtome|mogblade|mogbow|mogknives|slicer|hanger|kunai|chastiefol|gastraphetes|aeneas|fail-not|mammon|true ice brand)\b/.test(
      name
    ) ||
    name.includes('ona ramuhda') ||
    name.includes('points of the ') ||
    name.includes('song of the ') ||
    name.includes('blood of the ') ||
    name.includes('plumes of the ')
  ) {
    return 'Weapons';
  }
  if (
    /\b(hat|helm|helmet|mask|halfmask|circlet|beret|cap|ribbon|eyepatch|visor|veil|bandana|cowl|hood|crown|tiara|coronet|spectacles|goggles|glasses|monocle|hairpin|corsage|kabuto|armet|burgeonet|sallet|petasos|chapeau|hatsuburi|mortarboard|horn|ears|gantai)\b/.test(
      name
    )
  ) {
    return 'Head';
  }
  if (
    /\b(gloves|halfgloves|gauntlets|cuffs|armguards|mitts|bracers|vambraces|tekko|ringbands|sleeves|chaplets)\b/.test(
      name
    )
  ) {
    return 'Hands';
  }
  if (
    /\b(trousers|pants|skirt|kilt|breeches|bottoms|sarouel|tights|hose|gaskins|cuisses|culottes|slops|chausses|hakama|tonban|brais|subligar|jeans|shorts|waistwrap|kecks|loincloth|flanchard|chaps)\b/.test(
      name
    )
  ) {
    return 'Legs';
  }
  if (
    /\b(boots|thighboots|jackboots|shoes|sandals|greaves|caligae|sollerets|sabatons|clogs|loafers|pumps|moccasins|crakows|kyahan|sune-ate|poulaines)\b/.test(
      name
    )
  ) {
    return 'Feet';
  }
  return 'Body';
}

export interface GlamourJobRoleInfo {
  badgeLabel: string;
  tone: 'all' | 'tank' | 'healer' | 'melee' | 'ranged' | 'caster' | 'dohdol' | 'neutral';
  roles: GlamourRoleFilter[];
}

export function getGlamourJobRoleInfo(
  item: FFXIVItem,
  overrideClassJobCategory?: string,
  overrideUiCategory?: string,
  isOutfitBundle?: boolean
): GlamourJobRoleInfo {
  const rawCjc = (overrideClassJobCategory || item.classJobCategory || '').trim();
  const cjcUpper = rawCjc.toUpperCase();
  const nameLower = (item.name || '').toLowerCase();
  const uiLower = (overrideUiCategory || item.uiCategory || '').toLowerCase();
  const slotCategory = getGlamourSlotCategory(item, overrideUiCategory);

  // Post-7.4 Glamour Rules: condensed Outfit Sets and cosmetic / ilvl 1 glamour gear (non-weapons) are All Classes
  const isCondensedOutfit =
    !isExcludedFromOutfitSet(item.name) && (Boolean(isOutfitBundle) || uiLower === 'outfits');
  if (isCondensedOutfit || ((item.itemLevel || 1) <= 1 && slotCategory !== 'Weapons')) {
    return { badgeLabel: 'All Classes', tone: 'all', roles: ['All Classes / Lv 1'] };
  }

  if (rawCjc) {
    if (cjcUpper === 'ALL CLASSES') {
      return { badgeLabel: 'All Classes', tone: 'all', roles: ['All Classes / Lv 1'] };
    }
    if (
      cjcUpper.includes('DISCIPLES OF WAR') ||
      cjcUpper.includes('DISCIPLE OF WAR') ||
      cjcUpper === 'DOW'
    ) {
      return { badgeLabel: 'DoW', tone: 'melee', roles: ['Tank', 'Melee', 'Ranged'] };
    }
    if (
      cjcUpper.includes('DISCIPLES OF MAGIC') ||
      cjcUpper.includes('DISCIPLE OF MAGIC') ||
      cjcUpper === 'DOM'
    ) {
      return { badgeLabel: 'DoM', tone: 'caster', roles: ['Healer', 'Caster'] };
    }

    const tokens = new Set(cjcUpper.split(/[\s,]+/).filter(Boolean));
    const has = (...abbrs: string[]) => abbrs.some((a) => tokens.has(a));

    const isTank = has('GLA', 'PLD', 'MRD', 'WAR', 'DRK', 'GNB');
    const isHealer = has('CNJ', 'WHM', 'SCH', 'AST', 'SGE');
    const isMaiming = has('LNC', 'DRG', 'RPR') && !has('MNK', 'NIN', 'SAM', 'VPR');
    const isStriking = has('PGL', 'MNK', 'SAM') && !has('DRG', 'NIN', 'RPR', 'VPR');
    const isScouting = has('ROG', 'NIN', 'VPR') && !has('DRG', 'MNK', 'SAM', 'RPR');
    const isMelee = has('PGL', 'MNK', 'LNC', 'DRG', 'ROG', 'NIN', 'SAM', 'RPR', 'VPR');
    const isRanged = has('ARC', 'BRD', 'MCH', 'DNC');
    const isCaster = has('THM', 'BLM', 'ACN', 'SMN', 'RDM', 'PCT', 'BLU');
    const isDoH = has('CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL');
    const isDoL = has('MIN', 'BTN', 'FSH');

    const roles: GlamourRoleFilter[] = [];
    if (isTank) roles.push('Tank');
    if (isHealer) roles.push('Healer');
    if (isMelee) roles.push('Melee');
    if (isRanged) roles.push('Ranged');
    if (isCaster) roles.push('Caster');
    if (isDoH || isDoL) roles.push('DoH / DoL');

    // Pure DoH / DoL
    if ((isDoH || isDoL) && !isTank && !isHealer && !isMelee && !isRanged && !isCaster) {
      if (isDoH && isDoL) return { badgeLabel: 'DoH / DoL', tone: 'dohdol', roles };
      if (isDoH) {
        const crafters = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'].filter((j) => tokens.has(j));
        return {
          badgeLabel: crafters.length === 1 ? crafters[0] : 'DoH',
          tone: 'dohdol',
          roles,
        };
      }
      const gatherers = ['MIN', 'BTN', 'FSH'].filter((j) => tokens.has(j));
      return {
        badgeLabel: gatherers.length === 1 ? gatherers[0] : 'DoL',
        tone: 'dohdol',
        roles,
      };
    }

    // Specific single-job or role-group labels
    if (isTank && !isHealer && !isMelee && !isRanged && !isCaster) {
      if (tokens.size <= 2) {
        const j = ['PLD', 'WAR', 'DRK', 'GNB'].find((x) => tokens.has(x)) || rawCjc;
        return { badgeLabel: j, tone: 'tank', roles };
      }
      return { badgeLabel: 'Fending', tone: 'tank', roles };
    }
    if (isHealer && !isTank && !isMelee && !isRanged && !isCaster) {
      if (tokens.size <= 2) {
        const j = ['WHM', 'SCH', 'AST', 'SGE'].find((x) => tokens.has(x)) || rawCjc;
        return { badgeLabel: j, tone: 'healer', roles };
      }
      return { badgeLabel: 'Healing', tone: 'healer', roles };
    }
    if (isRanged && !isTank && !isHealer && !isMelee && !isCaster) {
      if (tokens.size <= 2) {
        const j = ['BRD', 'MCH', 'DNC'].find((x) => tokens.has(x)) || rawCjc;
        return { badgeLabel: j, tone: 'ranged', roles };
      }
      return { badgeLabel: 'Aiming', tone: 'ranged', roles };
    }
    if (isCaster && !isTank && !isHealer && !isMelee && !isRanged) {
      if (tokens.size <= 2) {
        const j = ['BLM', 'SMN', 'RDM', 'PCT', 'BLU'].find((x) => tokens.has(x)) || rawCjc;
        return { badgeLabel: j, tone: 'caster', roles };
      }
      return { badgeLabel: 'Casting', tone: 'caster', roles };
    }
    if (isMelee && !isTank && !isHealer && !isRanged && !isCaster) {
      if (tokens.size <= 2) {
        const j = ['MNK', 'DRG', 'NIN', 'SAM', 'RPR', 'VPR'].find((x) => tokens.has(x)) || rawCjc;
        return { badgeLabel: j, tone: 'melee', roles };
      }
      if (isMaiming) return { badgeLabel: 'Maiming', tone: 'melee', roles };
      if (isStriking) return { badgeLabel: 'Striking', tone: 'melee', roles };
      if (isScouting) return { badgeLabel: 'Scouting', tone: 'melee', roles };
      if (
        nameLower.includes('of slaying') ||
        uiLower === 'earrings' ||
        uiLower === 'necklace' ||
        uiLower === 'bracelets' ||
        uiLower === 'ring'
      ) {
        return { badgeLabel: 'Slaying', tone: 'melee', roles };
      }
      return { badgeLabel: 'Melee', tone: 'melee', roles };
    }

    if (roles.length > 0) {
      return { badgeLabel: rawCjc.length <= 16 ? rawCjc : roles.join(' / '), tone: 'neutral', roles };
    }
  }

  // Fallback inference from item name / uiCategory
  if (nameLower.includes('of fending')) return { badgeLabel: 'Fending', tone: 'tank', roles: ['Tank'] };
  if (nameLower.includes('of healing')) return { badgeLabel: 'Healing', tone: 'healer', roles: ['Healer'] };
  if (nameLower.includes('of maiming')) return { badgeLabel: 'Maiming', tone: 'melee', roles: ['Melee'] };
  if (nameLower.includes('of striking')) return { badgeLabel: 'Striking', tone: 'melee', roles: ['Melee'] };
  if (nameLower.includes('of scouting')) return { badgeLabel: 'Scouting', tone: 'melee', roles: ['Melee'] };
  if (nameLower.includes('of slaying')) return { badgeLabel: 'Slaying', tone: 'melee', roles: ['Melee'] };
  if (nameLower.includes('of aiming')) return { badgeLabel: 'Aiming', tone: 'ranged', roles: ['Ranged'] };
  if (nameLower.includes('of casting')) return { badgeLabel: 'Casting', tone: 'caster', roles: ['Caster'] };
  if (/^(armor|helm|crown|gauntlets|cuisses|sabatons) of light\b/.test(nameLower)) {
    return { badgeLabel: 'Fending', tone: 'tank', roles: ['Tank'] };
  }
  if (/^ballad\b/.test(nameLower)) return { badgeLabel: 'Aiming', tone: 'ranged', roles: ['Ranged'] };
  if (/^royal\b/.test(nameLower)) return { badgeLabel: 'Healing', tone: 'healer', roles: ['Healer'] };

  // Job-specific weapon fallbacks
  if (/\b(gunblade|manatrigger|bayonet|sawback)\b/.test(nameLower)) return { badgeLabel: 'GNB', tone: 'tank', roles: ['Tank'] };
  if (/\b(greatsword|claymore|zweihander|guillotine)\b/.test(nameLower)) return { badgeLabel: 'DRK', tone: 'tank', roles: ['Tank'] };
  if (/\b(greataxe|battleaxe|bardiche|labrys|bhuj|voulge|axe)\b/.test(nameLower)) return { badgeLabel: 'WAR', tone: 'tank', roles: ['Tank'] };
  if (/\b(shield|buckler|scutum|targe|hoplon|wall of|sword|longsword|blade|shamshir|falchion|scimitar|burtgang|katzbalger|anelace)\b/.test(nameLower)) return { badgeLabel: 'PLD', tone: 'tank', roles: ['Tank'] };
  if (/\b(nouliths|milpreves|pendulums|wings)\b/.test(nameLower)) return { badgeLabel: 'SGE', tone: 'healer', roles: ['Healer'] };
  if (/\b(astrometer|star globe|planisphere|torquetum|orrery)\b/.test(nameLower)) return { badgeLabel: 'AST', tone: 'healer', roles: ['Healer'] };
  if (/\b(codex)\b/.test(nameLower)) return { badgeLabel: 'SCH', tone: 'healer', roles: ['Healer'] };
  if (/\b(cane|crook)\b/.test(nameLower)) return { badgeLabel: 'WHM', tone: 'healer', roles: ['Healer'] };
  if (/\b(katana|uchigatana|tachi|odachi|samurai blade)\b/.test(nameLower)) return { badgeLabel: 'SAM', tone: 'melee', roles: ['Melee'] };
  if (/\b(war scythe|scythe|zaghnal)\b/.test(nameLower)) return { badgeLabel: 'RPR', tone: 'melee', roles: ['Melee'] };
  if (/\b(twinfangs|twinblades)\b/.test(nameLower)) return { badgeLabel: 'VPR', tone: 'melee', roles: ['Melee'] };
  if (/\b(daggers|knives|dirks|poniards|cleavers|main gauches|cinquedea)\b/.test(nameLower)) return { badgeLabel: 'NIN', tone: 'melee', roles: ['Melee'] };
  if (/\b(spear|lance|halberd|trident|glaive|partisan)\b/.test(nameLower)) return { badgeLabel: 'DRG', tone: 'melee', roles: ['Melee'] };
  if (/\b(knuckles|cesti|claws|fangs|patas|tonfa|sainti|baghnakhs|jamadhars)\b/.test(nameLower)) return { badgeLabel: 'MNK', tone: 'melee', roles: ['Melee'] };
  if (/\b(chakram|chakrams|war quoits|tathlum|tathlums|glaives)\b/.test(nameLower)) return { badgeLabel: 'DNC', tone: 'ranged', roles: ['Ranged'] };
  if (/\b(musketoon|firearm|pistol|carbine|culverin|handgonne|blunderbuss|rimfire)\b/.test(nameLower)) return { badgeLabel: 'MCH', tone: 'ranged', roles: ['Ranged'] };
  if (/\b(bow|greatbow|longbow|shortbow|harp)\b/.test(nameLower)) return { badgeLabel: 'BRD', tone: 'ranged', roles: ['Ranged'] };
  if (/\b(rapier|estoc|tuck|foil|smallsword|hanger|degen)\b/.test(nameLower)) return { badgeLabel: 'RDM', tone: 'caster', roles: ['Caster'] };
  if (/\b(brush)\b/.test(nameLower)) return { badgeLabel: 'PCT', tone: 'caster', roles: ['Caster'] };
  if (/\b(grimoire|index|picatrix)\b/.test(nameLower)) return { badgeLabel: 'SMN', tone: 'caster', roles: ['Caster'] };
  if (/\b(longpole|rod|staff|scepter|stave|cudgel)\b/.test(nameLower)) return { badgeLabel: 'BLM', tone: 'caster', roles: ['Caster'] };
  if (/\b(pickaxe|hatchet|fishing rod)\b/.test(nameLower)) return { badgeLabel: 'DoL', tone: 'dohdol', roles: ['DoH / DoL'] };

  if ((item.equipLevel || 1) <= 1 && (item.itemLevel || 1) <= 1) {
    return { badgeLabel: 'All Classes', tone: 'all', roles: ['All Classes / Lv 1'] };
  }

  return { badgeLabel: 'All Classes', tone: 'all', roles: ['All Classes / Lv 1'] };
}

export interface GlamourDyeInfo {
  label: '2 Dye Channels' | '1 Dye Channel' | 'Undyeable';
  channels: 0 | 1 | 2;
}

function isCraftedPrimalWeaponName(lowerName: string): boolean {
  return (
    lowerName.startsWith('dead hive ') ||
    lowerName.startsWith('endless expanse ') ||
    lowerName.endsWith(' of the round') ||
    lowerName.endsWith(' of the fiend') ||
    lowerName.endsWith(' of the goddess') ||
    lowerName.endsWith(' of the demon') ||
    lowerName.endsWith(' of the vortex') ||
    lowerName.startsWith('seeing horde ') ||
    lowerName.startsWith('mighty thunder') ||
    lowerName.startsWith('inferno ') ||
    lowerName.startsWith('tremor ') ||
    lowerName.startsWith("susano's rapturous ") ||
    lowerName.startsWith("shinryu's ephemeral ") ||
    lowerName.startsWith("byakko's enspirited ") ||
    lowerName.startsWith("suzaku's flame-kissed ") ||
    lowerName.startsWith("seiryu's sanctified ") ||
    lowerName.startsWith("tsukuyomi's moonlit ")
  );
}

export function getGlamourDyeInfo(item: FFXIVItem, overrideDyeCount?: number): GlamourDyeInfo {
  const count = typeof overrideDyeCount === 'number' ? overrideDyeCount : item.dyeCount;
  if (count === 2) {
    return { label: '2 Dye Channels', channels: 2 };
  }
  const n = (item.name || '').toLowerCase();
  if (isCraftedPrimalWeaponName(n)) {
    return { label: '1 Dye Channel', channels: 1 };
  }
  if (count === 1) {
    return { label: '1 Dye Channel', channels: 1 };
  }
  if (count === 0) {
    return { label: 'Undyeable', channels: 0 };
  }

  // Fallback before live DyeCount hydrates
  if (
    (n.startsWith('demon ') && n !== 'demon slicer') ||
    n.startsWith('void ark ') ||
    n.startsWith('yafaemi ') ||
    n.startsWith('diabolic ') ||
    n.startsWith('darklight ') ||
    n.startsWith('ivalician ') ||
    n.startsWith("scylla's ") ||
    n.startsWith("amon's ") ||
    n.startsWith("phlegethon's ") ||
    n.startsWith("the guardian's ") ||
    n.startsWith("ifrit's ") ||
    n.startsWith("titan's ") ||
    n.startsWith('wall of crags') ||
    n.startsWith('the wall of crags') ||
    n.startsWith('star globe of crags')
  ) {
    return { label: 'Undyeable', channels: 0 };
  }
  if ((item.itemLevel || 1) === 1 || n.startsWith('augmented ') || n.startsWith('replica ')) {
    return { label: '1 Dye Channel', channels: 1 };
  }
  return { label: 'Undyeable', channels: 0 };
}

const GLAMOUR_SOURCE_RULES: Array<[RegExp, string]> = [
  // Shadowbringers Lv. 80 Artifact Gear (Grenoldt)
  [
    /^(aeneas|demon slicer|fail-not|sequence|heishi shorinken|shadowbringer|fomalhaut|tishtrya|khatvanga|meteorologica|physica|procyon|dojikiri yasutsuna|lion heart|srivatsa)$/i,
    'Artifact Gear (ShB)',
  ],

  // Alliance Raids
  [/^demon\b/i, 'World of Darkness'],
  [/^(scylla's|amon's|phlegethon's|the guardian's)\b/i, 'Syrcus Tower'],
  [/^(onion|royal|ballad|fuma)\b/i, 'Labyrinth of the Ancients'],
  [/^(armor|helm|crown|gauntlets|cuisses|sabatons) of light\b/i, 'Labyrinth of the Ancients'],
  [/^void ark\b/i, 'The Void Ark'],
  [/^yafaemi\b/i, 'Weeping City of Mhach'],
  [/^diabolic\b/i, 'Dun Scaith'],
  [/^ivalician\b/i, 'Return to Ivalice'],
  [/^(yorha|no\.2 type b|obsolete android)\b/i, 'YoRHa: Dark Apocalypse'],
  [/^(panthean|theogonic|hypostatic)\b/i, 'Myths of the Realm'],
  [/^ark angel's\b/i, "Echoes of Vana'diel"],

  // 8-Player Raids
  [/^anabaseios\b/i, 'Abyssos / Anabaseios (Pandæmonium)'],
  [/^(purgatory|abyssos)\b/i, 'Abyssos (Pandæmonium)'],
  [/^(limbo|asphodelos)\b/i, 'Asphodelos (Pandæmonium)'],
  [/^(edenmorn|edenchoir|edengate|edengrace)\b/i, 'Eden Raid'],
  [/^(omega|omicron|genji|genta|diamond|carborundum)\b/i, 'Omega Raid'],
  [/^(alexandrian|prototype alexandrian|midan|gordian)\b/i, 'Alexander Raid'],
  [/^(high allagan|allagan|dreadwyrm)\b/i, 'Binding Coil of Bahamut'],
  [/^(aac light-heavyweight|dark horse champion)\b/i, 'AAC Light-heavyweight'],
  [/^(aac cruiserweight)\b/i, 'AAC Cruiserweight'],
  [/^(aac heavyweight)\b/i, 'AAC Heavyweight'],

  // Crafted & Replica
  [/^replica\b/i, 'Crafted (Replica)'],
  [/^(neo-ishgardian|exarchic|classical|rinascita|diadochos|archeo kingdom|ceremonial|courtly lover's|casual|rebel|urban|calfskin|varsity|salon|peacelover)\b/i, 'Crafted'],

  // Tomestones / Poetics
  [/^(augmented ironworks|ironworks|(?:weathered )?(?:noct|evenstar|daystar|auroral|gloam|astral|burtgang|glanzfaust|conqueror|liberator|rosenbogen|yagrush|laevateinn|vajra)|book of spades|book of diamonds)\b/i, 'Poetics (ARR)'],
  [/^(augmented shire|shire|augmented hailstorm|augmented hellfire)\b/i, 'Poetics (HW)'],
  [/^(augmented scaevan|scaevan|augmented ryumyaku)\b/i, 'Poetics (SB)'],
  [/^(augmented cryptlurker's|cryptlurker's|crystarium)\b/i, 'Poetics (ShB)'],
  [/^(augmented credendum|credendum|lunar envoy's|radiant's|moonward)\b/i, 'Poetics (EW)'],
  [/^(neo kingdom|quetzalli|augmented quetzalli|historia|augmented historia|bygone brass|augmented bygone brass)\b/i, 'Tomestones (DT)'],

  // Field Operations & Relics
  [/^(bozjan|augmented bozjan|blade's|law's order)\b/i, 'Bozjan Southern Front / Zadnor'],

  // Job Gear
  [/^antiquated\b/i, 'Lv. 70 Job Gear / Centurio Seals'],
  [/^weathered\b/i, 'Lv. 80 Job Gear (Grenoldt)'],
  [/^(gallant|fighter's|healer's|wizard's|temple|drachen|choral|ninja|evoker's|scholar's)\b/i, 'Lv. 50 Job Quest (AF1)'],

  // PvP
  [/^(makai)\b/i, 'PvP (GARO / Wolf Marks)'],
  [/^(virtu|late allagan|republican|false monarchy|fierce tyrant's|archfiend|model [abc]-[12]|critical hit|air cell|field commander's|silver wolf|golden wolf|white night|pressing darkness|undying twilight|aka oni|ao oni|lionliege|heroic spirit|the fanged wolf|the white night)\b/i, 'PvP (Trophy Crystals / Wolf Marks)'],

  // Trials
  [/^(?:the )?(ifrit's|garuda's|titan's|wall of crags|star globe of crags|axe of crags|spear of crags|bow of crags|cane of crags|law of levin|true ice|shiva's|ramuh|leviathan|tidal|mighty thunder|inferno|tremor|dead hive|hive|endless expanse|expanse|seeing horde|horde|sophic|zurvanite|shinryu's|susano's|byakko's|seiryu's|suzaku's|tsukuyomi's|titania|innocence|hades|smaragdine|emerald|ruby|rubellux|mistwake)\b/i, 'Trial / Extreme Drop'],
  [/\b(of crags|of the vortex|of the round|of the heavens|of the fiend|of the goddess|of the demon|of (?:the )?sephirot|of light)\b/i, 'Trial / Extreme Drop'],

  // Yo-kai Watch Event
  [/\b(of the shrine guardian|of the king's counsel|of the serpent lord|of the yo-kai king|of the legendary cat)\b/i, 'Yo-kai Watch Event'],

  // Gold Saucer / Hall of the Novice / Dungeons / Events
  [/^(claws of the beast|gambler's|senor sabotender|mistic memory|emperor's new)\b/i, 'Gold Saucer / Vendor'],
  [/^brand-new\b/i, 'Hall of the Novice'],
  [/^(foestriker's|infantry|darklight)\b/i, 'ARR Dungeon Drop'],
  [/^(avalanches|avalanche|ward knight's|ward mage's|summer's flame|summer sunset|moonfire|wake doctor's|cozy valentione|valentione|starlight|songbird|angelic|demonic|scion|lucian prince's|wild rose|strife|leonhart|tantalus)\b/i, 'Event / Veteran / Online Store'],
];

export function getGlamourAcquisitionSource(item: FFXIVItem): string {
  const name = (item.name || '').trim();
  for (const [pattern, label] of GLAMOUR_SOURCE_RULES) {
    if (pattern.test(name)) {
      return label;
    }
  }

  const rawSource = item.utility?.sourceOrigin?.trim();
  const genericSources = new Set([
    'Dungeon / Raid / Trial Drop',
    'Crafted / Wearable Equipment',
    'Cosmetic Glamour Attire',
    'In-Game Inventory Asset',
    'Final Fantasy XIV',
  ]);
  if (rawSource && !genericSources.has(rawSource)) {
    return rawSource;
  }

  if (item.rarity === 'relic') return 'Relic Weapon';
  if (item.utility?.marketBoard?.isTradable && item.canBeHQ) return 'Crafted';
  if (item.utility?.marketBoard?.isTradable) return 'Crafted / Market';
  if ((item.itemLevel || 1) <= 1) return 'Glamour / Event / Vendor';
  return 'Dungeon / Duty Drop';
}

export function getContainerDisplayLabel(
  location: string,
  retainerName?: string,
  containerLabel?: string
): string {
  if (location === 'inventory_1') return 'Bag 1';
  if (location === 'inventory_2') return 'Bag 2';
  if (location === 'inventory_3') return 'Bag 3';
  if (location === 'inventory_4') return 'Bag 4';
  if (location === 'saddlebag') return 'Chocobo Saddlebag';
  if (location === 'armory_chest') return 'Armoury Chest';
  if (location === 'retainer_equipped') {
    if (containerLabel && containerLabel.trim()) return containerLabel.trim();
    if (retainerName && retainerName.trim()) return `${retainerName.trim()} (Equipped)`;
    return 'Retainer (Equipped)';
  }
  if (location.startsWith('retainer_')) {
    if (retainerName && retainerName.trim()) return retainerName.trim();
    const num = location.replace('retainer_', '');
    return `Retainer ${num}`;
  }
  if (location === 'glamour_dresser') return 'Glamour Dresser';
  if (location === 'armoire') return 'Armoire';
  return location;
}

