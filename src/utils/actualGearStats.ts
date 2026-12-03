import { FFXIVActualGearStatEntry, FFXIVActualGearStats } from '../types/ffxiv';

const PRIMARY_STAT_MAP: Record<string, { abbr: string; isPrimary: boolean }> = {
  Strength: { abbr: 'STR', isPrimary: true },
  Dexterity: { abbr: 'DEX', isPrimary: true },
  Vitality: { abbr: 'VIT', isPrimary: true },
  Intelligence: { abbr: 'INT', isPrimary: true },
  Mind: { abbr: 'MND', isPrimary: true },
  Craftsmanship: { abbr: 'CMS', isPrimary: true },
  Gathering: { abbr: 'GTH', isPrimary: true },
};

const SECONDARY_STAT_ABBR: Record<string, string> = {
  'Critical Hit': 'CRT',
  'Direct Hit Rate': 'DH',
  Determination: 'DET',
  'Skill Speed': 'SKS',
  'Spell Speed': 'SPS',
  Tenacity: 'TEN',
  Piety: 'PIE',
  Control: 'CRL',
  CP: 'CP',
  Perception: 'PCP',
  GP: 'GP',
};

const IGNORED_GARLAND_ATTR_KEYS = new Set([
  'Defense',
  'Magic Defense',
  'Physical Damage',
  'Magic Damage',
  'Delay',
  'Auto-attack',
  'Block Strength',
  'Block Rate',
]);

export function isSoulCrystalItem(
  item?: { name?: string; uiCategory?: string } | null,
  armorySlot?: string
): boolean {
  if (!item && !armorySlot) return false;
  const nameLower = (item?.name || '').trim().toLowerCase();
  const uiCatLower = (item?.uiCategory || '').trim().toLowerCase();
  const armoryLower = (armorySlot || '').trim().toLowerCase();
  return (
    uiCatLower === 'soul crystal' ||
    armoryLower === 'soul_crystal' ||
    armoryLower === 'soul crystal' ||
    /^soul of (?:the )?/i.test(nameLower)
  );
}

function classifyStatEntry(statName: string, value: number): FFXIVActualGearStatEntry {
  const primaryMeta = PRIMARY_STAT_MAP[statName];
  if (primaryMeta) {
    return {
      name: statName,
      abbr: primaryMeta.abbr,
      value,
      isPrimary: true,
    };
  }
  const abbr =
    SECONDARY_STAT_ABBR[statName] ||
    statName
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase()
      .slice(0, 4);
  return {
    name: statName,
    abbr,
    value,
    isPrimary: false,
  };
}

/**
 * Extracts real equipment stats from an XIVAPI v2 `Item` sheet row (`fields`).
 */
export function extractXivapiActualStats(
  fields: any,
  isSoulCrystal: boolean = false
): FFXIVActualGearStats | undefined {
  if (!fields || typeof fields !== 'object') return undefined;

  const classJobAbbrs =
    typeof fields.ClassJobCategory?.fields?.Name === 'string' &&
    fields.ClassJobCategory.fields.Name.trim()
      ? fields.ClassJobCategory.fields.Name.trim()
      : undefined;

  if (isSoulCrystal) {
    return {
      classJobAbbrs,
      materiaSlots: 0,
      canPentameld: false,
      isDesynthable: false,
      primaryStats: [],
      secondaryStats: [],
      source: 'xivapi',
    };
  }

  const defense = Number(fields.DefensePhys) > 0 ? Number(fields.DefensePhys) : undefined;
  const magicDefense = Number(fields.DefenseMag) > 0 ? Number(fields.DefenseMag) : undefined;
  const physicalDamage = Number(fields.DamagePhys) > 0 ? Number(fields.DamagePhys) : undefined;
  const magicDamage = Number(fields.DamageMag) > 0 ? Number(fields.DamageMag) : undefined;
  const delayMs = Number(fields.Delayms) || 0;
  const delaySeconds = delayMs > 0 ? (delayMs / 1000).toFixed(2) : undefined;
  const dmgForAa = physicalDamage || magicDamage || 0;
  const autoAttack =
    dmgForAa > 0 && delayMs > 0
      ? Math.round(dmgForAa * (delayMs / 3000) * 100) / 100
      : undefined;
  const blockStrength = Number(fields.Block) > 0 ? Number(fields.Block) : undefined;
  const blockRate = Number(fields.BlockRate) > 0 ? Number(fields.BlockRate) : undefined;
  const materiaSlots =
    typeof fields.MateriaSlotCount === 'number' && fields.MateriaSlotCount > 0
      ? fields.MateriaSlotCount
      : 0;
  const canPentameld = Boolean(fields.IsAdvancedMeldingPermitted);
  const isDesynthable =
    typeof fields.Desynth === 'number' ? fields.Desynth > 0 : undefined;

  const primaryStats: FFXIVActualGearStatEntry[] = [];
  const secondaryStats: FFXIVActualGearStatEntry[] = [];

  const baseParams = Array.isArray(fields.BaseParam) ? fields.BaseParam : [];
  const baseValues = Array.isArray(fields.BaseParamValue) ? fields.BaseParamValue : [];
  const count = Math.min(baseParams.length, baseValues.length);
  for (let i = 0; i < count; i++) {
    const paramName = String(baseParams[i]?.fields?.Name || '').trim();
    const val = Number(baseValues[i] || 0);
    if (!paramName || !Number.isFinite(val) || val <= 0) continue;
    const entry = classifyStatEntry(paramName, val);
    if (entry.isPrimary) {
      primaryStats.push(entry);
    } else {
      secondaryStats.push(entry);
    }
  }

  return {
    defense,
    magicDefense,
    physicalDamage,
    magicDamage,
    autoAttack,
    delaySeconds,
    blockStrength,
    blockRate,
    materiaSlots,
    canPentameld,
    primaryStats,
    secondaryStats,
    classJobAbbrs,
    isDesynthable,
    source: 'xivapi',
  };
}

/**
 * Extracts real equipment stats from a GarlandTools `data.item` payload.
 */
export function extractGarlandActualStats(
  it: any,
  isSoulCrystal: boolean = false
): FFXIVActualGearStats | undefined {
  if (!it || typeof it !== 'object') return undefined;

  const classJobAbbrs =
    typeof it.jobCategories === 'string' && it.jobCategories.trim()
      ? it.jobCategories.trim()
      : undefined;

  if (isSoulCrystal) {
    return {
      classJobAbbrs,
      materiaSlots: 0,
      canPentameld: false,
      isDesynthable: false,
      primaryStats: [],
      secondaryStats: [],
      source: 'garlandtools',
    };
  }

  const attr = it.attr && typeof it.attr === 'object' ? it.attr : {};
  const defense = Number(attr['Defense']) > 0 ? Number(attr['Defense']) : undefined;
  const magicDefense =
    Number(attr['Magic Defense']) > 0 ? Number(attr['Magic Defense']) : undefined;
  const physicalDamage =
    Number(attr['Physical Damage']) > 0 ? Number(attr['Physical Damage']) : undefined;
  const magicDamage =
    Number(attr['Magic Damage']) > 0 ? Number(attr['Magic Damage']) : undefined;
  const delayNum = Number(attr['Delay']) || 0;
  const delaySeconds = delayNum > 0 ? delayNum.toFixed(2) : undefined;
  const dmgForAa = physicalDamage || magicDamage || 0;
  const autoAttack =
    dmgForAa > 0 && delayNum > 0
      ? Math.round(dmgForAa * (delayNum / 3) * 100) / 100
      : undefined;
  const blockStrength =
    Number(attr['Block Strength']) > 0 ? Number(attr['Block Strength']) : undefined;
  const blockRate =
    Number(attr['Block Rate']) > 0 ? Number(attr['Block Rate']) : undefined;
  const materiaSlots =
    typeof it.sockets === 'number' && it.sockets > 0 ? it.sockets : 0;
  const canPentameld = !it.advancedMeldingForbidden && Boolean(it.hq);

  const primaryStats: FFXIVActualGearStatEntry[] = [];
  const secondaryStats: FFXIVActualGearStatEntry[] = [];
  Object.entries(attr).forEach(([statName, rawVal]) => {
    if (IGNORED_GARLAND_ATTR_KEYS.has(statName)) return;
    const val = Number(rawVal);
    if (!Number.isFinite(val) || val <= 0) return;
    const entry = classifyStatEntry(statName, val);
    if (entry.isPrimary) {
      primaryStats.push(entry);
    } else {
      secondaryStats.push(entry);
    }
  });

  const isDesynthable =
    typeof it.desynth === 'number'
      ? it.desynth > 0
      : Number(it.category) === 62
      ? false
      : undefined;

  return {
    defense,
    magicDefense,
    physicalDamage,
    magicDamage,
    autoAttack,
    delaySeconds,
    blockStrength,
    blockRate,
    materiaSlots,
    canPentameld,
    primaryStats,
    secondaryStats,
    classJobAbbrs,
    isDesynthable,
    source: 'garlandtools',
  };
}
