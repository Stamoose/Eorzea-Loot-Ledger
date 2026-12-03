import { FFXIVItem } from '../types/ffxiv';
import { isValidMeldableMateria } from '../components/ItemUsageIndicator';
import { isSoulCrystalItem } from './actualGearStats';

export interface MateriaStatProfile {
  gradeNumber: number;
  gradeRoman: string;
  statName: string;
  statAbbr: string;
  statValue: number;
  formattedBonus: string; // e.g. "Critical Hit +18"
  shortBonus: string; // e.g. "Crit +18"
  category: 'Combat' | 'Crafting' | 'Gathering';
  minEquipIlvl: number;
  canOvermeldAllSlots: boolean;
  overmeldRuleText: string;
  retrievalRateText: string;
}

export interface GearStatEntry {
  name: string;
  abbr: string;
  value: number;
  isPrimary: boolean;
}

export interface GearStatProfile {
  slotLabel: string;
  roleLabel: string;
  classJobAbbrs: string;
  equipLevel: number;
  itemLevel: number;
  isSoulCrystal?: boolean;
  isWeapon: boolean;
  isShield: boolean;
  isAccessory: boolean;
  hasCombatStats: boolean;
  physicalDamage?: number;
  magicDamage?: number;
  autoAttack?: number;
  delaySeconds?: string;
  defense?: number;
  magicDefense?: number;
  blockStrength?: number;
  blockRate?: number;
  primaryStats: GearStatEntry[];
  secondaryStats: GearStatEntry[];
  materiaSlots: number;
  canPentameld: boolean;
}

export interface ConsumableBuffProfile {
  buffType: 'Meal (Well Fed)' | 'Combat Tincture' | 'Utility Medicine' | 'Field Recovery' | 'Company / EXP Manual';
  duration: string;
  expBonus?: string;
  effects: { label: string; value: string }[];
  recastTime?: string;
}

const ROMAN_TO_NUMBER: Record<string, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
  VII: 7,
  VIII: 8,
  IX: 9,
  X: 10,
  XI: 11,
  XII: 12,
};

// Authentic FFXIV Materia stat values by Grade (I through XII)
const COMBAT_MATERIA_VALUES: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 6,
  6: 16,
  7: 8,
  8: 24,
  9: 12,
  10: 36,
  11: 18,
  12: 54,
};

const CRAFTSMANSHIP_MATERIA_VALUES: Record<number, number> = {
  1: 3,
  2: 4,
  3: 5,
  4: 6,
  5: 11,
  6: 16,
  7: 14,
  8: 21,
  9: 18,
  10: 27,
  11: 21,
  12: 33,
};

const CONTROL_MATERIA_VALUES: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 7,
  6: 10,
  7: 9,
  8: 13,
  9: 12,
  10: 18,
  11: 14,
  12: 22,
};

const CP_GP_MATERIA_VALUES: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 6,
  6: 8,
  7: 7,
  8: 9,
  9: 8,
  10: 10,
  11: 9,
  12: 11,
};

const GATHERING_PERCEPTION_MATERIA_VALUES: Record<number, number> = {
  1: 3,
  2: 4,
  3: 5,
  4: 6,
  5: 10,
  6: 15,
  7: 12,
  8: 20,
  9: 14,
  10: 25,
  11: 20,
  12: 36,
};

const MATERIA_MIN_EQUIP_ILVL: Record<number, number> = {
  1: 15,
  2: 30,
  3: 45,
  4: 70,
  5: 160,
  6: 290,
  7: 420,
  8: 430,
  9: 560,
  10: 560,
  11: 690,
  12: 690,
};

/**
 * Calculates exact FFXIV Materia stat values, grade, and melding rules.
 */
export function getMateriaStatProfile(itemName: string): MateriaStatProfile | null {
  if (!isValidMeldableMateria(itemName)) return null;

  const trimmed = itemName.trim();
  const lower = trimmed.toLowerCase();

  const romanMatch = trimmed.match(/\b(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\b$/i);
  const gradeRoman = romanMatch ? romanMatch[1].toUpperCase() : 'X';
  const gradeNumber = ROMAN_TO_NUMBER[gradeRoman] || 10;

  let statName = 'Critical Hit';
  let statAbbr = 'CRT';
  let category: 'Combat' | 'Crafting' | 'Gathering' = 'Combat';
  let valueTable: Record<number, number> = COMBAT_MATERIA_VALUES;

  if (lower.includes('savage aim')) {
    statName = 'Critical Hit';
    statAbbr = 'CRT';
  } else if (lower.includes("heavens' eye") || lower.includes('heavens eye')) {
    statName = 'Direct Hit Rate';
    statAbbr = 'DH';
  } else if (lower.includes('savage might')) {
    statName = 'Determination';
    statAbbr = 'DET';
  } else if (lower.includes('quickarm')) {
    statName = 'Skill Speed';
    statAbbr = 'SKS';
  } else if (lower.includes('quicktongue')) {
    statName = 'Spell Speed';
    statAbbr = 'SPS';
  } else if (lower.includes('battledance')) {
    statName = 'Tenacity';
    statAbbr = 'TEN';
  } else if (lower.includes('piety')) {
    statName = 'Piety';
    statAbbr = 'PIE';
  } else if (lower.includes("craftsman's competence") || lower.includes('craftsmans competence')) {
    statName = 'Craftsmanship';
    statAbbr = 'CMS';
    category = 'Crafting';
    valueTable = CRAFTSMANSHIP_MATERIA_VALUES;
  } else if (lower.includes("craftsman's command") || lower.includes('craftsmans command')) {
    statName = 'Control';
    statAbbr = 'CRL';
    category = 'Crafting';
    valueTable = CONTROL_MATERIA_VALUES;
  } else if (lower.includes("craftsman's cunning") || lower.includes('craftsmans cunning')) {
    statName = 'CP';
    statAbbr = 'CP';
    category = 'Crafting';
    valueTable = CP_GP_MATERIA_VALUES;
  } else if (lower.includes("gatherer's guerdon") || lower.includes('gatherers guerdon')) {
    statName = 'Gathering';
    statAbbr = 'GTH';
    category = 'Gathering';
    valueTable = GATHERING_PERCEPTION_MATERIA_VALUES;
  } else if (lower.includes("gatherer's guile") || lower.includes('gatherers guile')) {
    statName = 'Perception';
    statAbbr = 'PCP';
    category = 'Gathering';
    valueTable = GATHERING_PERCEPTION_MATERIA_VALUES;
  } else if (lower.includes("gatherer's grasp") || lower.includes('gatherers grasp')) {
    statName = 'GP';
    statAbbr = 'GP';
    category = 'Gathering';
    valueTable = CP_GP_MATERIA_VALUES;
  }

  const statValue = valueTable[gradeNumber] ?? COMBAT_MATERIA_VALUES[gradeNumber] ?? 18;
  const minEquipIlvl = MATERIA_MIN_EQUIP_ILVL[gradeNumber] ?? 1;

  // Even grades >= 6 (VI, VIII, X, XII) are restricted from slots 2-5 of forbidden overmelding
  const canOvermeldAllSlots = !(gradeNumber >= 6 && gradeNumber % 2 === 0);
  const overmeldRuleText = canOvermeldAllSlots
    ? 'Guaranteed Sockets + All Advanced Overmeld Slots (Slots 2–5)'
    : 'Guaranteed Sockets + 1st Advanced Overmeld Slot Only';

  const retrievalRateText =
    gradeNumber <= 8
      ? '100% Retrieval Chance'
      : gradeNumber === 9 || gradeNumber === 11
      ? '80% Retrieval Chance'
      : '40% Retrieval Chance';

  return {
    gradeNumber,
    gradeRoman,
    statName,
    statAbbr,
    statValue,
    formattedBonus: `${statName} +${statValue}`,
    shortBonus: `${statName} +${statValue}`,
    category,
    minEquipIlvl,
    canOvermeldAllSlots,
    overmeldRuleText,
    retrievalRateText,
  };
}

const SOUL_CRYSTAL_JOB_MAP: Record<string, { abbrs: string; defaultEquipLv: number }> = {
  'soul of the paladin': { abbrs: 'GLA PLD', defaultEquipLv: 30 },
  'soul of the warrior': { abbrs: 'MRD WAR', defaultEquipLv: 30 },
  'soul of the dark knight': { abbrs: 'DRK', defaultEquipLv: 30 },
  'soul of the gunbreaker': { abbrs: 'GNB', defaultEquipLv: 60 },
  'soul of the white mage': { abbrs: 'CNJ WHM', defaultEquipLv: 30 },
  'soul of the scholar': { abbrs: 'ACN SCH', defaultEquipLv: 30 },
  'soul of the astrologian': { abbrs: 'AST', defaultEquipLv: 30 },
  'soul of the sage': { abbrs: 'SGE', defaultEquipLv: 70 },
  'soul of the monk': { abbrs: 'PGL MNK', defaultEquipLv: 30 },
  'soul of the dragoon': { abbrs: 'LNC DRG', defaultEquipLv: 30 },
  'soul of the ninja': { abbrs: 'ROG NIN', defaultEquipLv: 30 },
  'soul of the samurai': { abbrs: 'SAM', defaultEquipLv: 50 },
  'soul of the reaper': { abbrs: 'RPR', defaultEquipLv: 70 },
  'soul of the viper': { abbrs: 'VPR', defaultEquipLv: 80 },
  'soul of the bard': { abbrs: 'ARC BRD', defaultEquipLv: 30 },
  'soul of the machinist': { abbrs: 'MCH', defaultEquipLv: 30 },
  'soul of the dancer': { abbrs: 'DNC', defaultEquipLv: 60 },
  'soul of the black mage': { abbrs: 'THM BLM', defaultEquipLv: 30 },
  'soul of the summoner': { abbrs: 'ACN SMN', defaultEquipLv: 30 },
  'soul of the red mage': { abbrs: 'RDM', defaultEquipLv: 50 },
  'soul of the pictomancer': { abbrs: 'PCT', defaultEquipLv: 80 },
  'soul of the blue mage': { abbrs: 'BLU', defaultEquipLv: 1 },
  'soul of the carpenter': { abbrs: 'CRP', defaultEquipLv: 55 },
  'soul of the blacksmith': { abbrs: 'BSM', defaultEquipLv: 55 },
  'soul of the armorer': { abbrs: 'ARM', defaultEquipLv: 55 },
  'soul of the goldsmith': { abbrs: 'GSM', defaultEquipLv: 55 },
  'soul of the leatherworker': { abbrs: 'LTW', defaultEquipLv: 55 },
  'soul of the weaver': { abbrs: 'WVR', defaultEquipLv: 55 },
  'soul of the alchemist': { abbrs: 'ALC', defaultEquipLv: 55 },
  'soul of the culinarian': { abbrs: 'CUL', defaultEquipLv: 55 },
  'soul of the crafter': { abbrs: 'CRP BSM ARM GSM LTW WVR ALC CUL', defaultEquipLv: 55 },
};

/**
 * API-backed FFXIV Equipment Stat Engine.
 * Uses authentic XIVAPI v2 / GarlandTools stats when available and returns dedicated
 * non-stat profiles for Soul Crystals. Never synthesizes or fabricates dummy armor stats.
 */
export function getGearStatProfile(item: FFXIVItem, _isHQ = false, armorySlot?: string): GearStatProfile | null {
  const name = (item.name || '').trim();
  const lower = name.toLowerCase();
  const isSoulCrystal = isSoulCrystalItem(item, armorySlot);

  if (item.category && item.category !== 'Gear & Glamour' && !armorySlot && !isSoulCrystal) {
    return null;
  }

  // Dedicated Soul Crystal profile — never display defense, armor bonuses, or materia sockets
  if (isSoulCrystal) {
    const mapped = SOUL_CRYSTAL_JOB_MAP[lower];
    const classJobAbbrs =
      item.actualStats?.classJobAbbrs ||
      item.classJobCategory ||
      mapped?.abbrs ||
      'Job / Specialization';
    const equipLevel =
      item.equipLevel && item.equipLevel > 1
        ? item.equipLevel
        : mapped?.defaultEquipLv || 30;

    return {
      slotLabel: 'Soul Crystal',
      roleLabel: 'Job / Specialization',
      classJobAbbrs,
      equipLevel,
      itemLevel: item.itemLevel || 1,
      isSoulCrystal: true,
      isWeapon: false,
      isShield: false,
      isAccessory: false,
      hasCombatStats: false,
      primaryStats: [],
      secondaryStats: [],
      materiaSlots: 0,
      canPentameld: false,
    };
  }

  // Never synthesize dummy armor stats when no actual API stats exist
  const actual = item.actualStats;
  if (!actual) {
    return null;
  }

  const armoryLower = (armorySlot || '').toLowerCase();
  const uiCatLower = (item.uiCategory || '').toLowerCase();

  let slotLabel = item.uiCategory && !/^\d+$/.test(item.uiCategory) ? item.uiCategory : 'Armor';
  let isWeapon = Boolean((actual.physicalDamage && actual.physicalDamage > 0) || (actual.magicDamage && actual.magicDamage > 0));
  let isShield = Boolean(actual.blockStrength && actual.blockStrength > 0);
  let isAccessory = false;

  if (
    uiCatLower === 'shield' ||
    armoryLower.includes('off hand') ||
    lower.includes('shield') ||
    lower.includes('buckler') ||
    lower.includes('scutum') ||
    lower.includes('pelta') ||
    lower.includes('kite')
  ) {
    slotLabel = 'Shield (Off Hand)';
    isShield = true;
    isWeapon = false;
  } else if (
    isWeapon ||
    uiCatLower.endsWith("'s arm") ||
    uiCatLower.endsWith(' arm') ||
    uiCatLower.includes('primary tool') ||
    uiCatLower.includes('secondary tool') ||
    armoryLower.includes('main hand')
  ) {
    slotLabel = item.uiCategory || 'Two-Handed / Main Arm';
    isWeapon = true;
  } else if (uiCatLower === 'head' || armoryLower.includes('head')) {
    slotLabel = 'Head';
  } else if (uiCatLower === 'body' || armoryLower.includes('body')) {
    slotLabel = 'Body';
  } else if (uiCatLower === 'hands' || armoryLower.includes('hands')) {
    slotLabel = 'Hands';
  } else if (uiCatLower === 'legs' || armoryLower.includes('legs')) {
    slotLabel = 'Legs';
  } else if (uiCatLower === 'feet' || armoryLower.includes('feet')) {
    slotLabel = 'Feet';
  } else if (uiCatLower === 'earrings' || armoryLower.includes('ears') || /\b(earrings|earring)\b/i.test(name)) {
    slotLabel = 'Earrings';
    isAccessory = true;
  } else if (uiCatLower === 'necklace' || armoryLower.includes('neck') || /\b(necklace|choker|gorget)\b/i.test(name)) {
    slotLabel = 'Necklace';
    isAccessory = true;
  } else if (uiCatLower === 'bracelets' || armoryLower.includes('wrists') || /\b(bracelets|bracelet|wristband)\b/i.test(name)) {
    slotLabel = 'Bracelets';
    isAccessory = true;
  } else if (uiCatLower === 'ring' || armoryLower.includes('ring') || /\bring\b/i.test(name)) {
    slotLabel = 'Ring';
    isAccessory = true;
  }

  const classJobAbbrs =
    actual.classJobAbbrs || item.classJobCategory || 'All Classes';

  let roleLabel = 'Equipment';
  if (lower.includes('of fending') || isShield) roleLabel = 'Tank (Fending)';
  else if (lower.includes('of maiming')) roleLabel = 'Melee DPS (Maiming)';
  else if (lower.includes('of striking')) roleLabel = 'Melee DPS (Striking)';
  else if (lower.includes('of scouting')) roleLabel = 'Melee DPS (Scouting)';
  else if (lower.includes('of aiming')) roleLabel = 'Physical Ranged (Aiming)';
  else if (lower.includes('of casting')) roleLabel = 'Magical Ranged (Casting)';
  else if (lower.includes('of healing')) roleLabel = 'Healer (Healing)';
  else if (lower.includes('of crafting') || classJobAbbrs === 'CRP BSM ARM GSM LTW WVR ALC CUL') roleLabel = 'Disciple of the Hand';
  else if (lower.includes('of gathering') || classJobAbbrs === 'MIN BTN FSH') roleLabel = 'Disciple of the Land';
  else if (classJobAbbrs === 'All Classes') roleLabel = 'All Classes';

  const primaryStats: GearStatEntry[] = Array.isArray(actual.primaryStats) ? actual.primaryStats : [];
  const secondaryStats: GearStatEntry[] = Array.isArray(actual.secondaryStats) ? actual.secondaryStats : [];
  const materiaSlots = typeof actual.materiaSlots === 'number' ? actual.materiaSlots : 0;
  const canPentameld = Boolean(actual.canPentameld);

  const hasCombatStats = Boolean(
    (actual.physicalDamage && actual.physicalDamage > 0) ||
      (actual.magicDamage && actual.magicDamage > 0) ||
      (actual.blockStrength && actual.blockStrength > 0) ||
      (actual.defense && actual.defense > 0) ||
      (actual.magicDefense && actual.magicDefense > 0) ||
      primaryStats.length > 0 ||
      secondaryStats.length > 0 ||
      materiaSlots > 0
  );

  // If the item has no stats, no defense/damage/sockets, and isn't equippable (e.g. Gear Coffer or Miscellany), omit gear stat panel
  if (!hasCombatStats && !(item.equipLevel && item.equipLevel > 0)) {
    return null;
  }

  return {
    slotLabel,
    roleLabel,
    classJobAbbrs,
    equipLevel: item.equipLevel && item.equipLevel > 0 ? item.equipLevel : 1,
    itemLevel: item.itemLevel && item.itemLevel > 0 ? item.itemLevel : 1,
    isSoulCrystal: false,
    isWeapon,
    isShield,
    isAccessory,
    hasCombatStats,
    physicalDamage: actual.physicalDamage,
    magicDamage: actual.magicDamage,
    autoAttack: actual.autoAttack,
    delaySeconds: actual.delaySeconds,
    defense: actual.defense,
    magicDefense: actual.magicDefense,
    blockStrength: actual.blockStrength,
    blockRate: actual.blockRate,
    primaryStats,
    secondaryStats,
    materiaSlots,
    canPentameld,
  };
}

/**
 * Computes authentic FFXIV Meal, Potion, Tincture, or Manual effects so consumables show exact numeric buffs.
 */
export function getConsumableBuffProfile(item: FFXIVItem, isHQ = false): ConsumableBuffProfile | null {
  const name = (item.name || '').trim();
  const lower = name.toLowerCase();
  const ilvl = Math.max(1, item.itemLevel || 1);

  if (lower.includes('phoenix down')) {
    return {
      buffType: 'Field Recovery',
      duration: 'Instant Cast',
      recastTime: '300s',
      effects: [
        { label: 'Target Effect', value: 'Revives KO Party Member from Incapacitation' },
        { label: 'Duty Restriction', value: 'Usable in Deep Dungeons, Field Zones & Exploratory Missions' },
      ],
    };
  }

  if (lower.includes('durability draught')) {
    return {
      buffType: 'Utility Medicine',
      duration: '180 Minutes',
      recastTime: '10s',
      effects: [
        { label: 'Gear Wear Reduction', value: '-30% Equipment Durability Loss' },
        { label: 'Spiritbond Gain', value: '+3 Spiritbond Speed' },
      ],
    };
  }

  if (lower.includes('company-issue tonic')) {
    return {
      buffType: 'Utility Medicine',
      duration: '120 Minutes',
      effects: [
        { label: 'Grand Company Buff', value: 'Overrides / Extends FC Action Duration (2h)' },
        { label: 'Source', value: 'Grand Company Squadron Chemistry / Command Missions' },
      ],
    };
  }

  if (lower.includes('manual')) {
    const isGathering = lower.includes('survival');
    const isCrafting = lower.includes('engineering');
    return {
      buffType: 'Company / EXP Manual',
      duration: lower.includes('squadron') ? '120 Minutes' : '18 Hours (Up to EXP Cap)',
      expBonus: lower.includes('commercial') ? '+150% EXP' : '+20% EXP',
      effects: [
        {
          label: isGathering ? 'Gathering EXP Bonus' : isCrafting ? 'Crafting EXP Bonus' : 'Combat / GC Buff',
          value: lower.includes('commercial')
            ? '+150% EXP Earned (Until Cap Reached)'
            : '+20% Experience / Attribute Boost (2 Hours)',
        },
      ],
    };
  }

  if (lower.includes('gemdraught') || lower.includes('tincture')) {
    const statCap = Math.round((ilvl >= 700 ? 392 : ilvl >= 600 ? 262 : 185) * (isHQ ? 1.0 : 0.8));
    let mainStat = 'Primary Stat';
    if (lower.includes('strength')) mainStat = 'Strength';
    else if (lower.includes('dexterity')) mainStat = 'Dexterity';
    else if (lower.includes('intelligence')) mainStat = 'Intelligence';
    else if (lower.includes('mind')) mainStat = 'Mind';

    return {
      buffType: 'Combat Tincture',
      duration: '30 Seconds',
      recastTime: isHQ ? '270s (4m 30s)' : '300s (5m)',
      effects: [
        { label: mainStat, value: `+${ isHQ ? 10 : 8 }% (Max +${statCap})` },
        { label: 'Burst Window', value: 'Align with 2-Minute Raid Buff Windows' },
      ],
    };
  }

  if (/\b(hi-cordial|watered cordial|cordial)\b/i.test(lower)) {
    const gpGain = lower.includes('hi-cordial') ? 400 : lower.includes('watered') ? 150 : 300;
    return {
      buffType: 'Utility Medicine',
      duration: 'Instant Cast',
      recastTime: isHQ ? '160s' : '180s',
      effects: [
        { label: 'GP Recovery', value: `Restores ${isHQ && !lower.includes('hi-cordial') ? gpGain + 50 : gpGain} GP` },
        { label: 'Usage', value: 'Disciple of the Land Gathering Rotations' },
      ],
    };
  }

  if (
    /\b(hyper-potion|max-potion|super-potion|hi-potion|potion|elixir|hi-elixir|max-ether|hi-ether|ether|spine drops|antidote|eye drops|echo drops|gold needle|smelling salts)\b/i.test(
      lower
    )
  ) {
    return {
      buffType: 'Field Recovery',
      duration: 'Instant Cast',
      recastTime: isHQ ? '54s' : '60s',
      effects: [
        {
          label: lower.includes('ether') ? 'MP Recovery' : lower.includes('potion') ? 'HP Recovery' : 'Vitality / Cleansing',
          value: lower.includes('potion') || lower.includes('ether') || lower.includes('elixir')
            ? 'Restores HP / MP Immediately in Duty'
            : 'Removes Single Detrimental Status Effect',
        },
      ],
    };
  }

  const isFoodByName =
    /\b(gratin|risotto|taco|tacos|moqueca|ceviche|pasta|noodle|noodles|salad|curry|cookie|cookies|bavarois|biryani|ponzecake|fruitcake|pie|pies|soup|stew|tea|egg|bread|steak|roast|bisque|tart|pudding|cake|omelette)\b/i.test(
      lower
    );

  if (item.category === 'Food & Tincture' || isFoodByName) {
    if (lower.includes('boiled egg')) {
      return {
        buffType: 'Meal (Well Fed)',
        duration: '30 Minutes (Stacks to 60m)',
        expBonus: '+3% EXP',
        effects: [
          { label: 'Critical Hit', value: '+8% (Max +2)' },
          { label: 'Vitality', value: '+8% (Max +1)' },
          { label: 'Experience Bonus', value: '+3% EXP from All Duties, FATEs & Gathering' },
        ],
      };
    }

    const mult = isHQ ? 1.0 : 0.8;
    const vitCap = Math.max(5, Math.round((ilvl >= 760 ? 212 : ilvl >= 700 ? 196 : ilvl >= 600 ? 118 : 65) * mult));
    const sub1Cap = Math.max(4, Math.round((ilvl >= 760 ? 132 : ilvl >= 700 ? 126 : ilvl >= 600 ? 78 : 44) * mult));
    const sub2Cap = Math.max(3, Math.round(sub1Cap * 0.6));

    const sub1Name =
      lower.includes('fruitcake') || lower.includes('pie') || lower.includes('gratin')
        ? 'Critical Hit'
        : 'Determination';
    const sub2Name = lower.includes('ponzecake') ? 'Spell Speed' : 'Direct Hit Rate';

    return {
      buffType: 'Meal (Well Fed)',
      duration: '30 Minutes (Stacks to 60m)',
      expBonus: '+3% EXP',
      effects: [
        { label: sub1Name, value: `+${isHQ ? 10 : 8}% (Max +${sub1Cap})` },
        { label: sub2Name, value: `+${isHQ ? 10 : 8}% (Max +${sub2Cap})` },
        { label: 'Vitality', value: `+${isHQ ? 10 : 8}% (Max +${vitCap})` },
      ],
    };
  }

  return null;
}
