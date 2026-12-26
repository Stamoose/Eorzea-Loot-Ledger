import React, { useState, useMemo, useEffect, useRef, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import {
  Shield,
  Sword,
  Gem,
  ChevronRight,
  ChevronDown,
  TrendingUp,
  MapPin,
  Coins,
  Compass,
  Award,
  Zap,
  Info,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  X,
  Camera,
  UserCheck,
  Target,
  Flame,
  Activity,
  Milestone,
  Gauge,
  Layers,
  CircleDot,
  ArrowUp,
} from 'lucide-react';
import { LodestoneCharacter, GearItem, GearSlotKey, GearUpgradeOption, CharacterGearSet, InventorySlot, FFXIVItem, StorageLocation } from '../types/ffxiv';
import { inferDataCenterForWorld } from '../services/universalisService';
import { buildDynamicGearSetFromLodestone, getSlotMaxBiSItemLevel, inferGearItemLevel } from '../data/gearDatabase';
import { findLevelingGearEntryByName } from '../data/levelingGearCatalog';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip, deriveAuthenticRarity } from './ItemHoverTooltip';
import { BeveledItemCard, BeveledIconSocket, BeveledCardTone, resolveSlotBeveledTone } from './BeveledItemCard';
import { classifyFFXIVItem } from '../utils/itemClassificationHelper';
import { PortraitFiligreeFrame } from './PortraitFiligreeFrame';
import { CharacterPlateTitle } from './CharacterPlateTitle';
import { formatJobName, JobProfile, JobStatCategory, matchToolOrWeaponToJobProfile, resolveJobProfile } from '../utils/jobHelper';
import { getGlamourJobRoleInfo, getGlamourSlotCategory } from '../utils/glamourHelper';
import { resolveMateriaInfo } from '../utils/materiaHelper';
import { cleanRetainerDisplayName, formatSlotLocationLabel, LocationQuantity } from '../utils/locationHelper';
import { MODAL_GLOW_PRESETS } from '../utils/modalThemeGlow';
import {
  batchResolveItemsFromServer,
  batchResolveItemIconsAndIdsByName,
  getCachedItemIconAndIdByName,
  getCachedItemMetadata,
  isGenericPlaceholderIcon,
  normalizeLookupItemName,
  ResolvedItemIconAndId,
} from '../services/ffxivApiService';
import { safeSetItem } from '../services/storageService';
import { PortraitAuraCanvas } from './PortraitAuraCanvas';
import { getFallbackToneBorderColor } from '../utils/iconColorSampler';

interface CharacterGearViewProps {
  character: LodestoneCharacter;
  inventory?: InventorySlot[];
  equippedTitle?: string;
  equippedTitleIsPrefix?: boolean;
  isDarkMode: boolean;
  isActive?: boolean;
  onUpdateCharacter?: (updated: LodestoneCharacter) => void;
  onSelectItem?: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onNavigateToTab?: (tab: 'inventory' | 'relic_planner' | 'raid_gear' | 'encyclopedia' | 'analytics') => void;
  onNavigateToTitles?: () => void;
  onOpenLodestoneSyncModal: () => void;
  onOpenShareCard?: () => void;
}

// Helper to determine Materia Gem Color by Stat
export const getMateriaColor = (statName: string): { bg: string; border: string; glow: string; text: string } => {
  const s = (statName || '').toLowerCase();
  if (s.includes('crit')) {
    return { bg: 'bg-cyan-400', border: 'border-cyan-300', glow: 'shadow-[0_0_8px_rgba(34,211,238,0.9)]', text: 'text-cyan-300' };
  }
  if (s.includes('direct') || s.includes('d.hit')) {
    return { bg: 'bg-sky-400', border: 'border-sky-300', glow: 'shadow-[0_0_8px_rgba(56,189,248,0.9)]', text: 'text-sky-300' };
  }
  if (s.includes('det') || s.includes('determination')) {
    return { bg: 'bg-purple-400', border: 'border-purple-300', glow: 'shadow-[0_0_8px_rgba(168,85,247,0.9)]', text: 'text-purple-300' };
  }
  if (s.includes('speed') || s.includes('skspd') || s.includes('spspd')) {
    return { bg: 'bg-emerald-400', border: 'border-emerald-300', glow: 'shadow-[0_0_8px_rgba(52,211,153,0.9)]', text: 'text-emerald-300' };
  }
  if (s.includes('tenacity') || s.includes('piety')) {
    return { bg: 'bg-amber-400', border: 'border-amber-300', glow: 'shadow-[0_0_8px_rgba(245,158,11,0.9)]', text: 'text-amber-300' };
  }
  return { bg: 'bg-rose-400', border: 'border-rose-300', glow: 'shadow-[0_0_8px_rgba(251,113,133,0.9)]', text: 'text-rose-300' };
};

const TRACKED_PHYSICAL_STORAGE_LOCATIONS = new Set<StorageLocation>([
  'inventory_1',
  'inventory_2',
  'inventory_3',
  'inventory_4',
  'armory_chest',
  'saddlebag',
  'retainer_1',
  'retainer_2',
  'retainer_3',
  'retainer_4',
  'retainer_5',
  'retainer_6',
  'retainer_7',
  'retainer_8',
  'retainer_9',
  'retainer_10',
  'retainer_equipped',
]);

function mapGearSlotToIconSlot(slotKey?: GearSlotKey): string | undefined {
  switch (slotKey) {
    case 'main_hand':
    case 'off_hand':
      return 'weapon';
    case 'head':
    case 'body':
    case 'hands':
    case 'legs':
    case 'feet':
      return slotKey;
    case 'right_ring':
    case 'left_ring':
      return 'ring';
    case 'ears':
    case 'neck':
    case 'wrists':
      return 'accessory';
    default:
      return undefined;
  }
}

const JOB_EQUIP_ABBRS: Record<string, string[]> = {
  PLD: ['PLD', 'GLA'],
  GLA: ['GLA', 'PLD'],
  WAR: ['WAR', 'MRD'],
  MRD: ['MRD', 'WAR'],
  DRK: ['DRK'],
  GNB: ['GNB'],
  WHM: ['WHM', 'CNJ'],
  CNJ: ['CNJ', 'WHM'],
  SCH: ['SCH', 'ACN'],
  AST: ['AST'],
  SGE: ['SGE'],
  MNK: ['MNK', 'PGL'],
  PGL: ['PGL', 'MNK'],
  DRG: ['DRG', 'LNC'],
  LNC: ['LNC', 'DRG'],
  NIN: ['NIN', 'ROG'],
  ROG: ['ROG', 'NIN'],
  SAM: ['SAM'],
  RPR: ['RPR'],
  VPR: ['VPR'],
  BRD: ['BRD', 'ARC'],
  ARC: ['ARC', 'BRD'],
  MCH: ['MCH'],
  DNC: ['DNC'],
  BLM: ['BLM', 'THM'],
  THM: ['THM', 'BLM'],
  SMN: ['SMN', 'ACN'],
  ACN: ['ACN', 'SMN', 'SCH'],
  RDM: ['RDM'],
  PCT: ['PCT'],
  BLU: ['BLU'],
  CRP: ['CRP'],
  BSM: ['BSM'],
  ARM: ['ARM'],
  GSM: ['GSM'],
  LTW: ['LTW'],
  WVR: ['WVR'],
  ALC: ['ALC'],
  CUL: ['CUL'],
  MIN: ['MIN'],
  BTN: ['BTN'],
  FSH: ['FSH'],
};

const WEAPON_UI_CATEGORY_OWNERS: Array<[RegExp, string[]]> = [
  [/pugilist'?s arm/i, ['MNK', 'PGL']],
  [/samurai'?s arm/i, ['SAM']],
  [/gladiator'?s arm/i, ['PLD', 'GLA']],
  [/marauder'?s arm/i, ['WAR', 'MRD']],
  [/dark knight'?s arm/i, ['DRK']],
  [/gunbreaker'?s arm/i, ['GNB']],
  [/lancer'?s arm/i, ['DRG', 'LNC']],
  [/reaper'?s arm/i, ['RPR']],
  [/rogue'?s arm/i, ['NIN', 'ROG']],
  [/viper'?s arm/i, ['VPR']],
  [/archer'?s arm/i, ['BRD', 'ARC']],
  [/machinist'?s arm/i, ['MCH']],
  [/dancer'?s arm/i, ['DNC']],
  [/conjurer'?s arm/i, ['WHM', 'CNJ']],
  [/scholar'?s arm/i, ['SCH']],
  [/astrologian'?s arm/i, ['AST']],
  [/sage'?s arm/i, ['SGE']],
  [/thaumaturge'?s arm/i, ['BLM', 'THM']],
  [/arcanist'?s grimoire/i, ['SMN', 'SCH', 'ACN']],
  [/red mage'?s arm/i, ['RDM']],
  [/pictomancer'?s arm/i, ['PCT']],
  [/blue mage'?s arm/i, ['BLU']],
  [/carpenter'?s (?:primary|secondary) tool/i, ['CRP']],
  [/blacksmith'?s (?:primary|secondary) tool/i, ['BSM']],
  [/armorer'?s (?:primary|secondary) tool/i, ['ARM']],
  [/goldsmith'?s (?:primary|secondary) tool/i, ['GSM']],
  [/leatherworker'?s (?:primary|secondary) tool/i, ['LTW']],
  [/weaver'?s (?:primary|secondary) tool/i, ['WVR']],
  [/alchemist'?s (?:primary|secondary) tool/i, ['ALC']],
  [/culinarian'?s (?:primary|secondary) tool/i, ['CUL']],
  [/miner'?s (?:primary|secondary) tool/i, ['MIN']],
  [/botanist'?s (?:primary|secondary) tool/i, ['BTN']],
  [/(?:fisher'?s (?:primary|secondary) tool|fishing tackle)/i, ['FSH']],
  [/\bshield\b/i, ['PLD', 'GLA']],
];

function inferEquipLevelFromItemLevel(ilvl: number, itemName?: string): number {
  const catalogEntry = findLevelingGearEntryByName(itemName);
  if (catalogEntry) return catalogEntry.equipLevel;

  const lower = (itemName || '').toLowerCase();
  if (lower.includes('courtly lover') || lower.includes('bygone brass') || lower.includes('grand champion') || lower.includes('aac heavyweight') || lower.includes('aac cruiserweight') || lower.includes('aac light-heavy') || lower.includes('quetzalli') || lower.includes('historia') || lower.includes('ceremonial') || lower.includes('archeo kingdom') || lower.includes('neo kingdom')) {
    return 100;
  }
  if (lower.includes('augmented credendum') || lower.includes('credendum')) return 90;
  if (lower.includes('augmented cryptlurker') || lower.includes('cryptlurker')) return 80;
  if (lower.includes('augmented scaevan') || lower.includes('scaevan')) return 70;
  if (lower.includes('xenobian') || lower.includes('valerian')) return 69;
  if (lower.includes('gazelleskin') || lower.includes('molybdenum') || lower.includes('palladium') || lower.includes('twinsilk')) return 68;
  if (lower.includes('yanxian')) return 67;
  if (lower.includes('marid leather') || lower.includes('doman steel') || lower.includes('serge ') || lower.includes('azurite')) return 66;
  if (lower.includes("nomad's")) return 65;
  if (lower.includes('tigerskin') || lower.includes('high steel') || lower.includes('doman iron') || lower.includes('kudzu') || lower.includes('star spinel') || lower.includes('durium')) return 64;
  if (lower.includes('augmented shire') || lower.includes('shire ')) return 60;
  if (lower.includes('augmented ironworks') || lower.includes('ironworks')) return 50;

  if (ilvl >= 690) return 100;
  if (ilvl >= 675) return 98;
  if (ilvl >= 672) return 97;
  if (ilvl >= 669) return 96;
  if (ilvl >= 666) return 95;
  if (ilvl >= 663) return 94;
  if (ilvl >= 650) return 90;
  if (ilvl >= 545) return 88;
  if (ilvl >= 542) return 87;
  if (ilvl >= 539) return 86;
  if (ilvl >= 536) return 85;
  if (ilvl >= 533) return 84;
  if (ilvl >= 520) return 80;
  if (ilvl >= 418) return 79;
  if (ilvl >= 415) return 78;
  if (ilvl >= 412) return 77;
  if (ilvl >= 409) return 76;
  if (ilvl >= 406) return 75;
  if (ilvl >= 403) return 74;
  if (ilvl >= 390) return 70;
  if (ilvl >= 288) return 69;
  if (ilvl >= 285) return 68;
  if (ilvl >= 282) return 67;
  if (ilvl >= 279) return 66;
  if (ilvl >= 276) return 65;
  if (ilvl >= 273) return 64;
  if (ilvl >= 265) return 62;
  if (ilvl >= 160) return 60;
  if (ilvl >= 154) return 59;
  if (ilvl >= 148) return 57;
  if (ilvl >= 142) return 55;
  if (ilvl >= 136) return 53;
  if (ilvl >= 50) return 50;
  return 1;
}

function resolveEffectiveEquipLevel(
  rawEquip: number | undefined,
  effectiveIlvl: number,
  itemName?: string
): number {
  const catalogEntry = findLevelingGearEntryByName(itemName);
  if (catalogEntry) return catalogEntry.equipLevel;

  const inferred = inferEquipLevelFromItemLevel(effectiveIlvl, itemName);
  const numericRaw = typeof rawEquip === 'number' && Number.isFinite(rawEquip) ? rawEquip : 0;

  // Never trust bogus equipLevel <= 1 on ilvl 50+ or named endgame items (e.g., Archeo Kingdom ilvl 710)
  if (inferred >= 50 && (numericRaw <= 1 || effectiveIlvl >= 700)) {
    return Math.max(numericRaw, inferred);
  }
  if (numericRaw > 1) return numericRaw;
  if (effectiveIlvl >= 50 || inferred > 1) return inferred;
  return numericRaw > 0 ? numericRaw : inferred;
}

function getActiveUpgradeTierFloor(jobLevel: number): number {
  if (jobLevel <= 0) return 1;
  if (jobLevel >= 100) return 100;
  if (jobLevel >= 50) return Math.floor(jobLevel / 10) * 10;
  return Math.max(1, jobLevel - 4);
}

function getExpansionFromEquipLevel(equipLevel: number): FFXIVItem['utility']['expansion'] {
  if (equipLevel <= 50) return 'A Realm Reborn';
  if (equipLevel <= 60) return 'Heavensward';
  if (equipLevel <= 70) return 'Stormblood';
  if (equipLevel <= 80) return 'Shadowbringers';
  if (equipLevel <= 90) return 'Endwalker';
  return 'Dawntrail';
}

function doesInventorySlotMatchGearSlot(invSlot: InventorySlot, targetSlotKey: GearSlotKey): boolean {
  if (targetSlotKey === 'soul_crystal') return false;
  const item = invSlot.item;
  if (!item) return false;

  const cachedMeta = item.id && item.id > 0 ? getCachedItemMetadata(item.id) : null;
  const ui = (item.uiCategory || cachedMeta?.uiCategory || '').toLowerCase().trim();
  if (ui === 'soul crystal' || ui === 'outfits') return false;

  const equipSlotCat = item.equipSlotCategory ?? cachedMeta?.equipSlotCategory;
  if (typeof equipSlotCat === 'number' && equipSlotCat > 0) {
    if (equipSlotCat === 2 && targetSlotKey !== 'off_hand') return false;
    if ((equipSlotCat === 1 || equipSlotCat === 13) && targetSlotKey !== 'main_hand') return false;
  }

  const armory = (invSlot.armorySlot || '').toLowerCase().trim();
  if (armory) {
    if (armory === 'soul crystal' || armory === 'soul_crystal' || armory === 'soulcrystals') return false;
    if (armory === 'main hand' || armory === 'main_hand' || armory === 'mainhand') return targetSlotKey === 'main_hand';
    if (armory === 'off hand' || armory === 'off_hand' || armory === 'offhand') return targetSlotKey === 'off_hand';
    if (armory === 'head') return targetSlotKey === 'head';
    if (armory === 'body') return targetSlotKey === 'body';
    if (armory === 'hands') return targetSlotKey === 'hands';
    if (armory === 'legs') return targetSlotKey === 'legs';
    if (armory === 'feet') return targetSlotKey === 'feet';
    if (armory === 'ears' || armory === 'ear' || armory === 'earrings') return targetSlotKey === 'ears';
    if (armory === 'neck' || armory === 'necklace') return targetSlotKey === 'neck';
    if (armory === 'wrists' || armory === 'wrist' || armory === 'bracelets') return targetSlotKey === 'wrists';
    if (armory === 'rings' || armory === 'ring' || armory === 'right ring' || armory === 'right_ring' || armory === 'left ring' || armory === 'left_ring') {
      return targetSlotKey === 'right_ring' || targetSlotKey === 'left_ring';
    }
    return false;
  }

  if (ui) {
    if (ui === 'shield' || ui.includes('secondary tool') || ui === 'fishing tackle') return targetSlotKey === 'off_hand';
    if (ui.endsWith('arm') || ui.includes('grimoire') || ui.includes('primary tool')) return targetSlotKey === 'main_hand';
    if (ui === 'head') return targetSlotKey === 'head';
    if (ui === 'body') return targetSlotKey === 'body';
    if (ui === 'hands') return targetSlotKey === 'hands';
    if (ui === 'legs') return targetSlotKey === 'legs';
    if (ui === 'feet') return targetSlotKey === 'feet';
    if (ui === 'earrings') return targetSlotKey === 'ears';
    if (ui === 'necklace') return targetSlotKey === 'neck';
    if (ui === 'bracelets') return targetSlotKey === 'wrists';
    if (ui === 'ring') return targetSlotKey === 'right_ring' || targetSlotKey === 'left_ring';
    return false;
  }

  if (item.category !== 'Gear & Glamour') return false;
  const glamourSlot = getGlamourSlotCategory(item);
  if (glamourSlot === 'Outfits') return false;
  if (glamourSlot === 'Weapons') {
    const isShieldName = /\b(shield|buckler|scutum|targe|hoplon|aegis|aspis|parma)\b/i.test(item.name || '');
    return targetSlotKey === (isShieldName ? 'off_hand' : 'main_hand');
  }
  if (glamourSlot === 'Head') return targetSlotKey === 'head';
  if (glamourSlot === 'Body') return targetSlotKey === 'body';
  if (glamourSlot === 'Hands') return targetSlotKey === 'hands';
  if (glamourSlot === 'Legs') return targetSlotKey === 'legs';
  if (glamourSlot === 'Feet') return targetSlotKey === 'feet';
  if (glamourSlot === 'Accessories') {
    const n = (item.name || '').toLowerCase();
    if (/\b(earring|earrings|ear cuff)\b/.test(n)) return targetSlotKey === 'ears';
    if (/\b(choker|necklace|gorget|pendant|neckband|ribbon)\b/.test(n)) return targetSlotKey === 'neck';
    if (/\b(bracelet|bracelets|wristlet|wristband|wristwraps|armillae|bangle)\b/.test(n)) return targetSlotKey === 'wrists';
    if (/\bring\b/.test(n)) return targetSlotKey === 'right_ring' || targetSlotKey === 'left_ring';
  }
  return false;
}

function canActiveJobEquipInventoryItem(
  item: FFXIVItem,
  targetSlotKey: GearSlotKey,
  jobProfile: JobProfile
): boolean {
  const abbrUpper = (jobProfile.abbr || '').toUpperCase();
  const allowedAbbrs = JOB_EQUIP_ABBRS[abbrUpper] || [abbrUpper];
  const isAccessory = ['ears', 'neck', 'wrists', 'right_ring', 'left_ring'].includes(targetSlotKey);
  const isWeaponSlot = targetSlotKey === 'main_hand' || targetSlotKey === 'off_hand';

  const cachedMeta = item.id && item.id > 0 ? getCachedItemMetadata(item.id) : null;
  const catalogEntry = findLevelingGearEntryByName(item.name);

  const effectiveUiCat = (item.uiCategory || cachedMeta?.uiCategory || '').trim();
  const uiLower = effectiveUiCat.toLowerCase();
  const effectiveCjc = (
    item.classJobCategory ||
    item.actualStats?.classJobAbbrs ||
    cachedMeta?.classJobCategory ||
    cachedMeta?.actualStats?.classJobAbbrs ||
    catalogEntry?.jobs ||
    ''
  ).trim();

  // Check weapon/shield/tool UI category ownership (e.g. Marauder's Arm -> MRD/WAR, Thaumaturge's Arm -> THM/BLM)
  let matchedWeaponUiOwners: string[] | null = null;
  if (uiLower) {
    for (const [pattern, owners] of WEAPON_UI_CATEGORY_OWNERS) {
      if (pattern.test(uiLower)) {
        matchedWeaponUiOwners = owners;
        break;
      }
    }
  }

  if (isWeaponSlot) {
    if (targetSlotKey === 'off_hand') {
      const canUseOffHand =
        allowedAbbrs.includes('PLD') ||
        allowedAbbrs.includes('GLA') ||
        jobProfile.role === 'crafter' ||
        jobProfile.role === 'gatherer';
      if (!canUseOffHand) return false;
    }

    if (matchedWeaponUiOwners) {
      if (!matchedWeaponUiOwners.some((o) => allowedAbbrs.includes(o))) {
        return false;
      }
    } else if (
      uiLower &&
      (uiLower.endsWith('arm') ||
        uiLower.includes('grimoire') ||
        uiLower === 'shield' ||
        uiLower.includes('primary tool') ||
        uiLower.includes('secondary tool') ||
        uiLower === 'fishing tackle')
    ) {
      return false;
    }
  }

  // Enforce authoritative ClassJobCategory when available
  if (effectiveCjc) {
    const cjcUpper = effectiveCjc.toUpperCase();
    if (cjcUpper === 'ALL CLASSES') {
      if (!isWeaponSlot) return true;
      if (matchedWeaponUiOwners) {
        return matchedWeaponUiOwners.some((o) => allowedAbbrs.includes(o));
      }
      const inferredWeaponJob = matchToolOrWeaponToJobProfile(item.name, effectiveUiCat);
      return Boolean(inferredWeaponJob && allowedAbbrs.includes(inferredWeaponJob.abbr));
    }
    if (cjcUpper.includes('DISCIPLE OF WAR') || cjcUpper.includes('DISCIPLES OF WAR') || cjcUpper === 'DOW') {
      if (isWeaponSlot) {
        if (matchedWeaponUiOwners) return matchedWeaponUiOwners.some((o) => allowedAbbrs.includes(o));
        const inferredWeaponJob = matchToolOrWeaponToJobProfile(item.name, effectiveUiCat);
        return Boolean(inferredWeaponJob && allowedAbbrs.includes(inferredWeaponJob.abbr));
      }
      return jobProfile.role === 'tank' || jobProfile.role === 'melee' || jobProfile.role === 'phys_ranged';
    }
    if (cjcUpper.includes('DISCIPLE OF MAGIC') || cjcUpper.includes('DISCIPLES OF MAGIC') || cjcUpper === 'DOM') {
      if (isWeaponSlot) {
        if (matchedWeaponUiOwners) return matchedWeaponUiOwners.some((o) => allowedAbbrs.includes(o));
        const inferredWeaponJob = matchToolOrWeaponToJobProfile(item.name, effectiveUiCat);
        return Boolean(inferredWeaponJob && allowedAbbrs.includes(inferredWeaponJob.abbr));
      }
      return jobProfile.role === 'healer' || jobProfile.role === 'magic_ranged';
    }
    if (cjcUpper.includes('DISCIPLE OF THE HAND') || cjcUpper.includes('DISCIPLES OF THE HAND') || cjcUpper === 'DOH') {
      if (isWeaponSlot) {
        if (matchedWeaponUiOwners) return matchedWeaponUiOwners.some((o) => allowedAbbrs.includes(o));
        const inferredWeaponJob = matchToolOrWeaponToJobProfile(item.name, effectiveUiCat);
        return Boolean(inferredWeaponJob && allowedAbbrs.includes(inferredWeaponJob.abbr));
      }
      return jobProfile.role === 'crafter';
    }
    if (cjcUpper.includes('DISCIPLE OF THE LAND') || cjcUpper.includes('DISCIPLES OF THE LAND') || cjcUpper === 'DOL') {
      if (isWeaponSlot) {
        if (matchedWeaponUiOwners) return matchedWeaponUiOwners.some((o) => allowedAbbrs.includes(o));
        const inferredWeaponJob = matchToolOrWeaponToJobProfile(item.name, effectiveUiCat);
        return Boolean(inferredWeaponJob && allowedAbbrs.includes(inferredWeaponJob.abbr));
      }
      return jobProfile.role === 'gatherer';
    }
    const tokens = new Set(cjcUpper.split(/[\s,/]+/).filter(Boolean));
    return allowedAbbrs.some((abbr) => tokens.has(abbr));
  }

  // Fallback when ClassJobCategory is not yet hydrated on the item
  if (isWeaponSlot) {
    if (matchedWeaponUiOwners) {
      return matchedWeaponUiOwners.some((o) => allowedAbbrs.includes(o));
    }
    const inferredWeaponJob = matchToolOrWeaponToJobProfile(item.name, effectiveUiCat);
    if (inferredWeaponJob) {
      return allowedAbbrs.includes(inferredWeaponJob.abbr);
    }
    return false;
  }

  const nameLower = (item.name || '').toLowerCase();
  const roleSuffixMatch = nameLower.match(/\bof\s+(fending|maiming|striking|scouting|aiming|healing|casting|slaying|crafting|gathering)\b/i);
  if (roleSuffixMatch) {
    const suffix = roleSuffixMatch[1].toLowerCase();
    if (suffix === 'fending') return jobProfile.role === 'tank';
    if (suffix === 'healing') return jobProfile.role === 'healer';
    if (suffix === 'casting') return jobProfile.role === 'magic_ranged';
    if (suffix === 'maiming') return allowedAbbrs.some((a) => ['DRG', 'LNC', 'RPR'].includes(a));
    if (suffix === 'striking') return allowedAbbrs.some((a) => ['MNK', 'PGL', 'SAM'].includes(a));
    if (suffix === 'scouting') return allowedAbbrs.some((a) => ['NIN', 'ROG', 'VPR'].includes(a));
    if (suffix === 'slaying') return allowedAbbrs.some((a) => ['MNK', 'PGL', 'SAM', 'DRG', 'LNC', 'RPR'].includes(a));
    if (suffix === 'aiming') {
      if (isAccessory) {
        return jobProfile.role === 'phys_ranged' || allowedAbbrs.some((a) => ['NIN', 'ROG', 'VPR'].includes(a));
      }
      return jobProfile.role === 'phys_ranged';
    }
    if (suffix === 'crafting') return jobProfile.role === 'crafter';
    if (suffix === 'gathering') return jobProfile.role === 'gatherer';
  }

  const inferred = getGlamourJobRoleInfo({
    ...item,
    ...(effectiveUiCat ? { uiCategory: effectiveUiCat } : {}),
  });
  // Never assume unverified 'All Classes' when ClassJobCategory metadata is missing
  if (inferred.tone === 'all') return false;
  if (JOB_EQUIP_ABBRS[inferred.badgeLabel.toUpperCase()]) {
    return allowedAbbrs.includes(inferred.badgeLabel.toUpperCase());
  }
  if (inferred.badgeLabel === 'Fending') return jobProfile.role === 'tank';
  if (inferred.badgeLabel === 'Healing') return jobProfile.role === 'healer';
  if (inferred.badgeLabel === 'Casting') return jobProfile.role === 'magic_ranged';
  if (inferred.badgeLabel === 'Aiming') {
    return jobProfile.role === 'phys_ranged' || (isAccessory && allowedAbbrs.some((a) => ['NIN', 'ROG', 'VPR'].includes(a)));
  }
  if (inferred.badgeLabel === 'Maiming') return allowedAbbrs.some((a) => ['DRG', 'LNC', 'RPR'].includes(a));
  if (inferred.badgeLabel === 'Striking') return allowedAbbrs.some((a) => ['MNK', 'PGL', 'SAM'].includes(a));
  if (inferred.badgeLabel === 'Scouting') return allowedAbbrs.some((a) => ['NIN', 'ROG', 'VPR'].includes(a));
  if (inferred.badgeLabel === 'Slaying') return allowedAbbrs.some((a) => ['MNK', 'PGL', 'SAM', 'DRG', 'LNC', 'RPR'].includes(a));

  return false;
}

function getPrimaryStatNameForCategory(statCategory: JobStatCategory): string {
  switch (statCategory) {
    case 'healer':
      return 'Mind';
    case 'caster':
      return 'Intelligence';
    case 'phys_ranged':
    case 'melee_dex':
      return 'Dexterity';
    default:
      return 'Strength';
  }
}

interface GearConnectorLine {
  slotKey: GearSlotKey;
  path: string;
  x1: number;
  y1: number;
}

interface GearConnectorOverlayState {
  cx: number;
  cy: number;
  lines: GearConnectorLine[];
}

const GEAR_COLUMN_SIDE: Record<GearSlotKey, 'left' | 'right'> = {
  main_hand: 'left',
  off_hand: 'left',
  head: 'left',
  body: 'left',
  hands: 'left',
  legs: 'left',
  feet: 'left',
  soul_crystal: 'right',
  ears: 'right',
  neck: 'right',
  wrists: 'right',
  right_ring: 'right',
  left_ring: 'right',
};

const ASTROLABE_CX = 800;
const ASTROLABE_CY = 445;

interface AstrolabeTick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
  medium: boolean;
}

interface StarfieldMote {
  cx: number;
  cy: number;
  r: number;
  opacity: number;
  color: string;
  halo?: boolean;
}

const ASTROLABE_INNER_TICKS: AstrolabeTick[] = Array.from({ length: 72 }, (_, idx) => {
  const deg = idx * 5;
  const rad = (deg * Math.PI) / 180;
  const major = deg % 45 === 0;
  const medium = !major && deg % 15 === 0;
  const rInner = 228;
  const rOuter = major ? 248 : medium ? 243 : 237;
  return {
    x1: Number((ASTROLABE_CX + Math.cos(rad) * rInner).toFixed(2)),
    y1: Number((ASTROLABE_CY + Math.sin(rad) * rInner).toFixed(2)),
    x2: Number((ASTROLABE_CX + Math.cos(rad) * rOuter).toFixed(2)),
    y2: Number((ASTROLABE_CY + Math.sin(rad) * rOuter).toFixed(2)),
    major,
    medium,
  };
});

const ASTROLABE_OUTER_TICKS: AstrolabeTick[] = Array.from({ length: 120 }, (_, idx) => {
  const deg = idx * 3;
  const rad = (deg * Math.PI) / 180;
  const major = deg % 45 === 0;
  const medium = !major && deg % 15 === 0;
  const rInner = 382;
  const rOuter = major ? 401 : medium ? 395 : 389;
  return {
    x1: Number((ASTROLABE_CX + Math.cos(rad) * rInner).toFixed(2)),
    y1: Number((ASTROLABE_CY + Math.sin(rad) * rInner).toFixed(2)),
    x2: Number((ASTROLABE_CX + Math.cos(rad) * rOuter).toFixed(2)),
    y2: Number((ASTROLABE_CY + Math.sin(rad) * rOuter).toFixed(2)),
    major,
    medium,
  };
});

const ASTROLABE_GRID_X: number[] = Array.from({ length: 31 }, (_, i) => -400 + i * 80);
const ASTROLABE_GRID_Y: number[] = Array.from({ length: 21 }, (_, i) => -300 + i * 80);

// Deterministic starfield & asymmetrical amber/cyan aether dust motes
const ASTROLABE_STARS: StarfieldMote[] = (() => {
  const motes: StarfieldMote[] = [];
  const seeded = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  // Crisp background starfield
  for (let i = 0; i < 84; i++) {
    const u = seeded(i + 11);
    const v = seeded(i + 137);
    const w = seeded(i + 313);
    motes.push({
      cx: Number((-80 + u * 1760).toFixed(1)),
      cy: Number((-60 + v * 1120).toFixed(1)),
      r: Number((0.55 + w * 0.95).toFixed(2)),
      opacity: Number((0.14 + w * 0.28).toFixed(2)),
      color: i % 4 === 0 ? '#38bdf8' : '#e2e8f0',
    });
  }

  // Asymmetric warm amber & cyan aether dust motes
  const dustClusters: Array<{ x: number; y: number; r: number; amber: boolean; op: number; halo: boolean }> = [
    { x: 185, y: 155, r: 1.8, amber: true, op: 0.42, halo: true },
    { x: 240, y: 210, r: 1.1, amber: false, op: 0.36, halo: false },
    { x: 335, y: 118, r: 1.4, amber: false, op: 0.4, halo: true },
    { x: 420, y: 265, r: 1.0, amber: true, op: 0.32, halo: false },
    { x: 148, y: 520, r: 1.5, amber: false, op: 0.38, halo: true },
    { x: 270, y: 690, r: 2.0, amber: true, op: 0.44, halo: true },
    { x: 390, y: 790, r: 1.2, amber: false, op: 0.3, halo: false },
    { x: 525, y: 185, r: 1.6, amber: true, op: 0.38, halo: true },
    { x: 575, y: 740, r: 1.3, amber: false, op: 0.35, halo: false },
    { x: 645, y: 130, r: 1.2, amber: false, op: 0.34, halo: false },
    { x: 965, y: 145, r: 1.7, amber: true, op: 0.42, halo: true },
    { x: 1055, y: 225, r: 1.2, amber: false, op: 0.38, halo: false },
    { x: 1170, y: 165, r: 2.1, amber: false, op: 0.44, halo: true },
    { x: 1295, y: 275, r: 1.5, amber: true, op: 0.4, halo: true },
    { x: 1425, y: 190, r: 1.1, amber: false, op: 0.34, halo: false },
    { x: 1380, y: 495, r: 1.8, amber: true, op: 0.38, halo: true },
    { x: 1465, y: 650, r: 1.3, amber: false, op: 0.36, halo: false },
    { x: 1265, y: 725, r: 2.2, amber: true, op: 0.46, halo: true },
    { x: 1140, y: 815, r: 1.4, amber: false, op: 0.38, halo: true },
    { x: 990, y: 760, r: 1.1, amber: true, op: 0.34, halo: false },
    { x: 710, y: 860, r: 1.6, amber: false, op: 0.35, halo: true },
    { x: 890, y: 880, r: 1.5, amber: true, op: 0.36, halo: false },
    { x: 112, y: 365, r: 1.2, amber: true, op: 0.3, halo: false },
    { x: 1490, y: 345, r: 1.4, amber: false, op: 0.35, halo: false },
    { x: 465, y: 615, r: 1.3, amber: true, op: 0.32, halo: false },
    { x: 1125, y: 585, r: 1.5, amber: false, op: 0.34, halo: true },
  ];

  for (const d of dustClusters) {
    motes.push({
      cx: d.x,
      cy: d.y,
      r: d.r,
      opacity: d.op,
      color: d.amber ? '#f59e0b' : '#22d3ee',
      halo: d.halo,
    });
  }

  return motes;
})();

const CosmicAstrolabeBackdrop: React.FC = React.memo(() => {
  const cardinalOuter = [
    { x: ASTROLABE_CX, y: ASTROLABE_CY - 382 },
    { x: ASTROLABE_CX + 382, y: ASTROLABE_CY },
    { x: ASTROLABE_CX, y: ASTROLABE_CY + 382 },
    { x: ASTROLABE_CX - 382, y: ASTROLABE_CY },
  ];

  const cardinalInner = [
    { x: ASTROLABE_CX, y: ASTROLABE_CY - 228 },
    { x: ASTROLABE_CX + 228, y: ASTROLABE_CY },
    { x: ASTROLABE_CX, y: ASTROLABE_CY + 228 },
    { x: ASTROLABE_CX - 228, y: ASTROLABE_CY },
  ];

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-0 overflow-clip bg-[#080D17]"
    >
      <div className="sticky top-[98px] h-[calc(100vh-98px)] w-full overflow-hidden">
        {/* Localized Masked Nebula Clouds — preserves crisp #080D17 deep navy space everywhere else */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Wisp 1: Drifting diagonally behind center character portrait's upper-left shoulders — Aether Cyan #22D3EE @ 16% */}
          <div className="pointer-events-none absolute left-[18%] lg:left-[26%] top-[14%] w-[46vw] max-w-[640px] h-[38vh] min-h-[280px] -rotate-[18deg]">
            <div
              className="absolute inset-0 blur-[54px]"
              style={{
                background:
                  'radial-gradient(ellipse 64% 52% at 48% 50%, rgba(34, 211, 238, 0.16) 0%, rgba(34, 211, 238, 0.06) 44%, transparent 68%)',
              }}
            />
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full mix-blend-screen"
              style={{
                maskImage: 'radial-gradient(ellipse at center, black 0%, transparent 68%)',
                WebkitMaskImage: 'radial-gradient(ellipse at center, black 0%, transparent 68%)',
              }}
            >
              <filter id="gear-nebula-wisp-cyan">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.014"
                  numOctaves="4"
                  seed="7"
                  stitchTiles="stitch"
                  result="noise"
                />
                <feColorMatrix
                  type="matrix"
                  in="noise"
                  values="0 0 0 0 0.133  0 0 0 0 0.827  0 0 0 0 0.933  0 0 0 0.24 0"
                />
              </filter>
              <rect width="100%" height="100%" filter="url(#gear-nebula-wisp-cyan)" />
            </svg>
          </div>

          {/* Wisp 2: Smaller localized accent wisps near bottom-left and bottom-right corners — Healer Emerald #10B981 @ 12% */}
          <div className="pointer-events-none absolute -left-[4%] -bottom-[4%] w-[30vw] max-w-[420px] h-[28vh] min-h-[200px] rotate-[12deg]">
            <div
              className="absolute inset-0 blur-[52px]"
              style={{
                background:
                  'radial-gradient(ellipse 62% 54% at 45% 55%, rgba(16, 185, 129, 0.12) 0%, rgba(16, 185, 129, 0.04) 45%, transparent 68%)',
              }}
            />
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full mix-blend-screen"
              style={{
                maskImage: 'radial-gradient(ellipse at center, black 0%, transparent 68%)',
                WebkitMaskImage: 'radial-gradient(ellipse at center, black 0%, transparent 68%)',
              }}
            >
              <filter id="gear-nebula-wisp-emerald-bl">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.014"
                  numOctaves="4"
                  seed="19"
                  stitchTiles="stitch"
                  result="noise"
                />
                <feColorMatrix
                  type="matrix"
                  in="noise"
                  values="0 0 0 0 0.063  0 0 0 0 0.725  0 0 0 0 0.506  0 0 0 0.20 0"
                />
              </filter>
              <rect width="100%" height="100%" filter="url(#gear-nebula-wisp-emerald-bl)" />
            </svg>
          </div>

          <div className="pointer-events-none absolute -right-[4%] -bottom-[4%] w-[30vw] max-w-[420px] h-[28vh] min-h-[200px] -rotate-[14deg]">
            <div
              className="absolute inset-0 blur-[52px]"
              style={{
                background:
                  'radial-gradient(ellipse 62% 54% at 55% 55%, rgba(16, 185, 129, 0.12) 0%, rgba(16, 185, 129, 0.04) 45%, transparent 68%)',
              }}
            />
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full mix-blend-screen"
              style={{
                maskImage: 'radial-gradient(ellipse at center, black 0%, transparent 68%)',
                WebkitMaskImage: 'radial-gradient(ellipse at center, black 0%, transparent 68%)',
              }}
            >
              <filter id="gear-nebula-wisp-emerald-br">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.014"
                  numOctaves="4"
                  seed="31"
                  stitchTiles="stitch"
                  result="noise"
                />
                <feColorMatrix
                  type="matrix"
                  in="noise"
                  values="0 0 0 0 0.063  0 0 0 0 0.725  0 0 0 0 0.506  0 0 0 0.20 0"
                />
              </filter>
              <rect width="100%" height="100%" filter="url(#gear-nebula-wisp-emerald-br)" />
            </svg>
          </div>
        </div>

        {/* Pure Vector Astrolabe, Celestial Grid, Constellation Lines & Starfield */}
        <svg
          viewBox="0 0 1600 1000"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full pointer-events-none relative z-[1]"
        >
        <defs>
          <radialGradient id="astrolabe-grid-fade" cx="50%" cy="44.5%" r="58%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.15" />
          </radialGradient>
          <mask id="astrolabe-grid-mask">
            <rect x="-500" y="-400" width="2600" height="1800" fill="url(#astrolabe-grid-fade)" />
          </mask>
        </defs>

        {/* Subtle Cartesian Vector Grid */}
        <g mask="url(#astrolabe-grid-mask)">
          {ASTROLABE_GRID_X.map((gx) => (
            <line
              key={`gx-${gx}`}
              x1={gx}
              y1={-400}
              x2={gx}
              y2={1400}
              stroke={gx === ASTROLABE_CX || (gx - ASTROLABE_CX) % 320 === 0 ? '#38bdf8' : '#64748b'}
              strokeOpacity={gx === ASTROLABE_CX ? 0.1 : (gx - ASTROLABE_CX) % 320 === 0 ? 0.07 : 0.045}
              strokeWidth={gx === ASTROLABE_CX ? 0.9 : 0.65}
            />
          ))}
          {ASTROLABE_GRID_Y.map((gy) => (
            <line
              key={`gy-${gy}`}
              x1={-500}
              y1={gy}
              x2={2100}
              y2={gy}
              stroke={gy === ASTROLABE_CY || (gy - ASTROLABE_CY) % 320 === 0 ? '#38bdf8' : '#64748b'}
              strokeOpacity={gy === ASTROLABE_CY ? 0.1 : (gy - ASTROLABE_CY) % 320 === 0 ? 0.07 : 0.045}
              strokeWidth={gy === ASTROLABE_CY ? 0.9 : 0.65}
            />
          ))}
        </g>

        {/* Edge-to-Edge Diagonal Crosshairs & Secondary Radial Sightlines */}
        <g>
          <line
            x1={ASTROLABE_CX - 1400}
            y1={ASTROLABE_CY - 1400}
            x2={ASTROLABE_CX + 1400}
            y2={ASTROLABE_CY + 1400}
            stroke="#38bdf8"
            strokeOpacity={0.1}
            strokeWidth={0.9}
          />
          <line
            x1={ASTROLABE_CX - 1400}
            y1={ASTROLABE_CY + 1400}
            x2={ASTROLABE_CX + 1400}
            y2={ASTROLABE_CY - 1400}
            stroke="#38bdf8"
            strokeOpacity={0.1}
            strokeWidth={0.9}
          />
          <line
            x1={ASTROLABE_CX - 1400}
            y1={ASTROLABE_CY}
            x2={ASTROLABE_CX + 1400}
            y2={ASTROLABE_CY}
            stroke="#64748b"
            strokeOpacity={0.11}
            strokeWidth={0.85}
            strokeDasharray="8 10"
          />
          <line
            x1={ASTROLABE_CX}
            y1={ASTROLABE_CY - 1000}
            x2={ASTROLABE_CX}
            y2={ASTROLABE_CY + 1000}
            stroke="#64748b"
            strokeOpacity={0.11}
            strokeWidth={0.85}
            strokeDasharray="8 10"
          />
        </g>

        {/* Concentric Astrolabe Rings & Dashed Orbital Tracks */}
        <g>
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={118} fill="none" stroke="#38bdf8" strokeOpacity={0.11} strokeWidth={0.9} />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={162} fill="none" stroke="#64748b" strokeOpacity={0.12} strokeWidth={0.9} strokeDasharray="4 6" />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={228} fill="none" stroke="#38bdf8" strokeOpacity={0.14} strokeWidth={1.15} />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={248} fill="none" stroke="#64748b" strokeOpacity={0.1} strokeWidth={0.8} />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={308} fill="none" stroke="#38bdf8" strokeOpacity={0.11} strokeWidth={0.95} strokeDasharray="16 8 3 8" />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={382} fill="none" stroke="#38bdf8" strokeOpacity={0.14} strokeWidth={1.25} />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={401} fill="none" stroke="#64748b" strokeOpacity={0.1} strokeWidth={0.8} strokeDasharray="2 7" />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={478} fill="none" stroke="#64748b" strokeOpacity={0.11} strokeWidth={0.95} strokeDasharray="12 10" />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY} r={575} fill="none" stroke="#38bdf8" strokeOpacity={0.08} strokeWidth={0.85} />

          {/* Eccentric Ecliptic Arcs */}
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY - 44} r={296} fill="none" stroke="#64748b" strokeOpacity={0.08} strokeWidth={0.8} strokeDasharray="6 8" />
          <circle cx={ASTROLABE_CX} cy={ASTROLABE_CY + 44} r={296} fill="none" stroke="#38bdf8" strokeOpacity={0.08} strokeWidth={0.8} strokeDasharray="6 8" />
        </g>

        {/* Fine Radial Degree Tick Marks */}
        <g>
          {ASTROLABE_INNER_TICKS.map((t, i) => (
            <line
              key={`it-${i}`}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.major || t.medium ? '#38bdf8' : '#64748b'}
              strokeOpacity={t.major ? 0.14 : t.medium ? 0.12 : 0.085}
              strokeWidth={t.major ? 1.1 : 0.75}
            />
          ))}
          {ASTROLABE_OUTER_TICKS.map((t, i) => (
            <line
              key={`ot-${i}`}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.major || t.medium ? '#38bdf8' : '#64748b'}
              strokeOpacity={t.major ? 0.14 : t.medium ? 0.11 : 0.08}
              strokeWidth={t.major ? 1.15 : 0.7}
            />
          ))}
        </g>

        {/* Four Cardinal Diamond / Circle Nodes (Outer + Inner Rings) */}
        <g>
          {cardinalOuter.map((pt, idx) => (
            <g key={`co-${idx}`}>
              <circle cx={pt.x} cy={pt.y} r={9} fill="#0c1118" fillOpacity={0.7} stroke="#38bdf8" strokeOpacity={0.28} strokeWidth={1} />
              <polygon
                points={`${pt.x},${pt.y - 5.5} ${pt.x + 5.5},${pt.y} ${pt.x},${pt.y + 5.5} ${pt.x - 5.5},${pt.y}`}
                fill="#38bdf8"
                fillOpacity={0.18}
                stroke="#38bdf8"
                strokeOpacity={0.35}
                strokeWidth={0.9}
              />
              <circle cx={pt.x} cy={pt.y} r={1.8} fill="#38bdf8" fillOpacity={0.45} />
            </g>
          ))}
          {cardinalInner.map((pt, idx) => (
            <g key={`ci-${idx}`}>
              <circle cx={pt.x} cy={pt.y} r={5.5} fill="#0c1118" fillOpacity={0.6} stroke="#64748b" strokeOpacity={0.28} strokeWidth={0.9} />
              <polygon
                points={`${pt.x},${pt.y - 3.5} ${pt.x + 3.5},${pt.y} ${pt.x},${pt.y + 3.5} ${pt.x - 3.5},${pt.y}`}
                fill="#38bdf8"
                fillOpacity={0.28}
              />
            </g>
          ))}
        </g>

        {/* Corner Constellation Lines & Luminous Star Nodes */}
        <g fill="none">
          {/* Upper-Left Constellation */}
          <polyline
            points="210,185 292,132 384,178 446,104 510,136"
            stroke="#22D3EE"
            strokeOpacity={0.28}
            strokeWidth={1.1}
          />
          {[
            [210, 185, 2.4],
            [292, 132, 3.2],
            [384, 178, 2.8],
            [446, 104, 3.4],
            [510, 136, 2.2],
          ].map(([cx, cy, r], idx) => (
            <g key={`ulc-${idx}`}>
              <circle cx={cx} cy={cy} r={r * 2.8} fill="#22D3EE" fillOpacity={0.14} />
              <circle cx={cx} cy={cy} r={r} fill="#A5F3FC" fillOpacity={0.75} />
            </g>
          ))}

          {/* Upper-Right Constellation */}
          <polyline
            points="1115,148 1192,102 1272,126 1365,160 1352,216"
            stroke="#22D3EE"
            strokeOpacity={0.26}
            strokeWidth={1.1}
          />
          {[
            [1115, 148, 2.4],
            [1192, 102, 3.0],
            [1272, 126, 2.8],
            [1365, 160, 3.2],
            [1352, 216, 2.2],
          ].map(([cx, cy, r], idx) => (
            <g key={`urc-${idx}`}>
              <circle cx={cx} cy={cy} r={r * 2.8} fill="#22D3EE" fillOpacity={0.14} />
              <circle cx={cx} cy={cy} r={r} fill="#A5F3FC" fillOpacity={0.75} />
            </g>
          ))}

          {/* Lower-Left Constellation */}
          <polyline
            points="448,650 532,570 598,596 632,690 546,668 532,570"
            stroke="#10B981"
            strokeOpacity={0.24}
            strokeWidth={1.0}
          />
          {[
            [448, 650, 2.2],
            [532, 570, 3.1],
            [598, 596, 2.5],
            [632, 690, 2.6],
            [546, 668, 2.4],
          ].map(([cx, cy, r], idx) => (
            <g key={`llc-${idx}`}>
              <circle cx={cx} cy={cy} r={r * 2.8} fill="#10B981" fillOpacity={0.14} />
              <circle cx={cx} cy={cy} r={r} fill="#6EE7B7" fillOpacity={0.72} />
            </g>
          ))}

          {/* Lower-Right Constellation */}
          <polyline
            points="1028,530 1126,486 1168,554 1146,618 1236,640"
            stroke="#22D3EE"
            strokeOpacity={0.24}
            strokeWidth={1.0}
          />
          {[
            [1028, 530, 2.4],
            [1126, 486, 3.0],
            [1168, 554, 2.6],
            [1146, 618, 2.5],
            [1236, 640, 2.3],
          ].map(([cx, cy, r], idx) => (
            <g key={`lrc-${idx}`}>
              <circle cx={cx} cy={cy} r={r * 2.8} fill="#22D3EE" fillOpacity={0.14} />
              <circle cx={cx} cy={cy} r={r} fill="#A5F3FC" fillOpacity={0.72} />
            </g>
          ))}
        </g>

        {/* Crisp Vector Starfield & Warm Amber / Cyan Dust Motes */}
        <g>
          {ASTROLABE_STARS.map((mote, idx) => (
            <g key={`mote-${idx}`}>
              {mote.halo && (
                <circle
                  cx={mote.cx}
                  cy={mote.cy}
                  r={mote.r * 3.4}
                  fill={mote.color}
                  fillOpacity={mote.opacity * 0.16}
                />
              )}
              <circle
                cx={mote.cx}
                cy={mote.cy}
                r={mote.r}
                fill={mote.color}
                fillOpacity={mote.opacity}
              />
            </g>
          ))}
        </g>
      </svg>

        {/* Soft Edge Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_38%,rgba(8,13,23,0.82)_100%)]" />
      </div>
    </div>
  );
});

export const CharacterGearView: React.FC<CharacterGearViewProps> = ({
  character,
  inventory = [],
  equippedTitle,
  equippedTitleIsPrefix,
  isDarkMode,
  isActive = true,
  onUpdateCharacter,
  onSelectItem,
  onNavigateToTab,
  onOpenLodestoneSyncModal,
}) => {
  const [imageLoadFailed, setImageLoadFailed] = useState<boolean>(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const portraitFrameRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const slotCardRefs = useRef<Partial<Record<GearSlotKey, HTMLDivElement | null>>>({});
  const connectorFilterId = useId().replace(/:/g, '');
  const [connectorOverlay, setConnectorOverlay] = useState<GearConnectorOverlayState | null>(null);
  const [hoveredTooltip, setHoveredTooltip] = useState<{ slot: InventorySlot; rect: DOMRect } | null>(null);
  const [storageMetaVersion, setStorageMetaVersion] = useState<number>(0);
  const requestedStorageMetaRef = useRef<Set<number>>(new Set());

  const activeGearSet: CharacterGearSet = useMemo(() => {
    return buildDynamicGearSetFromLodestone(character);
  }, [character]);

  const rawCharJobLevel = Number(character.activeJob?.level);
  const rawSetJobLevel = Number(activeGearSet.level);
  const activeJobLevel =
    Number.isFinite(rawCharJobLevel) && rawCharJobLevel > 0
      ? Math.floor(rawCharJobLevel)
      : Number.isFinite(rawSetJobLevel) && rawSetJobLevel > 0
      ? Math.floor(rawSetJobLevel)
      : 0;

  const activeJobProfile = useMemo(
    () =>
      resolveJobProfile({
        jobName: character.activeJob?.name || activeGearSet.job,
        soulCrystalName: activeGearSet.slots.soul_crystal?.name,
        mainHandName: activeGearSet.slots.main_hand?.name,
        fallbackRole: character.activeJob?.role || activeGearSet.role,
      }),
    [character.activeJob?.name, character.activeJob?.role, activeGearSet]
  );

  const getUpgradeTargetEquipLevel = useCallback((upgrade: GearUpgradeOption): number => {
    return resolveEffectiveEquipLevel(
      upgrade.targetEquipLevel,
      upgrade.targetItemLevel || 0,
      upgrade.targetItemName
    );
  }, []);

  const isUpgradeEquippableNow = useCallback(
    (upgrade: GearUpgradeOption): boolean => {
      if (activeJobLevel <= 0) return true;
      return getUpgradeTargetEquipLevel(upgrade) <= activeJobLevel;
    },
    [activeJobLevel, getUpgradeTargetEquipLevel]
  );

  // Index physical storage items (Bags, Armoury Chest, Chocobo Saddlebag, Retainers) excluding currently equipped gear
  const storageLocationsByItemName = useMemo(() => {
    const map = new Map<string, LocationQuantity[]>();
    const buckets = new Map<string, Map<string, LocationQuantity>>();

    for (const slot of inventory) {
      if (!TRACKED_PHYSICAL_STORAGE_LOCATIONS.has(slot.location)) continue;
      if ((slot.quantity ?? 1) <= 0) continue;
      const normName = normalizeLookupItemName(slot.item?.name || '').toLowerCase();
      if (!normName || normName.startsWith('item #')) continue;

      let locMap = buckets.get(normName);
      if (!locMap) {
        locMap = new Map<string, LocationQuantity>();
        buckets.set(normName, locMap);
      }

      const cleanRName = cleanRetainerDisplayName(slot.retainerName);
      const isRetainerEquipped = slot.location === 'retainer_equipped';
      const locKey = isRetainerEquipped
        ? `retainer_equipped_${cleanRName || slot.retainerId || 'unknown'}`
        : cleanRName
          ? `retainer_${cleanRName}`
          : slot.location;
      const baseLabel = formatSlotLocationLabel(slot);

      const existing = locMap.get(locKey);
      if (existing) {
        existing.quantity += slot.quantity;
      } else {
        locMap.set(locKey, {
          location: slot.location,
          label: baseLabel,
          quantity: slot.quantity,
          isRetainer: Boolean(cleanRName) || slot.location.startsWith('retainer_'),
          retainerId: slot.retainerId,
          retainerName: cleanRName,
          containerLabel: slot.containerLabel,
          slotIndex: slot.slotIndex,
        });
      }
    }

    buckets.forEach((locMap, normName) => {
      map.set(normName, Array.from(locMap.values()));
    });
    return map;
  }, [inventory]);

  const getUpgradeStorageLocations = useCallback(
    (targetItemName: string): LocationQuantity[] => {
      const normalized = normalizeLookupItemName(targetItemName).toLowerCase();
      if (!normalized) return [];
      return storageLocationsByItemName.get(normalized) || [];
    },
    [storageLocationsByItemName]
  );

  const getUpgradeStorageLabel = useCallback(
    (targetItemName: string, showAll = false): string | null => {
      const locs = getUpgradeStorageLocations(targetItemName);
      if (locs.length === 0) return null;
      if (showAll) {
        return locs.map((l) => l.label).join(', ');
      }
      return locs.length > 1 ? `${locs[0].label} +${locs.length - 1}` : locs[0].label;
    },
    [getUpgradeStorageLocations]
  );

  // Unified per-slot equippable upgrades: strictly gated by activeJobLevel & > equippedItem.itemLevel,
  // merging catalog tiers with higher-ilvl equippable gear sitting in Armoury Chest / Bags / Saddlebag / Retainers.
  const equippableUpgradesBySlot = useMemo(() => {
    const result: Partial<Record<GearSlotKey, GearUpgradeOption[]>> = {};
    const primaryStat = getPrimaryStatNameForCategory(activeJobProfile.statCategory);
    const slotKeys: GearSlotKey[] = [
      'main_hand',
      'off_hand',
      'head',
      'body',
      'hands',
      'legs',
      'feet',
      'ears',
      'neck',
      'wrists',
      'right_ring',
      'left_ring',
    ];

    const rightRingNorm = activeGearSet.slots.right_ring?.name
      ? normalizeLookupItemName(activeGearSet.slots.right_ring.name).toLowerCase()
      : '';
    const leftRingNorm = activeGearSet.slots.left_ring?.name
      ? normalizeLookupItemName(activeGearSet.slots.left_ring.name).toLowerCase()
      : '';

    for (const sk of slotKeys) {
      const slotItem = activeGearSet.slots[sk];
      if (!slotItem) {
        result[sk] = [];
        continue;
      }

      const currentIlvl = slotItem.itemLevel || 0;
      const slotNormName = normalizeLookupItemName(slotItem.name).toLowerCase();
      const otherRingNorm = sk === 'right_ring' ? leftRingNorm : sk === 'left_ring' ? rightRingNorm : '';
      const mergedByName = new Map<string, GearUpgradeOption>();

      // 1. Filtered catalog / leveling upgrade options
      for (const u of slotItem.upgrades || []) {
        if (!isUpgradeEquippableNow(u)) continue;
        if (u.targetItemLevel <= currentIlvl) continue;
        const normTarget = normalizeLookupItemName(u.targetItemName).toLowerCase();
        if (!normTarget || normTarget === slotNormName) continue;
        if (otherRingNorm && normTarget === otherRingNorm) continue;
        if (!mergedByName.has(normTarget)) {
          mergedByName.set(normTarget, u);
        }
      }

      // 2. Live inventory matches (Armoury Chest, Bags 1-4, Saddlebag, Retainers)
      const isWeapon = sk === 'main_hand' || sk === 'off_hand';
      const isAccessory = ['ears', 'neck', 'wrists', 'right_ring', 'left_ring'].includes(sk);
      const isMajorArmor = sk === 'body' || sk === 'legs';
      const statMult = isWeapon ? 1.5 : isMajorArmor ? 1.25 : isAccessory ? 0.7 : 0.9;
      const subMult = isWeapon ? 0.85 : isMajorArmor ? 0.75 : isAccessory ? 0.5 : 0.6;

      for (const invSlot of inventory) {
        if (!TRACKED_PHYSICAL_STORAGE_LOCATIONS.has(invSlot.location)) continue;
        if ((invSlot.quantity ?? 1) <= 0) continue;
        const invItem = invSlot.item;
        if (!invItem?.name || invItem.name.startsWith('Item #')) continue;

        if (!doesInventorySlotMatchGearSlot(invSlot, sk)) continue;
        if (!canActiveJobEquipInventoryItem(invItem, sk, activeJobProfile)) continue;

        const normInvName = normalizeLookupItemName(invItem.name).toLowerCase();
        if (!normInvName || normInvName === slotNormName) continue;
        if (otherRingNorm && normInvName === otherRingNorm && invItem.utility?.isUnique !== false) continue;

        const cachedMeta = invItem.id && invItem.id > 0 ? getCachedItemMetadata(invItem.id) : null;
        const catalogEntry = findLevelingGearEntryByName(invItem.name);
        const rawKnownIlvl =
          invItem.itemLevel && invItem.itemLevel > 1 && invItem.itemLevel !== 400 && invItem.itemLevel !== 710
            ? invItem.itemLevel
            : cachedMeta?.itemLevel && cachedMeta.itemLevel > 1
            ? cachedMeta.itemLevel
            : invItem.itemLevel;
        const effectiveIlvl =
          catalogEntry?.itemLevel ||
          (rawKnownIlvl && rawKnownIlvl > 1 && rawKnownIlvl !== 400 && rawKnownIlvl !== 710
            ? rawKnownIlvl
            : inferGearItemLevel(invItem.name, rawKnownIlvl, sk, 1));

        if (effectiveIlvl <= currentIlvl) continue;

        const itemEquipLevel = resolveEffectiveEquipLevel(
          invItem.equipLevel || cachedMeta?.equipLevel,
          effectiveIlvl,
          invItem.name
        );

        if (activeJobLevel > 0 && itemEquipLevel > activeJobLevel) continue;

        const existing = mergedByName.get(normInvName);
        if (existing) {
          if (effectiveIlvl > existing.targetItemLevel) {
            mergedByName.set(normInvName, {
              ...existing,
              targetItemLevel: effectiveIlvl,
              targetEquipLevel: itemEquipLevel,
            });
          }
          continue;
        }

        const ilvlDelta = Math.max(1, effectiveIlvl - currentIlvl);
        const displayName =
          invSlot.isHQ && !/\(hq\)\s*$/i.test(invItem.name)
            ? `${invItem.name} (HQ)`
            : invItem.name;

        mergedByName.set(normInvName, {
          targetItemName: displayName,
          targetItemLevel: effectiveIlvl,
          targetEquipLevel: itemEquipLevel,
          targetRarity: invItem.rarity || 'rare',
          tierCategory: 'Immediate Upgrade',
          statGains: [
            { statName: primaryStat, gain: Math.max(2, Math.round(ilvlDelta * statMult)) },
            { statName: 'Vitality', gain: Math.max(2, Math.round(ilvlDelta * (statMult * 1.15))) },
            { statName: 'Critical Hit', gain: Math.max(1, Math.round(ilvlDelta * subMult)) },
          ],
          whereToGet: {
            method: 'Owned in Storage',
            location: formatSlotLocationLabel(invSlot),
            notes: 'Equippable upgrade currently stored in your inventory.',
          },
        });
      }

      const rankUpgrades = (a: GearUpgradeOption, b: GearUpgradeOption): number => {
        const aOwned = getUpgradeStorageLocations(a.targetItemName).length > 0 ? 1 : 0;
        const bOwned = getUpgradeStorageLocations(b.targetItemName).length > 0 ? 1 : 0;
        if (aOwned !== bOwned) return bOwned - aOwned;
        if (b.targetItemLevel !== a.targetItemLevel) return b.targetItemLevel - a.targetItemLevel;
        return getUpgradeTargetEquipLevel(b) - getUpgradeTargetEquipLevel(a);
      };

      const tierFloor = getActiveUpgradeTierFloor(activeJobLevel);
      const allSorted = Array.from(mergedByName.values()).sort(rankUpgrades);
      const atOrAboveTier = allSorted.filter(
        (u) => getUpgradeTargetEquipLevel(u) >= tierFloor
      );
      const belowTier = allSorted.filter(
        (u) => getUpgradeTargetEquipLevel(u) < tierFloor
      );

      // Keep primary capstone/at-level upgrades ahead of lower-level stepping stones;
      // if no at-level upgrades exist for this slot, keep all valid upgrades visible in primary order.
      result[sk] =
        atOrAboveTier.length > 0 ? [...atOrAboveTier, ...belowTier] : allSorted;
    }

    result.soul_crystal = [];
    return result;
  }, [
    activeGearSet.slots,
    activeJobLevel,
    activeJobProfile,
    inventory,
    isUpgradeEquippableNow,
    getUpgradeStorageLocations,
    getUpgradeTargetEquipLevel,
    storageMetaVersion,
  ]);

  const isSlotUpgradeOwnedInStorage = useCallback(
    (slotKey?: GearSlotKey | null): boolean => {
      if (!slotKey || slotKey === 'soul_crystal') return false;
      const list = equippableUpgradesBySlot[slotKey] || [];
      return list.some((u) => getUpgradeStorageLocations(u.targetItemName).length > 0);
    },
    [equippableUpgradesBySlot, getUpgradeStorageLocations]
  );

  // Automatically resolve any equipped gear that still has placeholder labels, missing icons, unverified item levels, or missing materia/stats metadata
  useEffect(() => {
    const unresolvedIds: number[] = [];
    Object.values(activeGearSet.slots).forEach((item) => {
      if (item && item.slot !== 'soul_crystal') {
        const rawId = item.itemId || (typeof item.id === 'number' ? item.id : Number(String(item.id).replace(/^[^\d]*/, '')) || undefined);
        const rawSlotFromChar = character?.equippedGear?.[item.slot];
        const hasStale710 = rawSlotFromChar?.itemLevel === 710 && !item.name.toLowerCase().includes('archeo kingdom');
        const missingMateriaMeta = typeof rawSlotFromChar?.materiaSlots !== 'number' || !rawSlotFromChar?.actualStats;
        if (rawId && rawId > 0 && (item.name.startsWith('Item #') || !item.icon || item.icon.includes('020000/020001.png') || item.itemLevel <= 1 || hasStale710 || missingMateriaMeta)) {
          unresolvedIds.push(rawId);
        }
      }
    });

    if (unresolvedIds.length > 0) {
      batchResolveItemsFromServer(unresolvedIds).then((batch) => {
        if (batch && Object.keys(batch).length > 0 && onUpdateCharacter && character && character.equippedGear) {
          const updatedEquipped = { ...character.equippedGear };
          let hasChanges = false;
          Object.keys(updatedEquipped).forEach((slotKey) => {
            const currentSlot = updatedEquipped[slotKey as GearSlotKey];
            if (!currentSlot) return;
            const slotRawId = currentSlot.itemId || (typeof currentSlot.id === 'number' ? currentSlot.id : Number(String(currentSlot.id).replace(/^[^\d]*/, '')) || undefined);
            if (slotRawId && batch[slotRawId] && batch[slotRawId].name && !batch[slotRawId].name.startsWith('Item #')) {
              const remote = batch[slotRawId];
              const nextIlvl = inferGearItemLevel(
                remote.name,
                remote.itemLevel && remote.itemLevel > 1 ? remote.itemLevel : currentSlot.itemLevel,
                slotKey as GearSlotKey,
                character.activeJob?.level || 100
              );
              const nextMateriaSlots =
                typeof currentSlot.materiaSlots === 'number'
                  ? currentSlot.materiaSlots
                  : typeof remote.actualStats?.materiaSlots === 'number'
                  ? remote.actualStats.materiaSlots
                  : undefined;
              const nextCanPentameld =
                typeof currentSlot.canPentameld === 'boolean'
                  ? currentSlot.canPentameld
                  : remote.actualStats?.canPentameld;
              const nextActualStats = remote.actualStats || currentSlot.actualStats;
              if (
                currentSlot.name !== remote.name ||
                currentSlot.itemLevel !== nextIlvl ||
                !currentSlot.icon ||
                currentSlot.materiaSlots !== nextMateriaSlots ||
                (!currentSlot.actualStats && Boolean(nextActualStats))
              ) {
                hasChanges = true;
                updatedEquipped[slotKey as GearSlotKey] = {
                  ...currentSlot,
                  itemId: slotRawId,
                  name: remote.name,
                  icon: remote.icon || currentSlot.icon,
                  itemLevel: nextIlvl,
                  equipLevel: remote.equipLevel || currentSlot.equipLevel,
                  rarity: (remote.rarity as any) || currentSlot.rarity,
                  actualStats: nextActualStats,
                  materiaSlots: nextMateriaSlots,
                  canPentameld: nextCanPentameld,
                  shortSummary: slotKey === 'soul_crystal' ? `Soul Crystal • Lv ${character.activeJob?.level || 100}` : undefined,
                };
              }
            }
          });
          if (hasChanges) {
            const nextChar = { ...character, equippedGear: updatedEquipped };
            safeSetItem('ffxiv_character', JSON.stringify(nextChar));
            onUpdateCharacter(nextChar);
          }
        }
      });
    }
  }, [activeGearSet, character, onUpdateCharacter]);

  // Background-resolve ClassJobCategory and ItemUICategory for physical-storage gear items so upgrade scanning strictly enforces active job permissions
  useEffect(() => {
    if (!inventory || inventory.length === 0) return;
    const unresolvedIds: number[] = [];

    for (const invSlot of inventory) {
      if (!TRACKED_PHYSICAL_STORAGE_LOCATIONS.has(invSlot.location)) continue;
      if ((invSlot.quantity ?? 1) <= 0) continue;
      const invItem = invSlot.item;
      if (!invItem || !invItem.name || invItem.name.startsWith('Item #')) continue;
      if (invItem.category !== 'Gear & Glamour' && !invSlot.armorySlot) continue;
      if (invSlot.armorySlot?.toLowerCase().includes('soul')) continue;

      const rawId = invSlot.itemId > 1000000 ? invSlot.itemId % 1000000 : invSlot.itemId;
      if (!rawId || rawId <= 0 || rawId >= 500000) continue;
      if (requestedStorageMetaRef.current.has(rawId)) continue;
      if (findLevelingGearEntryByName(invItem.name)) continue;

      const cached = getCachedItemMetadata(rawId);
      const hasClassJob = Boolean(invItem.classJobCategory || invItem.actualStats?.classJobAbbrs || cached?.classJobCategory);
      const hasUiCat = Boolean(invItem.uiCategory || cached?.uiCategory);
      if (!hasClassJob || !hasUiCat) {
        unresolvedIds.push(rawId);
      }
    }

    const uniqueIds = Array.from(new Set(unresolvedIds)).slice(0, 150);
    if (uniqueIds.length === 0) return;
    uniqueIds.forEach((id) => requestedStorageMetaRef.current.add(id));

    let active = true;
    batchResolveItemsFromServer(uniqueIds)
      .then((batch) => {
        if (active && batch && Object.keys(batch).length > 0) {
          setStorageMetaVersion((v) => v + 1);
        }
      })
      .catch(() => {
        uniqueIds.forEach((id) => requestedStorageMetaRef.current.delete(id));
      });

    return () => {
      active = false;
    };
  }, [inventory]);

  // Selected gear slot (null by default until clicked) and transient hovered gear slot
  const [selectedSlot, setSelectedSlot] = useState<GearSlotKey | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<GearSlotKey | null>(null);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState<boolean>(false);
  const [showLevelingAlternatives, setShowLevelingAlternatives] = useState<boolean>(false);
  const [resolvedUpgradeMeta, setResolvedUpgradeMeta] = useState<Record<string, ResolvedItemIconAndId>>({});

  // Collapse leveling alternatives whenever switching slots or closing the modal
  useEffect(() => {
    setShowLevelingAlternatives(false);
  }, [selectedSlot, isUpgradeModalOpen]);

  // Reset UI selection, hover state, portrait fallback, and tooltips cleanly whenever active character changes
  useEffect(() => {
    setImageLoadFailed(false);
    setHoveredTooltip(null);
    setHoveredSlot(null);
    setSelectedSlot(null);
    setIsUpgradeModalOpen(false);
    setShowLevelingAlternatives(false);
  }, [character.id, character.name, character.server]);

  // Dismiss hover tooltip and hover slot highlight when view becomes inactive
  useEffect(() => {
    if (!isActive) {
      setHoveredTooltip(null);
      setHoveredSlot(null);
    }
  }, [isActive]);

  // Dismiss hover tooltip and hovered slot highlight on scroll, resize, or window blur
  useEffect(() => {
    if (!hoveredTooltip && !hoveredSlot) return;
    const clearHover = () => {
      setHoveredTooltip(null);
      setHoveredSlot(null);
    };
    window.addEventListener('scroll', clearHover, true);
    window.addEventListener('resize', clearHover);
    window.addEventListener('blur', clearHover);
    return () => {
      window.removeEventListener('scroll', clearHover, true);
      window.removeEventListener('resize', clearHover);
      window.removeEventListener('blur', clearHover);
    };
  }, [hoveredTooltip, hoveredSlot]);

  // Build inspectable FFXIVItem + InventorySlot payloads for tooltips & ItemUtilityModal
  const buildGearInspectPayload = (gear: GearItem): { item: FFXIVItem; slot: InventorySlot } => {
    const resolvedItemId =
      gear.itemId ||
      (typeof gear.id === 'number' ? gear.id : Number(String(gear.id).replace(/^[^\d]*/, '')) || 0);
    const invMatch = inventory.find(
      (s) =>
        (resolvedItemId > 0 && (s.itemId === resolvedItemId || s.item?.id === resolvedItemId)) ||
        (s.item?.name || '').trim().toLowerCase() === (gear.name || '').trim().toLowerCase()
    );
    const cachedMeta = resolvedItemId > 0 ? getCachedItemMetadata(resolvedItemId) : null;
    const baseActualStats =
      gear.actualStats || invMatch?.item?.actualStats || cachedMeta?.actualStats;
    const effectiveMateriaSlots =
      typeof gear.materiaSlots === 'number'
        ? gear.materiaSlots
        : typeof baseActualStats?.materiaSlots === 'number'
        ? baseActualStats.materiaSlots
        : typeof invMatch?.materiaSlots === 'number'
        ? invMatch.materiaSlots
        : undefined;
    const effectiveCanPentameld =
      typeof gear.canPentameld === 'boolean'
        ? gear.canPentameld
        : typeof baseActualStats?.canPentameld === 'boolean'
        ? baseActualStats.canPentameld
        : invMatch?.canPentameld;
    const effectiveActualStats = baseActualStats
      ? {
          ...baseActualStats,
          ...(typeof effectiveMateriaSlots === 'number' ? { materiaSlots: effectiveMateriaSlots } : {}),
          ...(typeof effectiveCanPentameld === 'boolean' ? { canPentameld: effectiveCanPentameld } : {}),
        }
      : typeof effectiveMateriaSlots === 'number'
      ? {
          materiaSlots: effectiveMateriaSlots,
          ...(typeof effectiveCanPentameld === 'boolean' ? { canPentameld: effectiveCanPentameld } : {}),
        }
      : undefined;
    const effectiveMeldedMateria =
      Array.isArray(gear.meldedMateria) && gear.meldedMateria.length > 0
        ? gear.meldedMateria
        : invMatch?.meldedMateria;

    const ffxivItem: FFXIVItem = invMatch?.item
      ? {
          ...invMatch.item,
          id: resolvedItemId || invMatch.item.id,
          icon: gear.icon || invMatch.item.icon,
          itemLevel: gear.itemLevel || invMatch.item.itemLevel,
          equipLevel: gear.equipLevel ?? invMatch.item.equipLevel,
          ...(effectiveActualStats ? { actualStats: effectiveActualStats } : {}),
        }
      : {
          id: resolvedItemId,
          name: gear.name,
          icon: gear.icon || '',
          itemLevel: gear.itemLevel || 1,
          equipLevel: gear.equipLevel || 0,
          rarity: gear.rarity || 'rare',
          category: gear.slot === 'soul_crystal' ? 'Miscellany & Salvage' : 'Gear & Glamour',
          description:
            gear.shortSummary ||
            gear.sourceSummary ||
            `Equipped ${gear.slotLabel || gear.slot.replace('_', ' ')} for ${activeGearSet.job || 'Adventurer'}.`,
          stackSize: 1,
          canBeHQ: Boolean(gear.isHQ),
          ...(effectiveActualStats ? { actualStats: effectiveActualStats } : {}),
          utility: {
            verdict: 'bis_gear',
            verdictLabel: 'Equipped Gear',
            verdictReason: gear.sourceSummary || `${gear.slotLabel || gear.slot.replace('_', ' ')} slot`,
            sourceOrigin: gear.sourceSummary,
            isUntradable: !gear.isHQ,
            expansion: 'Dawntrail',
            marketBoard: { isTradable: Boolean(gear.isHQ) },
          },
        };
    const invSlot: InventorySlot = {
      id: invMatch?.id || `equipped-${gear.slot}-${resolvedItemId || gear.name}`,
      location: invMatch?.location || 'equipped',
      itemId: resolvedItemId,
      item: ffxivItem,
      quantity: 1,
      armorySlot: gear.slot,
      isHQ: Boolean(gear.isHQ),
      ...(typeof effectiveMateriaSlots === 'number' ? { materiaSlots: effectiveMateriaSlots } : {}),
      ...(typeof effectiveCanPentameld === 'boolean' ? { canPentameld: effectiveCanPentameld } : {}),
      ...(effectiveMeldedMateria && effectiveMeldedMateria.length > 0 ? { meldedMateria: effectiveMeldedMateria } : {}),
      purposeNote: gear.sourceSummary || `Equipped ${gear.slotLabel || gear.slot.replace('_', ' ')}`,
      lastUpdated: character.lastSynced || new Date().toISOString(),
    };
    return { item: ffxivItem, slot: invSlot };
  };

  const buildUpgradeInspectPayload = (upgrade: GearUpgradeOption, slotKey: GearSlotKey): { item: FFXIVItem; slot: InventorySlot } => {
    const targetNorm = normalizeLookupItemName(upgrade.targetItemName).toLowerCase();
    const invMatch =
      inventory.find(
        (s) =>
          TRACKED_PHYSICAL_STORAGE_LOCATIONS.has(s.location) &&
          normalizeLookupItemName(s.item?.name || '').toLowerCase() === targetNorm
      ) ||
      inventory.find(
        (s) => normalizeLookupItemName(s.item?.name || '').toLowerCase() === targetNorm
      );
    const cachedOrBatchMeta =
      resolvedUpgradeMeta[targetNorm] || getCachedItemIconAndIdByName(upgrade.targetItemName);

    const tierLower = (upgrade.tierCategory || '').toLowerCase();
    const cleanSourceSegment = (val?: string): string =>
      (val || '')
        .replace(/(?:\s*\/\s*|\s+or\s+)Market Board\b/gi, '')
        .replace(/•?\s*~?\s*[\d,]+(?:\s*[–-]\s*[\d,]+)?\s*Gil\b/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim();

    const cleanedMethod = cleanSourceSegment(upgrade.whereToGet.method);
    const cleanedLocation = cleanSourceSegment(upgrade.whereToGet.location);
    const cleanedDutyName = cleanSourceSegment(upgrade.whereToGet.dutyName);
    const cleanedNpcName = cleanSourceSegment(upgrade.whereToGet.npcName);
    const cleanedCurrencyCost = cleanSourceSegment(upgrade.whereToGet.currencyCost);

    const isCraftedUpgrade =
      tierLower.includes('crafted') ||
      /\(hq\)\s*$/i.test(upgrade.targetItemName || '') ||
      cleanedMethod.toLowerCase().includes('craft');
    const isTomestoneOrRaidUpgrade = !isCraftedUpgrade;
    const isHQUpgrade = Boolean(/\s*\(hq\)\s*$/i.test(upgrade.targetItemName || '') || isCraftedUpgrade);

    const locationWithNpc = cleanedNpcName && cleanedLocation
      ? `${cleanedNpcName} (${cleanedLocation})`
      : cleanedNpcName || cleanedLocation;

    const dedupeSourceParts = (parts: Array<string | undefined>): string => {
      const result: string[] = [];
      const seen = new Set<string>();
      for (const part of parts) {
        const trimmed = (part || '').trim();
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(trimmed);
      }
      return result.join(' • ');
    };

    // Keep tooltip/note concise and non-redundant (e.g. "Master Crafted • Namai — Yanxia (X:29.5, Y:18.2)")
    const includeMethodInSummary =
      Boolean(cleanedMethod) &&
      !tierLower.includes('crafted') &&
      !cleanedDutyName &&
      !(tierLower.includes('tomestone') && cleanedMethod.toLowerCase().includes('tomestone'));

    const whereSummary = dedupeSourceParts([
      includeMethodInSummary ? cleanedMethod : undefined,
      cleanedDutyName,
      locationWithNpc,
      cleanedCurrencyCost,
    ]);

    const purposeNote = dedupeSourceParts([
      upgrade.tierCategory,
      includeMethodInSummary ? cleanedMethod : undefined,
      cleanedDutyName,
      locationWithNpc,
      cleanedCurrencyCost,
    ]);

    const statSummary = upgrade.statGains.map((sg) => `+${sg.gain} ${sg.statName}`).join(', ');
    const upgradeSourceOrigin = cleanedNpcName && cleanedLocation
      ? `${cleanedNpcName} — ${cleanedLocation}`
      : cleanedLocation || cleanedDutyName || cleanedMethod;
    const upgradeDescription = `${upgrade.tierCategory} upgrade (${statSummary || `ilvl ${upgrade.targetItemLevel}`})${whereSummary ? `. ${whereSummary}` : ''}`.trim();

    const baseItem = invMatch?.item;
    const resolvedId =
      (baseItem?.id && baseItem.id > 0
        ? baseItem.id
        : invMatch?.itemId && invMatch.itemId > 0
        ? invMatch.itemId
        : 0) ||
      cachedOrBatchMeta?.itemId ||
      0;
    const resolvedIcon =
      (baseItem?.icon && !isGenericPlaceholderIcon(baseItem.icon) ? baseItem.icon : '') ||
      cachedOrBatchMeta?.iconUrl ||
      '';

    const upgradeEquipLevel = getUpgradeTargetEquipLevel(upgrade);
    const upgradeExpansion = getExpansionFromEquipLevel(upgradeEquipLevel);

    const ffxivItem: FFXIVItem = baseItem
      ? {
          ...baseItem,
          id: resolvedId,
          icon: resolvedIcon,
          itemLevel: upgrade.targetItemLevel || baseItem.itemLevel,
          equipLevel: baseItem.equipLevel || upgradeEquipLevel,
          canBeHQ: isCraftedUpgrade || baseItem.canBeHQ,
          description: baseItem.description || upgradeDescription,
          utility: {
            ...baseItem.utility,
            verdict: 'bis_gear',
            verdictLabel: upgrade.tierCategory,
            verdictReason: whereSummary || baseItem.utility?.verdictReason || upgrade.tierCategory,
            sourceOrigin: upgradeSourceOrigin || baseItem.utility?.sourceOrigin,
            isUntradable: isTomestoneOrRaidUpgrade,
            expansion: baseItem.utility?.expansion || upgradeExpansion,
            marketBoard: {
              ...baseItem.utility?.marketBoard,
              isTradable: isCraftedUpgrade,
            },
          },
        }
      : {
          id: resolvedId,
          name: upgrade.targetItemName,
          icon: resolvedIcon,
          itemLevel: upgrade.targetItemLevel || 1,
          equipLevel: upgradeEquipLevel,
          rarity: tierLower.includes('relic') ? 'relic' : 'rare',
          category: 'Gear & Glamour',
          description: upgradeDescription,
          stackSize: 1,
          canBeHQ: isCraftedUpgrade,
          utility: {
            verdict: 'bis_gear',
            verdictLabel: upgrade.tierCategory,
            verdictReason: whereSummary || upgrade.tierCategory,
            sourceOrigin: upgradeSourceOrigin,
            isUntradable: isTomestoneOrRaidUpgrade,
            expansion: upgradeExpansion,
            marketBoard: { isTradable: isCraftedUpgrade },
          },
        };
    const invSlot: InventorySlot = {
      id: invMatch?.id || `upgrade-${slotKey}-${upgrade.targetItemName}`,
      location: invMatch?.location || 'inventory_1',
      itemId: ffxivItem.id,
      item: ffxivItem,
      quantity: invMatch?.quantity || 0,
      armorySlot: slotKey,
      isHQ: invMatch ? Boolean(invMatch.isHQ || isHQUpgrade) : isHQUpgrade,
      purposeNote: purposeNote || upgrade.tierCategory,
      lastUpdated: new Date().toISOString(),
    };
    return { item: ffxivItem, slot: invSlot };
  };

  // Currently selected item (drives the bottom upgrade-path panel only when explicitly selected)
  const currentItem: GearItem | null = selectedSlot ? activeGearSet.slots[selectedSlot] || null : null;

  // Strictly equippable higher-ilvl upgrades for the selected slot (owned & character-level/highest iLvl first)
  const displayedQuickUpgrades = useMemo(() => {
    if (!selectedSlot) return [];
    return equippableUpgradesBySlot[selectedSlot] || [];
  }, [selectedSlot, equippableUpgradesBySlot]);

  // Split upgrades into current-bracket primary recommendations vs lower-level stepping-stone alternatives
  const { primaryUpgrades, levelingAlternatives } = useMemo(() => {
    if (displayedQuickUpgrades.length === 0) {
      return { primaryUpgrades: [] as GearUpgradeOption[], levelingAlternatives: [] as GearUpgradeOption[] };
    }
    const tierFloor = getActiveUpgradeTierFloor(activeJobLevel);
    const primary: GearUpgradeOption[] = [];
    const lower: GearUpgradeOption[] = [];
    for (const u of displayedQuickUpgrades) {
      if (getUpgradeTargetEquipLevel(u) >= tierFloor) {
        primary.push(u);
      } else {
        lower.push(u);
      }
    }
    if (primary.length === 0) {
      return { primaryUpgrades: displayedQuickUpgrades, levelingAlternatives: [] as GearUpgradeOption[] };
    }
    return { primaryUpgrades: primary, levelingAlternatives: lower };
  }, [displayedQuickUpgrades, activeJobLevel, getUpgradeTargetEquipLevel]);

  const modalUpgrades = displayedQuickUpgrades;

  const getUpgradeIconProps = (upgrade: GearUpgradeOption) => {
    const targetNorm = normalizeLookupItemName(upgrade.targetItemName).toLowerCase();
    const invMatch =
      inventory.find(
        (s) =>
          TRACKED_PHYSICAL_STORAGE_LOCATIONS.has(s.location) &&
          normalizeLookupItemName(s.item?.name || '').toLowerCase() === targetNorm
      ) ||
      inventory.find(
        (s) => normalizeLookupItemName(s.item?.name || '').toLowerCase() === targetNorm
      );
    const meta =
      resolvedUpgradeMeta[targetNorm] || getCachedItemIconAndIdByName(upgrade.targetItemName);
    const invIcon =
      invMatch?.item?.icon && !isGenericPlaceholderIcon(invMatch.item.icon)
        ? invMatch.item.icon
        : '';
    const invId =
      (invMatch?.item?.id && invMatch.item.id > 0 ? invMatch.item.id : 0) ||
      (invMatch?.itemId && invMatch.itemId > 0 ? invMatch.itemId : 0);
    const isHQUpgrade = Boolean(
      /\s*\(hq\)\s*$/i.test(upgrade.targetItemName || '') ||
        (upgrade.tierCategory || '').toLowerCase().includes('crafted') ||
        invMatch?.isHQ
    );
    return {
      icon: invIcon || meta?.iconUrl || '',
      itemId: invId || meta?.itemId || undefined,
      isHQ: isHQUpgrade,
    };
  };

  // Batch pre-resolve icons and item IDs for the active gear slot's upgrade suggestions (and background-resolve all slots)
  useEffect(() => {
    const activeNames = displayedQuickUpgrades
      .map((u) => u.targetItemName)
      .filter((n): n is string => Boolean(n && n.trim()));

    const allSlotNames: string[] = [];
    for (const list of Object.values(equippableUpgradesBySlot)) {
      for (const u of list || []) {
        if (u?.targetItemName?.trim()) {
          allSlotNames.push(u.targetItemName);
        }
      }
    }

    const combinedUnique = Array.from(new Set([...activeNames, ...allSlotNames]));
    if (combinedUnique.length === 0) return;

    const immediate: Record<string, ResolvedItemIconAndId> = {};
    for (const rawName of combinedUnique) {
      const cached = getCachedItemIconAndIdByName(rawName);
      if (cached) {
        immediate[normalizeLookupItemName(rawName).toLowerCase()] = cached;
      }
    }
    if (Object.keys(immediate).length > 0) {
      setResolvedUpgradeMeta((prev) => ({ ...prev, ...immediate }));
    }

    let active = true;
    const priorityList = activeNames.filter(
      (n) => !immediate[normalizeLookupItemName(n).toLowerCase()]
    );
    const backgroundList = allSlotNames.filter(
      (n) =>
        !immediate[normalizeLookupItemName(n).toLowerCase()] &&
        !priorityList.includes(n)
    );

    const resolveSequence = async () => {
      if (priorityList.length > 0) {
        const firstBatch = await batchResolveItemIconsAndIdsByName(priorityList);
        if (active && firstBatch && Object.keys(firstBatch).length > 0) {
          setResolvedUpgradeMeta((prev) => ({ ...prev, ...firstBatch }));
        }
      }
      if (active && backgroundList.length > 0) {
        const restBatch = await batchResolveItemIconsAndIdsByName(backgroundList);
        if (active && restBatch && Object.keys(restBatch).length > 0) {
          setResolvedUpgradeMeta((prev) => ({ ...prev, ...restBatch }));
        }
      }
    };

    resolveSequence();

    return () => {
      active = false;
    };
  }, [currentItem?.id, currentItem?.slot, displayedQuickUpgrades, equippableUpgradesBySlot]);

  const handleSlotHover = (slotKey: GearSlotKey, gear: GearItem, rect?: DOMRect) => {
    setHoveredSlot(slotKey);
    if (rect) {
      const payload = buildGearInspectPayload(gear);
      setHoveredTooltip({ slot: payload.slot, rect });
    }
  };

  const handleSlotLeave = (slotKey?: GearSlotKey) => {
    setHoveredSlot((prev) => (!slotKey || prev === slotKey ? null : prev));
    setHoveredTooltip(null);
  };

  const handleSlotClick = (slotKey: GearSlotKey) => {
    setSelectedSlot((prev) => (prev === slotKey ? null : slotKey));
  };

  // Milestone / BiS progression calculation (790 for Gear, 795 for Weapons)
  const maxPatchIL = 790;
  const currentAvgIL = activeGearSet.averageItemLevel || 0;
  const currentSlotBiSCap = currentItem ? getSlotMaxBiSItemLevel(currentItem.slot) : 790;
  const isCurrentItemBiS = Boolean(currentItem && currentItem.itemLevel >= currentSlotBiSCap);
  const hasSyncedCharacter = Boolean(character.name && character.name.trim().length > 0);
  const hasEquippedSlots = Object.keys(activeGearSet.slots).length > 0;
  const upgradableSlotCount = useMemo(
    () =>
      (Object.keys(activeGearSet.slots) as GearSlotKey[]).filter(
        (sk) => sk !== 'soul_crystal' && Boolean(activeGearSet.slots[sk]) && (equippableUpgradesBySlot[sk]?.length || 0) > 0
      ).length,
    [activeGearSet.slots, equippableUpgradesBySlot]
  );

  const ownedStorageUpgradeSlots = useMemo(() => {
    const orderedKeys: GearSlotKey[] = [
      'main_hand',
      'off_hand',
      'head',
      'body',
      'hands',
      'legs',
      'feet',
      'ears',
      'neck',
      'wrists',
      'right_ring',
      'left_ring',
    ];
    return orderedKeys.filter((sk) => Boolean(activeGearSet.slots[sk] && isSlotUpgradeOwnedInStorage(sk)));
  }, [activeGearSet.slots, isSlotUpgradeOwnedInStorage]);

  // Measure real bounding boxes and route SVG connectors cleanly from slot cards to portrait left/right edges
  useEffect(() => {
    if (!hasSyncedCharacter || !hasEquippedSlots) {
      setConnectorOverlay(null);
      return;
    }

    const computeConnectors = () => {
      const stageEl = stageRef.current;
      const portraitEl = portraitFrameRef.current;
      if (!stageEl || !portraitEl) {
        setConnectorOverlay(null);
        return;
      }

      const stageRect = stageEl.getBoundingClientRect();
      const portraitRect = portraitEl.getBoundingClientRect();
      if (stageRect.width < 700 || portraitRect.width <= 0 || portraitRect.height <= 0) {
        setConnectorOverlay(null);
        return;
      }

      const portraitLeft = portraitRect.left - stageRect.left;
      const portraitRight = portraitRect.right - stageRect.left;
      const cx = portraitLeft + portraitRect.width / 2;
      const cy = portraitRect.top - stageRect.top + portraitRect.height / 2;
      const nextLines: GearConnectorLine[] = [];

      (Object.keys(GEAR_COLUMN_SIDE) as GearSlotKey[]).forEach((slotKey) => {
        if (!activeGearSet.slots[slotKey]) return;
        const cardEl = slotCardRefs.current[slotKey];
        if (!cardEl) return;
        const cardRect = cardEl.getBoundingClientRect();
        if (cardRect.width <= 0 || cardRect.height <= 0) return;

        const side = GEAR_COLUMN_SIDE[slotKey];
        const y1 = cardRect.top + cardRect.height / 2 - stageRect.top;
        const x1 = side === 'left' ? cardRect.right - stageRect.left : cardRect.left - stageRect.left;
        const dir = side === 'left' ? 1 : -1;

        if (side === 'left' && x1 >= cx - 20) return;
        if (side === 'right' && x1 <= cx + 20) return;

        const gap = side === 'left' ? Math.max(0, portraitLeft - x1) : Math.max(0, x1 - portraitRight);
        const leadDist = gap > 20 ? Math.min(48, Math.max(14, gap * 0.48)) : Math.max(10, (cx - x1) * dir * 0.25);
        const leadX = x1 + dir * leadDist;
        const dy = cy - y1;

        let path: string;
        if (Math.abs(dy) < 4) {
          path = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${cx.toFixed(1)} ${cy.toFixed(1)}`;
        } else {
          // Angle smoothly from horizontal lead into a central vertical spine (x = cx), then converge at (cx, cy)
          const spineY = cy - dy * 0.35;
          const vx = cx - leadX;
          const vy = spineY - y1;
          const diagLen = Math.hypot(vx, vy) || 1;
          const ux = vx / diagLen;
          const uy = vy / diagLen;
          const r1 = Math.min(12, Math.abs(leadX - x1) * 0.6, diagLen * 0.35);
          const r2 = Math.min(12, Math.abs(cy - spineY) * 0.6, diagLen * 0.35);

          const p1x = leadX - dir * r1;
          const p1y = y1;
          const p2x = leadX + ux * r1;
          const p2y = y1 + uy * r1;
          const p3x = cx - ux * r2;
          const p3y = spineY - uy * r2;
          const p4y = spineY + Math.sign(cy - spineY) * r2;

          path = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${leadX.toFixed(1)} ${y1.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)} Q ${cx.toFixed(1)} ${spineY.toFixed(1)} ${cx.toFixed(1)} ${p4y.toFixed(1)} L ${cx.toFixed(1)} ${cy.toFixed(1)}`;
        }

        nextLines.push({ slotKey, path, x1, y1 });
      });

      setConnectorOverlay(nextLines.length > 0 ? { cx, cy, lines: nextLines } : null);
    };

    const rafId = window.requestAnimationFrame(computeConnectors);
    const timeoutId = window.setTimeout(computeConnectors, 120);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && stageRef.current) {
      observer = new ResizeObserver(() => computeConnectors());
      observer.observe(stageRef.current);
      if (portraitFrameRef.current) observer.observe(portraitFrameRef.current);
      if (leftColRef.current) observer.observe(leftColRef.current);
      if (rightColRef.current) observer.observe(rightColRef.current);
    }
    window.addEventListener('resize', computeConnectors);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      observer?.disconnect();
      window.removeEventListener('resize', computeConnectors);
    };
  }, [hasSyncedCharacter, hasEquippedSlots, activeGearSet.slots, isActive, selectedSlot, imageLoadFailed, ownedStorageUpgradeSlots.length]);
  const resolvedJobProfile = useMemo(
    () =>
      resolveJobProfile({
        jobName: character.activeJob?.name ?? activeGearSet.job,
        soulCrystalName: activeGearSet.slots.soul_crystal?.name,
        mainHandName: activeGearSet.slots.main_hand?.name,
        fallbackRole: activeGearSet.role,
      }),
    [
      character.activeJob?.name,
      activeGearSet.job,
      activeGearSet.slots.soul_crystal?.name,
      activeGearSet.slots.main_hand?.name,
      activeGearSet.role,
    ]
  );

  const statCards = useMemo(() => {
    const hud = activeGearSet.statsHud;
    const cat = resolvedJobProfile.statCategory;

    if (cat === 'crafter') {
      return [
        {
          key: 'cp',
          label: 'CP',
          value: hud.cp ?? 615,
          labelClass: 'text-purple-400',
          valueClass: 'text-purple-300 drop-shadow-[0_0_6px_rgba(168,85,247,0.7)]',
          barClass: 'bg-purple-400 w-4/5 shadow-[0_0_6px_rgba(168,85,247,0.8)]',
          vizColor: '#a855f7',
        },
        {
          key: 'craftsmanship',
          label: 'Craftsmanship',
          value: hud.craftsmanship ?? 5280,
          labelClass: 'text-cyan-400',
          valueClass: 'text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]',
          barClass: 'bg-cyan-400 w-4/5 shadow-[0_0_6px_rgba(34,211,238,0.8)]',
          vizColor: '#22d3ee',
        },
        {
          key: 'control',
          label: 'Control',
          value: hud.control ?? 4960,
          labelClass: 'text-amber-400',
          valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]',
          barClass: 'bg-amber-400 w-4/5 shadow-[0_0_6px_rgba(245,158,11,0.8)]',
          vizColor: '#f59e0b',
        },
      ];
    }

    if (cat === 'gatherer') {
      return [
        {
          key: 'gp',
          label: 'GP',
          value: hud.gp ?? 940,
          labelClass: 'text-emerald-400',
          valueClass: 'text-emerald-300 drop-shadow-[0_0_6px_rgba(52,211,153,0.7)]',
          barClass: 'bg-emerald-400 w-4/5 shadow-[0_0_6px_rgba(52,211,153,0.8)]',
          vizColor: '#34d399',
        },
        {
          key: 'gathering',
          label: 'Gathering',
          value: hud.gathering ?? 4850,
          labelClass: 'text-cyan-400',
          valueClass: 'text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]',
          barClass: 'bg-cyan-400 w-4/5 shadow-[0_0_6px_rgba(34,211,238,0.8)]',
          vizColor: '#22d3ee',
        },
        {
          key: 'perception',
          label: 'Perception',
          value: hud.perception ?? 4720,
          labelClass: 'text-amber-400',
          valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]',
          barClass: 'bg-amber-400 w-4/5 shadow-[0_0_6px_rgba(245,158,11,0.8)]',
          vizColor: '#f59e0b',
        },
      ];
    }

    const primaryStat =
      cat === 'caster'
        ? { label: 'INT', value: hud.int ?? hud.str }
        : cat === 'healer'
        ? { label: 'MND', value: hud.mnd ?? hud.str }
        : cat === 'phys_ranged' || cat === 'melee_dex'
        ? { label: 'DEX', value: hud.dex ?? hud.str }
        : { label: 'STR', value: hud.str };

    const hpCard = {
      key: 'hp',
      label: 'HP',
      value: hud.hp,
      labelClass: 'text-slate-100 drop-shadow-[0_0_6px_rgba(248,250,252,0.55)] transition-colors',
      valueClass: 'text-slate-100 drop-shadow-[0_0_6px_rgba(248,250,252,0.65)]',
      barClass: 'bg-slate-100 w-full shadow-[0_0_6px_rgba(248,250,252,0.75)]',
      vizColor: '#f8fafc',
    };

    const primaryCard = {
      key: 'primary',
      label: primaryStat.label,
      value: primaryStat.value,
      labelClass: 'text-rose-400 drop-shadow-[0_0_6px_rgba(251,113,133,0.55)] transition-colors',
      valueClass: 'text-rose-300 drop-shadow-[0_0_6px_rgba(251,113,133,0.7)]',
      barClass: 'bg-rose-400 w-4/5 shadow-[0_0_6px_rgba(251,113,133,0.8)]',
      vizColor: '#fb7185',
    };

    const vitCard = {
      key: 'vit',
      label: 'VIT',
      value: hud.vit,
      labelClass: 'text-emerald-400 drop-shadow-[0_0_6px_rgba(52,211,153,0.55)] transition-colors',
      valueClass: 'text-emerald-300 drop-shadow-[0_0_6px_rgba(52,211,153,0.7)]',
      barClass: 'bg-emerald-400 w-4/5 shadow-[0_0_6px_rgba(52,211,153,0.8)]',
      vizColor: '#34d399',
    };

    const critCard = {
      key: 'crit',
      label: 'Crit',
      value: hud.crit,
      labelClass: 'text-cyan-400 drop-shadow-[0_0_6px_rgba(34,211,238,0.55)]',
      valueClass: 'text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]',
      barClass: 'bg-cyan-400 w-2/3 shadow-[0_0_6px_rgba(34,211,238,0.8)]',
      vizColor: '#22d3ee',
    };

    const directHitCard = {
      key: 'directHit',
      label: 'Direct Hit',
      value: hud.directHit,
      labelClass: 'text-violet-400 drop-shadow-[0_0_6px_rgba(167,139,250,0.55)]',
      valueClass: 'text-violet-300 drop-shadow-[0_0_6px_rgba(167,139,250,0.7)]',
      barClass: 'bg-violet-400 w-1/2 shadow-[0_0_6px_rgba(167,139,250,0.8)]',
      vizColor: '#a78bfa',
    };

    const detCard = {
      key: 'det',
      label: 'Det',
      value: hud.det,
      labelClass: 'text-pink-400 drop-shadow-[0_0_6px_rgba(244,114,182,0.55)]',
      valueClass: 'text-pink-300 drop-shadow-[0_0_6px_rgba(244,114,182,0.7)]',
      barClass: 'bg-pink-400 w-3/5 shadow-[0_0_6px_rgba(244,114,182,0.8)]',
      vizColor: '#f472b6',
    };

    if (cat === 'healer') {
      return [
        hpCard,
        primaryCard,
        vitCard,
        critCard,
        detCard,
        {
          key: 'piety',
          label: 'Piety',
          value: hud.piety || 1180,
          labelClass: 'text-violet-400 drop-shadow-[0_0_6px_rgba(167,139,250,0.55)]',
          valueClass: 'text-violet-300 drop-shadow-[0_0_6px_rgba(167,139,250,0.7)]',
          barClass: 'bg-violet-400 w-1/2 shadow-[0_0_6px_rgba(167,139,250,0.8)]',
          vizColor: '#a78bfa',
        },
        {
          key: 'spellSpeed',
          label: 'Spell Speed',
          value: hud.spellSpeed || 820,
          labelClass: 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]',
          valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]',
          barClass: 'bg-amber-400 w-1/2 shadow-[0_0_6px_rgba(251,191,36,0.8)]',
          vizColor: '#fbbf24',
        },
      ];
    }

    const seventhCard =
      cat === 'tank'
        ? {
            key: 'tenacity',
            label: 'Tenacity',
            value: hud.tenacity || 1420,
            labelClass: 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]',
            valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]',
            barClass: 'bg-amber-400 w-1/2 shadow-[0_0_6px_rgba(251,191,36,0.8)]',
            vizColor: '#fbbf24',
          }
        : cat === 'caster'
        ? {
            key: 'spellSpeed',
            label: 'Spell Speed',
            value: hud.spellSpeed || 820,
            labelClass: 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]',
            valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]',
            barClass: 'bg-amber-400 w-1/2 shadow-[0_0_6px_rgba(251,191,36,0.8)]',
            vizColor: '#fbbf24',
          }
        : {
            key: 'skillSpeed',
            label: 'Skill Speed',
            value: hud.skillSpeed || 648,
            labelClass: 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]',
            valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]',
            barClass: 'bg-amber-400 w-1/2 shadow-[0_0_6px_rgba(251,191,36,0.8)]',
            vizColor: '#fbbf24',
          };

    return [hpCard, primaryCard, vitCard, critCard, directHitCard, detCard, seventhCard];
  }, [activeGearSet.statsHud, resolvedJobProfile.statCategory]);

  const getStatTierCap = useCallback(
    (statKey: string): number => {
      const lvl = activeJobLevel > 0 ? Math.min(100, Math.max(1, activeJobLevel)) : 100;
      const cat = resolvedJobProfile.statCategory;

      const interpolateTier = (anchors: Array<[number, number]>): number => {
        if (lvl <= anchors[0][0]) return Math.max(1, anchors[0][1] * (lvl / anchors[0][0]));
        for (let i = 1; i < anchors.length; i++) {
          const [l1, v1] = anchors[i - 1];
          const [l2, v2] = anchors[i];
          if (lvl <= l2) {
            const t = (lvl - l1) / (l2 - l1);
            return v1 + (v2 - v1) * t;
          }
        }
        return anchors[anchors.length - 1][1];
      };

      switch (statKey) {
        case 'hp':
          return Math.round(
            interpolateTier(
              cat === 'tank'
                ? [
                    [50, 5200],
                    [60, 15000],
                    [70, 31000],
                    [80, 42000],
                    [90, 118000],
                    [100, 235000],
                  ]
                : [
                    [50, 3800],
                    [60, 10500],
                    [70, 21500],
                    [80, 28500],
                    [90, 82000],
                    [100, 152000],
                  ]
            )
          );
        case 'primary':
          return Math.round(
            interpolateTier([
              [50, 520],
              [60, 1050],
              [70, 1850],
              [80, 2750],
              [90, 3650],
              [100, 5200],
            ])
          );
        case 'vit':
          return Math.round(
            interpolateTier([
              [50, 500],
              [60, 1100],
              [70, 1950],
              [80, 2850],
              [90, 3900],
              [100, 5600],
            ])
          );
        case 'crit':
          return Math.round(
            interpolateTier([
              [50, 550],
              [60, 950],
              [70, 1400],
              [80, 1950],
              [90, 2650],
              [100, 3600],
            ])
          );
        case 'det':
          return Math.round(
            interpolateTier([
              [50, 500],
              [60, 850],
              [70, 1250],
              [80, 1750],
              [90, 2350],
              [100, 3100],
            ])
          );
        case 'directHit':
          return Math.round(
            interpolateTier([
              [50, 480],
              [60, 820],
              [70, 1200],
              [80, 1700],
              [90, 2250],
              [100, 2950],
            ])
          );
        case 'piety':
        case 'tenacity':
        case 'spellSpeed':
        case 'skillSpeed':
          return Math.round(
            interpolateTier([
              [50, 420],
              [60, 680],
              [70, 980],
              [80, 1350],
              [90, 1750],
              [100, 2200],
            ])
          );
        case 'cp':
          return Math.round(
            interpolateTier([
              [50, 380],
              [60, 440],
              [70, 500],
              [80, 560],
              [90, 610],
              [100, 650],
            ])
          );
        case 'craftsmanship':
          return Math.round(
            interpolateTier([
              [50, 450],
              [60, 950],
              [70, 1750],
              [80, 2750],
              [90, 4050],
              [100, 5400],
            ])
          );
        case 'control':
          return Math.round(
            interpolateTier([
              [50, 420],
              [60, 900],
              [70, 1650],
              [80, 2600],
              [90, 3850],
              [100, 5100],
            ])
          );
        case 'gp':
          return Math.round(
            interpolateTier([
              [50, 600],
              [60, 680],
              [70, 760],
              [80, 850],
              [90, 920],
              [100, 980],
            ])
          );
        case 'gathering':
        case 'perception':
          return Math.round(
            interpolateTier([
              [50, 420],
              [60, 880],
              [70, 1600],
              [80, 2500],
              [90, 3700],
              [100, 5000],
            ])
          );
        default:
          return 2500;
      }
    },
    [activeJobLevel, resolvedJobProfile.statCategory]
  );

  return (
    <div
      id="character-gear-screen"
      onClick={(e) => {
        if (!selectedSlot) return;
        const target = e.target as HTMLElement | null;
        if (!target || !e.currentTarget.contains(target)) return;
        if (target.closest('[data-gear-slot-card="true"], [data-gear-upgrade-panel="true"], button, a')) {
          return;
        }
        setSelectedSlot(null);
      }}
      onPointerLeave={() => {
        setHoveredSlot(null);
        setHoveredTooltip(null);
      }}
      onMouseLeave={() => {
        setHoveredSlot(null);
        setHoveredTooltip(null);
      }}
      className="relative min-h-[calc(100vh-98px)] w-full overflow-clip flex flex-col justify-between bg-[#080D17] text-slate-100 select-none font-sans"
    >
      {/* Pure Vector Cosmic Astrolabe, Orbital Grid, Constellation Lines, Fractal Noise & Nebula Layer (z-0) */}
      <CosmicAstrolabeBackdrop />

      {/* Full-Stage Ambient Ember & Dual-Tone Cyan-to-Amber Perimeter Canvas (z-[5]) */}
      <PortraitAuraCanvas portraitRef={portraitFrameRef} borderRadius={12} isActive={isActive} />

      {/* Main Interactive Stage */}
      <div className="relative z-10 w-full max-w-[1720px] mx-auto px-4 sm:px-8 pt-6 pb-16 flex flex-col items-center justify-between min-h-[calc(100vh-114px)] gap-4">
        {/* Centered Character-Sheet Title & Free Company Header Above Portrait */}
        {hasSyncedCharacter ? (
          <CharacterPlateTitle
            name={character.name || activeGearSet.characterName}
            equippedTitle={equippedTitle}
            equippedTitleIsPrefix={equippedTitleIsPrefix}
            freeCompany={character.freeCompany}
            companyTag={character.companyTag}
            jobLine={`${activeJobLevel > 0 ? `Level ${activeJobLevel} ` : ''}${formatJobName(character.activeJob?.name || activeGearSet.job)}`}
            avgItemLevel={currentAvgIL > 0 ? currentAvgIL : '—'}
            serverLine={
              character.server || activeGearSet.server
                ? (() => {
                    const srv = character.server || activeGearSet.server;
                    const dc = inferDataCenterForWorld(srv) || character.datacenter || activeGearSet.datacenter;
                    return `${srv}${dc ? ` [${dc}]` : ''}`;
                  })()
                : undefined
            }
          />
        ) : (
          <div className="w-full max-w-5xl flex flex-col items-center text-center pt-1 pb-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-400/95 mb-0.5">
              Equipment &amp; Upgrades
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-[0.06em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent leading-tight">
              Character Equipment
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Connect via Dalamud or search the Lodestone to view equipped gear and job-specific upgrade paths.
            </p>
          </div>
        )}

        {/* Empty / Unsynced State OR Center Stage Paperdoll */}
        {!hasSyncedCharacter || !hasEquippedSlots ? (
          <div className="w-full max-w-2xl my-8 p-6 sm:p-8 rounded-2xl bg-[#0C111D]/90 border border-cyan-500/30 text-center space-y-4 shadow-[0_8px_32px_rgba(0,0,0,0.75)]">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
              <Shield className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white">
                {!hasSyncedCharacter ? 'Link Your FFXIV Character' : 'No Equipped Gear Data Loaded Yet'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
                {!hasSyncedCharacter
                  ? 'Sync your character from the Lodestone or launch FFXIV with the Dalamud plugin enabled to load your active job, portrait, paperdoll gear, and role upgrade paths.'
                  : `Character "${character.name}" is linked, but equipped gear slots were not found yet. Re-sync via Lodestone Character Sync or log in with Dalamud to populate all 13 slots.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenLodestoneSyncModal}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-[0_0_16px_rgba(34,211,238,0.35)] transition-all cursor-pointer flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>{hasSyncedCharacter ? 'Re-Sync Character from Lodestone' : 'Sync Lodestone Character'}</span>
              </button>
            </div>
          </div>
        ) : (
        <div
          ref={stageRef}
          onPointerLeave={() => {
            setHoveredSlot(null);
            setHoveredTooltip(null);
          }}
          onMouseLeave={() => {
            setHoveredSlot(null);
            setHoveredTooltip(null);
          }}
          className="relative w-full flex-1 flex flex-col md:flex-row items-center justify-between gap-4 lg:gap-8 xl:gap-12 my-2"
        >
          {/* SVG Leading Connector Lines converging behind portrait spine, hidden on mobile */}
          {connectorOverlay && connectorOverlay.lines.length > 0 && (
            <svg
              aria-hidden="true"
              className="hidden md:block absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
            >
              <defs>
                <filter id={`${connectorFilterId}-subtle`} x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#22d3ee" floodOpacity="0.32" />
                </filter>
                <filter id={`${connectorFilterId}-active`} x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#22d3ee" floodOpacity="0.95" />
                </filter>
              </defs>
              {[...connectorOverlay.lines]
                .sort((a, b) => {
                  const aRank = a.slotKey === selectedSlot ? 2 : a.slotKey === hoveredSlot ? 1 : 0;
                  const bRank = b.slotKey === selectedSlot ? 2 : b.slotKey === hoveredSlot ? 1 : 0;
                  return aRank - bRank;
                })
                .map((line) => {
                  const isSlotSelected = selectedSlot === line.slotKey;
                  const isSlotHovered = hoveredSlot === line.slotKey;
                  const isHighlighted = isSlotSelected || isSlotHovered;
                  const strokeColor = isSlotSelected ? '#22d3ee' : isSlotHovered ? '#67e8f9' : '#22d3ee';
                  return (
                    <g
                      key={line.slotKey}
                      style={{
                        opacity: isSlotSelected ? 0.95 : isSlotHovered ? 0.78 : 0.2,
                        transition: 'opacity 180ms ease',
                      }}
                      filter={`url(#${connectorFilterId}-${isHighlighted ? 'active' : 'subtle'})`}
                    >
                      <path
                        d={line.path}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isSlotSelected ? 1.75 : isSlotHovered ? 1.5 : 1.1}
                        strokeDasharray={isHighlighted ? undefined : '4 3'}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Card-side terminal node */}
                      <circle
                        cx={line.x1}
                        cy={line.y1}
                        r={isHighlighted ? 2.8 : 2.1}
                        fill={strokeColor}
                      />
                    </g>
                  );
                })}
              {/* Shared central convergence node behind the portrait */}
              <g style={{ opacity: 0.4 }}>
                <circle
                  cx={connectorOverlay.cx}
                  cy={connectorOverlay.cy}
                  r={4.5}
                  fill="#0b1120"
                  stroke="#f59e0b"
                  strokeWidth={1.2}
                />
                <circle
                  cx={connectorOverlay.cx}
                  cy={connectorOverlay.cy}
                  r={1.8}
                  fill="#22d3ee"
                />
              </g>
            </svg>
          )}

          {/* Portrait + Isolated Upgrades Pill + Pedestal Wrapper (locked non-stretching geometry) */}
          <div className="relative order-1 md:order-2 flex flex-col items-center justify-center shrink-0 self-center my-1">
            {/* Isolated Center Upgrade Alert Pill Above Portrait */}
            {ownedStorageUpgradeSlots.length > 0 && (
              <div className="relative z-30 mb-3.5 flex justify-center">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const firstSlot = ownedStorageUpgradeSlots[0];
                    if (firstSlot) {
                      setSelectedSlot(firstSlot);
                    }
                  }}
                  title="Click to inspect your higher-ilvl upgrade sitting in storage"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-[#081A18]/85 px-3.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-300/75 transition-colors cursor-pointer whitespace-nowrap backdrop-blur-md shadow-[0_0_16px_rgba(16,185,129,0.22)]"
                >
                  <ArrowUp className="w-3.5 h-3.5 stroke-[2.5] shrink-0 text-emerald-400" />
                  <span>
                    {ownedStorageUpgradeSlots.length === 1
                      ? 'Upgrade owned in storage'
                      : `${ownedStorageUpgradeSlots.length} Upgrades owned in storage`}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
                </button>
              </div>
            )}

            {/* Ambient Glowing Pedestal & Atmospheric Floor Platform Aura */}
            <div className="relative flex items-center justify-center shrink-0">
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[340px] sm:w-[480px] h-32 sm:h-44 pointer-events-none flex items-center justify-center z-0">
                <div className="absolute inset-0 rounded-[100%] bg-gradient-to-t from-emerald-500/30 via-cyan-500/22 to-transparent blur-3xl animate-pulse-glow" />
                <div className="w-64 sm:w-[360px] h-20 sm:h-28 rounded-[100%] bg-gradient-to-r from-cyan-400/35 via-emerald-400/35 to-cyan-400/35 blur-2xl" />
                <div className="w-40 sm:w-56 h-8 sm:h-12 rounded-[100%] bg-emerald-300/20 blur-lg" />
              </div>

              {/* Hero Character Visual — Scaled Portrait Frame */}
              <div className="relative z-20 w-[280px] h-[396px] min-[1180px]:w-[340px] min-[1180px]:h-[480px] xl:w-[380px] xl:h-[540px] shrink-0 self-center flex items-center justify-center group">
                <div className="absolute -inset-8 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.35)_0%,rgba(34,211,238,0.28)_45%,transparent_76%)] rounded-full blur-3xl pointer-events-none" />

                {/* Masked Character Artwork Container */}
                <div
                  ref={portraitFrameRef}
                  className="relative w-full h-full rounded-[6px] overflow-hidden bg-[#080D17] shadow-[0_14px_38px_rgba(0,0,0,0.85)]"
                >
                  {(activeGearSet.characterArtworkUrl || activeGearSet.avatarUrl) ? (
                    <img
                      src={
                        imageLoadFailed
                          ? activeGearSet.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(activeGearSet.characterName || 'ffxiv')}`
                          : activeGearSet.characterArtworkUrl || activeGearSet.avatarUrl
                      }
                      alt={activeGearSet.characterName || 'Character'}
                      className="w-full h-full object-cover object-center filter contrast-105 brightness-105 transition-transform duration-300 group-hover:scale-[1.03]"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (!imageLoadFailed && activeGearSet.avatarUrl) {
                          setImageLoadFailed(true);
                        } else {
                          (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(activeGearSet.characterName || 'ffxiv')}`;
                        }
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-gradient-to-b from-[#0D1526] to-[#080D17]">
                      <div className="w-16 h-16 rounded-2xl bg-cyan-950/70 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
                        <Camera className="w-8 h-8" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-200">{activeGearSet.characterName}</p>
                        <p className="text-[11px] text-slate-400">
                          Sync Lodestone profile to load full-body character portrait
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenLodestoneSyncModal}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600/80 hover:bg-cyan-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Fetch Portrait
                      </button>
                    </div>
                  )}

                  <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-[#080D17]/80 to-transparent pointer-events-none z-10" />
                </div>

                {/* Sculpted Metallic Emerald & Silver Filigree Frame Overlay */}
                <PortraitFiligreeFrame />
              </div>
            </div>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1 md:mt-0 md:contents">
          {/* LEFT COLUMN: Main Hand Weapon & Left-Side Armor (Main Hand, Head, Body, Hands, Legs, Feet) */}
          <div
            ref={leftColRef}
            className="order-2 md:order-1 flex flex-col gap-2.5 z-20 w-full md:w-[380px] xl:w-[440px] shrink min-w-[210px] items-stretch"
          >
            {(['main_hand', 'off_hand', 'head', 'body', 'hands', 'legs', 'feet'] as GearSlotKey[]).map((sk) => {
              const slotItem = activeGearSet.slots[sk];
              if (!slotItem) return null;
              const inspectPayload = buildGearInspectPayload(slotItem);
              const cls = classifyFFXIVItem(
                inspectPayload.item.name,
                inspectPayload.item.category,
                inspectPayload.item.itemLevel,
                inspectPayload.item.equipLevel,
                inspectPayload.item.utility?.marketBoard?.isTradable,
                inspectPayload.slot.isHQ,
                isDarkMode,
                inspectPayload.item.utility?.patchVersion,
                inspectPayload.item.description
              );
              const rarityInfo = deriveAuthenticRarity(inspectPayload.slot, cls, isDarkMode);
              const beveledTone = resolveSlotBeveledTone(inspectPayload.slot, cls, rarityInfo.tier);
              return (
                <GearCalloutCard
                  key={sk}
                  cardRef={(el) => {
                    slotCardRefs.current[sk] = el;
                  }}
                  item={slotItem}
                  slotKey={sk}
                  isDarkMode={isDarkMode}
                  beveledTone={beveledTone}
                  isSelected={selectedSlot === sk}
                  isHovered={hoveredSlot === sk}
                  hasOwnedUpgradeInStorage={isSlotUpgradeOwnedInStorage(sk)}
                  hasEquippableUpgrade={(equippableUpgradesBySlot[sk]?.length || 0) > 0}
                  align="left"
                  onHover={(rect) => handleSlotHover(sk, slotItem, rect)}
                  onLeave={() => handleSlotLeave(sk)}
                  onClick={() => handleSlotClick(sk)}
                />
              );
            })}
          </div>

          {/* RIGHT COLUMN: Soul Crystal & Accessories (Soul Crystal, Ears, Neck, Wrists, Right Ring, Left Ring) */}
          <div
            ref={rightColRef}
            className="order-3 flex flex-col gap-2.5 z-20 w-full md:w-[380px] xl:w-[440px] shrink min-w-[210px] items-stretch"
          >
            {activeGearSet.slots.soul_crystal ? (
              <GearCalloutCard
                cardRef={(el) => {
                  slotCardRefs.current.soul_crystal = el;
                }}
                item={activeGearSet.slots.soul_crystal}
                slotKey="soul_crystal"
                jobLevel={activeJobLevel}
                isDarkMode={isDarkMode}
                beveledTone="prestige"
                isSelected={selectedSlot === 'soul_crystal'}
                isHovered={hoveredSlot === 'soul_crystal'}
                hasOwnedUpgradeInStorage={false}
                hasEquippableUpgrade={false}
                align="right"
                onHover={(rect) => handleSlotHover('soul_crystal', activeGearSet.slots.soul_crystal!, rect)}
                onLeave={() => handleSlotLeave('soul_crystal')}
                onClick={() => handleSlotClick('soul_crystal')}
              />
            ) : (
              <div className="h-[88px]" />
            )}

            {(['ears', 'neck', 'wrists', 'right_ring', 'left_ring'] as GearSlotKey[]).map((sk) => {
              const slotItem = activeGearSet.slots[sk];
              if (!slotItem) return null;
              const inspectPayload = buildGearInspectPayload(slotItem);
              const cls = classifyFFXIVItem(
                inspectPayload.item.name,
                inspectPayload.item.category,
                inspectPayload.item.itemLevel,
                inspectPayload.item.equipLevel,
                inspectPayload.item.utility?.marketBoard?.isTradable,
                inspectPayload.slot.isHQ,
                isDarkMode,
                inspectPayload.item.utility?.patchVersion,
                inspectPayload.item.description
              );
              const rarityInfo = deriveAuthenticRarity(inspectPayload.slot, cls, isDarkMode);
              const beveledTone = resolveSlotBeveledTone(inspectPayload.slot, cls, rarityInfo.tier);
              return (
                <GearCalloutCard
                  key={sk}
                  cardRef={(el) => {
                    slotCardRefs.current[sk] = el;
                  }}
                  item={slotItem}
                  slotKey={sk}
                  isDarkMode={isDarkMode}
                  beveledTone={beveledTone}
                  isSelected={selectedSlot === sk}
                  isHovered={hoveredSlot === sk}
                  hasOwnedUpgradeInStorage={isSlotUpgradeOwnedInStorage(sk)}
                  hasEquippableUpgrade={(equippableUpgradesBySlot[sk]?.length || 0) > 0}
                  align="right"
                  onHover={(rect) => handleSlotHover(sk, slotItem, rect)}
                  onLeave={() => handleSlotLeave(sk)}
                  onClick={() => handleSlotClick(sk)}
                />
              );
            })}
          </div>
          </div>
        </div>
        )}

        {/* Full-Height Interactive Equipment Inspector with Double-Line Metallic Gold (#D4AF37) Beveled Header & Corner Ticks */}
        {hasSyncedCharacter && hasEquippedSlots && (
          <div
            data-gear-upgrade-panel="true"
            className="ledger-gold-inspector relative z-30 w-full max-w-[960px] min-h-[250px] h-auto flex flex-col justify-between backdrop-blur-xl rounded-lg p-5 sm:p-6 my-2"
          >
            {/* Corner Metallic Gold (#D4AF37) Bracket & Diamond Ticks (pointer-events-none) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <svg className="absolute -top-[3px] -left-[3px] w-6 h-6" viewBox="0 0 24 24" fill="none">
                <path d="M2 18V6L6 2H18" stroke="#D4AF37" strokeWidth="1.6" />
                <polygon points="5,5 8,2 11,5 8,8" fill="#FDE68A" />
              </svg>
              <svg className="absolute -top-[3px] -right-[3px] w-6 h-6" viewBox="0 0 24 24" fill="none">
                <path d="M22 18V6L18 2H6" stroke="#D4AF37" strokeWidth="1.6" />
                <polygon points="19,5 16,2 13,5 16,8" fill="#FDE68A" />
              </svg>
              <svg className="absolute -bottom-[3px] -left-[3px] w-6 h-6" viewBox="0 0 24 24" fill="none">
                <path d="M2 6V18L6 22H18" stroke="#D4AF37" strokeWidth="1.6" />
                <polygon points="5,19 8,22 11,19 8,16" fill="#FDE68A" />
              </svg>
              <svg className="absolute -bottom-[3px] -right-[3px] w-6 h-6" viewBox="0 0 24 24" fill="none">
                <path d="M22 6V18L18 22H6" stroke="#D4AF37" strokeWidth="1.6" />
                <polygon points="19,19 16,22 13,19 16,16" fill="#FDE68A" />
              </svg>
            </div>

            {/* Double-Line Metallic Gold Beveled Header Bar */}
            <div className="relative z-10 flex items-center justify-center gap-3 pb-3 mb-2 border-b border-[#D4AF37]/25 shrink-0">
              <div className="hidden sm:block flex-1 h-[4px] border-t border-b border-[#D4AF37]/40 opacity-85" />
              <div className="flex items-center gap-2 px-3.5 py-1 border border-[#D4AF37]/45 bg-[#080D17]/80 rounded-xs shadow-[inset_0_1px_0_rgba(253,230,138,0.18)]">
                <span className="w-1.5 h-1.5 rotate-45 bg-[#E5C358]" />
                <h3 className="font-sans text-sm sm:text-base font-bold tracking-[0.14em] uppercase bg-gradient-to-b from-[#FDE68A] via-[#D4AF37] to-[#B48A1E] bg-clip-text text-transparent whitespace-nowrap">
                  Equipment Inspector
                </h3>
                <span className="w-1.5 h-1.5 rotate-45 bg-[#E5C358]" />
              </div>
              <div className="hidden sm:block flex-1 h-[4px] border-t border-b border-[#D4AF37]/40 opacity-85" />
            </div>

            {!currentItem ? (
              /* State A — No Slot Selected */
              <div className="flex-1 flex flex-col items-center justify-center text-center py-3 px-4 gap-3">
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-[#D4AF37]/30 bg-amber-950/15 animate-[spin_45s_linear_infinite_reverse] pointer-events-none">
                    <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#E5C358]/70" />
                    <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#E5C358]/70" />
                  </div>
                  <div className="absolute inset-1.5 rounded-full border border-dashed border-cyan-400/35 animate-[spin_28s_linear_infinite] pointer-events-none" />
                  <Compass className="relative w-5 h-5 text-[#E5C358] drop-shadow-[0_0_8px_rgba(212,175,55,0.45)]" />
                </div>
                <div className="space-y-1 max-w-xl">
                  <p className="text-sm font-medium text-slate-200 leading-relaxed">
                    Equipment Inspector Ready — Select an equipped gear slot above to inspect stats and available upgrade paths
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-sans tabular-nums">
                  <span className="px-3.5 py-1 rounded-full bg-[#080D17]/90 border border-slate-700/80 text-slate-300">
                    {Object.keys(activeGearSet.slots).length} Equipped Slots
                  </span>
                  {upgradableSlotCount > 0 && (
                    <span className="px-3.5 py-1 rounded-full bg-[#19150A]/90 border border-[#D4AF37]/50 text-[#FDE68A]">
                      {upgradableSlotCount} {upgradableSlotCount === 1 ? 'Slot' : 'Slots'} with Upgrades
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col flex-1 justify-between">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5 border-b border-[#D4AF37]/25 pb-2.5 shrink-0">
                  {/* Item Overview & Rich Materia Melded Tray (Hoverable + Clickable to inspect) */}
                  <div
                    onClick={() => {
                      if (!onSelectItem) return;
                      setHoveredTooltip(null);
                      const payload = buildGearInspectPayload(currentItem);
                      onSelectItem(payload.item, payload.slot);
                    }}
                    onMouseEnter={(e) => {
                      const payload = buildGearInspectPayload(currentItem);
                      setHoveredTooltip({ slot: payload.slot, rect: e.currentTarget.getBoundingClientRect() });
                    }}
                    onMouseLeave={() => setHoveredTooltip(null)}
                    className={`flex items-center gap-3.5 min-w-0 flex-1 ${onSelectItem ? 'cursor-pointer group rounded-lg p-1 -m-1 hover:bg-cyan-950/25 transition-colors' : ''}`}
                    title={onSelectItem ? `Click to inspect ${currentItem.name}` : undefined}
                  >
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <div className="relative w-[72px] h-[72px] shrink-0 rounded-xl border border-cyan-500/50 group-hover:border-cyan-300 p-0 bg-transparent overflow-hidden shadow-[0_0_12px_rgba(34,211,238,0.3)] transition-colors">
                        <FFXIVItemIcon
                          icon={currentItem.icon}
                          name={currentItem.name}
                          itemId={currentItem.itemId || (typeof currentItem.id === 'number' ? currentItem.id : Number(String(currentItem.id).replace(/^[^\d]*/, '')) || undefined)}
                          isHQ={currentItem.isHQ}
                          flush
                          className="w-full h-full"
                          sizeClassName="w-full h-full"
                          roundedClassName="rounded-none"
                          showHQBadge={currentItem.isHQ}
                        />
                      </div>
                      {currentItem.slot !== 'soul_crystal' && currentItem.itemLevel > 1 && (
                        <span className="px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-400/60 text-[10px] font-sans text-cyan-300 font-bold whitespace-nowrap">
                          ilvl {currentItem.itemLevel}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-base sm:text-lg text-white group-hover:text-cyan-200 transition-colors break-words">
                          {currentItem.name}
                        </h3>
                        <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 font-sans">
                          {currentItem.slotLabel}
                        </span>
                        {onSelectItem && (
                          <ExternalLink className="w-3.5 h-3.5 text-cyan-400/80 opacity-0 group-hover:opacity-100 transition-opacity" />
                        )}
                      </div>

                      {/* Subline / Materia / Specialization Status in Drawer */}
                      <div className="flex flex-wrap items-center gap-2 mt-1 min-h-[22px]">
                        <span className="text-[11px] text-slate-400 break-words">
                          Source: {currentItem.slot === 'soul_crystal' ? 'Job Quest / Hall of the Novice' : (currentItem.sourceSummary || 'Eorzea Gear Vendor / Dungeon')}
                        </span>

                        {/* Melded Gems visual pills OR Job Stone indicator (strictly gated on actual materiaSlotCount > 0) */}
                        {currentItem.slot === 'soul_crystal' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300">
                            <Gem className="w-2.5 h-2.5 text-cyan-400" />
                            Class Specialization
                          </span>
                        ) : (() => {
                          const cachedMetaStats = currentItem.itemId
                            ? getCachedItemMetadata(currentItem.itemId)?.actualStats
                            : undefined;
                          const resolvedSlotCount =
                            typeof currentItem.materiaSlots === 'number'
                              ? currentItem.materiaSlots
                              : typeof currentItem.actualStats?.materiaSlots === 'number'
                              ? currentItem.actualStats.materiaSlots
                              : typeof cachedMetaStats?.materiaSlots === 'number'
                              ? cachedMetaStats.materiaSlots
                              : 0;
                          const meldedList = currentItem.meldedMateria || [];
                          if (resolvedSlotCount <= 0 && meldedList.length === 0) {
                            return null;
                          }
                          const openSocketCount = Math.max(0, resolvedSlotCount - meldedList.length);
                          return (
                            <div className="flex flex-wrap items-center gap-1.5 bg-[#090D17] border border-cyan-900/60 px-2 py-0.5 rounded-md max-w-full">
                              <span className="text-[10px] text-cyan-300 font-semibold">Materia:</span>
                              {meldedList.length > 0 ? (
                                meldedList.map((m, mIdx) => {
                                  const resolved = resolveMateriaInfo(m);
                                  const val = resolved?.value ?? m.value ?? 0;
                                  const statName = resolved?.stat || m.stat || 'Substat';
                                  const statAbbr = resolved?.statAbbr || (m.stat || m.name || 'MELD').slice(0, 4);
                                  const materiaName = resolved?.name || m.name || 'Materia';
                                  const style = resolved?.colorClass || getMateriaColor(statName);
                                  return (
                                    <span
                                      key={mIdx}
                                      className={`inline-flex items-center gap-1 text-[10px] font-sans font-bold px-1.5 py-0.2 rounded-full ${style.bg}/20 border ${style.border} ${style.text} ${style.glow}`}
                                      title={`${materiaName}: +${val} ${statName}`}
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full ${style.bg} shrink-0`} />
                                      <span className="font-sans font-semibold">{materiaName}</span>
                                      {val > 0 && (
                                        <span className="opacity-90">(+{val} {statAbbr})</span>
                                      )}
                                    </span>
                                  );
                                })
                              ) : (
                                <span className="text-[10px] text-slate-400 font-sans italic">Ready to meld</span>
                              )}
                              {Array.from({ length: openSocketCount }).map((_, eIdx) => (
                                <span
                                  key={eIdx}
                                  className="w-3.5 h-3.5 rounded-full border border-dashed border-cyan-700/60 flex items-center justify-center text-[8px] text-cyan-400 font-bold"
                                  title="Open Materia Socket"
                                >
                                  +
                                </span>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end shrink-0">
                    {currentItem.slot === 'soul_crystal' ? (
                      <button
                        onClick={() => setIsUpgradeModalOpen(true)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-cyan-950/80 border border-cyan-500/50 hover:bg-cyan-900/80 text-cyan-300 transition-all cursor-pointer"
                      >
                        <Shield className="w-4 h-4 text-cyan-400" />
                        <span>Job Crystal Details</span>
                      </button>
                    ) : displayedQuickUpgrades.length > 0 && !isCurrentItemBiS ? (
                      <button
                        onClick={() => setIsUpgradeModalOpen(true)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all cursor-pointer"
                      >
                        <TrendingUp className="w-4 h-4" />
                        <span>View Upgrade Paths ({displayedQuickUpgrades.length})</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setIsUpgradeModalOpen(true)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-950/60 border border-emerald-500/45 text-emerald-200 hover:bg-emerald-900/60 transition-all cursor-pointer"
                      >
                        <Award className="w-4 h-4 text-amber-300" />
                        <span>
                          {activeJobLevel > 0 && activeJobLevel < 100 && !isCurrentItemBiS
                            ? `Best for Lv. ${activeJobLevel} (ilvl ${currentItem.itemLevel})`
                            : `Best in Slot (ilvl ${currentItem.itemLevel})`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Lower Area: State B (BiS / Soul Crystal / Level-Cap Best) OR State C (3-Column Quick Upgrades) */}
                {currentItem.slot === 'soul_crystal' || isCurrentItemBiS || displayedQuickUpgrades.length === 0 ? (
                  <div className="mt-2.5 flex-1 flex flex-col justify-center">
                    <div
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className="w-full min-h-[104px] rounded-xl bg-gradient-to-r from-emerald-950/35 via-[#0E1524]/95 to-amber-950/25 border border-emerald-500/35 hover:border-amber-400/55 px-4 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/20 to-amber-500/20 border border-amber-400/45 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.2)]">
                          {currentItem.slot === 'soul_crystal' ? (
                            <Gem className="w-5 h-5 text-amber-300" />
                          ) : activeJobLevel > 0 && activeJobLevel < 100 && !isCurrentItemBiS ? (
                            <Shield className="w-5 h-5 text-cyan-300" />
                          ) : (
                            <Award className="w-5 h-5 text-amber-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                              {currentItem.slot === 'soul_crystal'
                                ? 'Job Soul Crystal Equipped'
                                : activeJobLevel > 0 && activeJobLevel < 100 && !isCurrentItemBiS
                                ? `Equippable Bracket Reached (Lv. ${activeJobLevel})`
                                : 'Best in Slot Equipped'}
                            </span>
                            <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/40 text-amber-200">
                              {currentItem.slot === 'soul_crystal'
                                ? `Lv. ${activeJobLevel} ${formatJobName(activeGearSet.job)}`
                                : activeJobLevel > 0 && activeJobLevel < 100 && !isCurrentItemBiS
                                ? `ilvl ${currentItem.itemLevel} · Lv. ${activeJobLevel} Cap`
                                : `ilvl ${currentItem.itemLevel} / ${currentSlotBiSCap} Peak`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                            {currentItem.slot === 'soul_crystal'
                              ? 'Class specialization stone active — no higher item-level upgrades apply to this slot.'
                              : activeJobLevel > 0 && activeJobLevel < 100 && !isCurrentItemBiS
                              ? `No higher item-level upgrades are currently equippable for this slot at Lv. ${activeJobLevel}.`
                              : 'Best in Slot Equipped — No higher item-level upgrades are currently available for this slot'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-200 group-hover:text-amber-100 px-3 py-1.5 rounded-lg bg-[#0A0F1A]/90 border border-amber-500/30 group-hover:border-amber-400/60 transition-colors">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            {currentItem.slot === 'soul_crystal' ? 'View Job Details' : 'Inspect Tier Status'}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  (() => {
                    const visibleQuickUpgrades = primaryUpgrades
                      .slice(0, 3)
                      .sort((a, b) => {
                        if (a.targetItemLevel !== b.targetItemLevel) {
                          return a.targetItemLevel - b.targetItemLevel;
                        }
                        return getUpgradeTargetEquipLevel(a) - getUpgradeTargetEquipLevel(b);
                      });
                    const gridColsClass =
                      visibleQuickUpgrades.length >= 3
                        ? 'md:grid-cols-3'
                        : visibleQuickUpgrades.length === 2
                        ? 'md:grid-cols-2'
                        : 'md:grid-cols-1';
                    return (
                      <div className={`flex-1 grid grid-cols-1 ${gridColsClass} gap-2 sm:gap-3 mt-2.5 items-stretch`}>
                        {visibleQuickUpgrades.map((upgrade, uIdx) => {
                          const storageLabel = getUpgradeStorageLabel(upgrade.targetItemName);
                          const iconProps = getUpgradeIconProps(upgrade);
                          const upgradeEquipLevel = getUpgradeTargetEquipLevel(upgrade);
                          return (
                            <div
                              key={`${upgrade.targetItemName}-${uIdx}`}
                              onClick={() => {
                                setHoveredTooltip(null);
                                if (onSelectItem) {
                                  const payload = buildUpgradeInspectPayload(upgrade, currentItem.slot);
                                  onSelectItem(payload.item, payload.slot);
                                } else {
                                  setIsUpgradeModalOpen(true);
                                }
                              }}
                              onMouseEnter={(e) => {
                                const payload = buildUpgradeInspectPayload(upgrade, currentItem.slot);
                                setHoveredTooltip({ slot: payload.slot, rect: e.currentTarget.getBoundingClientRect() });
                              }}
                              onMouseLeave={() => setHoveredTooltip(null)}
                              className={`min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border transition-all cursor-pointer group shadow-sm flex flex-col justify-between min-w-0 ${
                                storageLabel
                                  ? 'border-emerald-500/60 hover:border-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.18)]'
                                  : 'border-slate-700/60 hover:border-cyan-400/80 hover:shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                              }`}
                            >
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                                    {upgrade.tierCategory}
                                  </span>
                                  <span className="text-[10px] font-sans font-bold px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300 whitespace-nowrap shrink-0 tabular-nums">
                                    Lv {upgradeEquipLevel} • iLvl {upgrade.targetItemLevel}
                                  </span>
                                </div>

                                <div className="flex items-start gap-2 my-1">
                                  <FFXIVItemIcon
                                    icon={iconProps.icon}
                                    name={upgrade.targetItemName}
                                    itemId={iconProps.itemId}
                                    category="Gear & Glamour"
                                    gearSlot={mapGearSlotToIconSlot(currentItem.slot)}
                                    isHQ={iconProps.isHQ}
                                    sizeClassName="w-9 h-9"
                                    showHQBadge={iconProps.isHQ}
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words leading-tight line-clamp-2">
                                        {upgrade.targetItemName}
                                      </h4>
                                      {storageLabel && (
                                        <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.2)]">
                                          <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                          In Storage: {storageLabel}
                                        </span>
                                      )}
                                    </div>

                                    {upgrade.statGains.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[10px] font-sans font-semibold text-emerald-400">
                                        {upgrade.statGains.slice(0, 3).map((sg, sIdx) => (
                                          <React.Fragment key={sIdx}>
                                            {sIdx > 0 && (
                                              <span className="text-slate-600 select-none" aria-hidden="true">|</span>
                                            )}
                                            <span className="whitespace-nowrap">
                                              +{sg.gain} {sg.statName}
                                            </span>
                                          </React.Fragment>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                                <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                                <span className="break-words">{upgrade.whereToGet.location}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()
                )}
              </div>
            )}
          </div>
        )}

        {/* Bottom HUD: Pinned Horizontal Dark-Glass Beveled Stat Bar with Segmented Color Meters */}
        {hasSyncedCharacter && hasEquippedSlots && (
        <div
          id="gear-stats-hud"
          className="ledger-stat-bar-bevel relative z-20 w-full max-w-[1280px] backdrop-blur-md border border-cyan-400/30 rounded-lg p-5 sm:p-6 mt-1.5"
        >
          {/* Beveled Wing Corner Accents (pointer-events-none) */}
          <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-300/75 rounded-tl-xs" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-300/75 rounded-tr-xs" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-cyan-300/75 rounded-bl-xs" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-300/75 rounded-br-xs" />

          <div
            className={
              statCards.length === 3
                ? 'grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 max-w-3xl mx-auto'
                : 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-5'
            }
          >
            {statCards.map((stat) => {
              const tierCap = Math.max(1, getStatTierCap(stat.key));
              const numericVal = Number(stat.value) || 0;
              const filledSegments = Math.min(
                5,
                Math.max(1, Math.round((numericVal / tierCap) * 5))
              );
              return (
                <div
                  key={stat.key}
                  title={`${stat.label}: ${numericVal.toLocaleString()} (${filledSegments}/5 vs Lv.${activeJobLevel || 100} benchmark ~${tierCap.toLocaleString()})`}
                  className="flex flex-col justify-between gap-2 px-2 py-1 rounded cursor-default min-w-0"
                >
                  <div className="flex items-baseline justify-between gap-2 min-w-0">
                    <span className={`text-xs font-bold uppercase tracking-wider truncate ${stat.labelClass}`}>
                      {stat.label}
                    </span>
                    <span className={`text-base sm:text-lg font-bold font-sans tabular-nums whitespace-nowrap shrink-0 ${stat.valueClass}`}>
                      {stat.value.toLocaleString()}
                    </span>
                  </div>

                  {/* Data-Driven 5-Segment Stat Meter */}
                  <div className="grid grid-cols-5 gap-1.5 w-full" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, segIdx) => {
                      const isLit = segIdx < filledSegments;
                      return (
                        <span
                          key={segIdx}
                          className="h-2 rounded-xs"
                          style={{
                            backgroundColor: isLit ? stat.vizColor : 'rgba(30, 41, 59, 0.78)',
                            opacity: isLit ? 0.9 : 0.42,
                            boxShadow: isLit ? `0 0 6px ${stat.vizColor}88` : undefined,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        )}
      </div>

      {/* Full Upgrade Paths & Location Modal */}
      {isUpgradeModalOpen && currentItem && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in app-no-drag"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <div className="relative w-full max-w-2xl pointer-events-none">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${MODAL_GLOW_PRESETS.cyan.radialBgClass}`}
            />
            <div
              className={`pointer-events-auto relative z-10 w-full bg-[#0E1422] border rounded-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col app-no-drag ${MODAL_GLOW_PRESETS.cyan.cardBorderClass} ${MODAL_GLOW_PRESETS.cyan.cardShadowClass}`}
              style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            >
            
            {/* Modal Header */}
            <div className={`flex items-start sm:items-center justify-between gap-3 pb-4 border-b ${MODAL_GLOW_PRESETS.cyan.headerBorderClass}`}>
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <FFXIVItemIcon
                  icon={currentItem.icon}
                  name={currentItem.name}
                  itemId={currentItem.itemId || (typeof currentItem.id === 'number' ? currentItem.id : Number(String(currentItem.id).replace(/^[^\d]*/, '')) || undefined)}
                  category="Gear & Glamour"
                  gearSlot={mapGearSlotToIconSlot(currentItem.slot)}
                  isHQ={currentItem.isHQ}
                  sizeClassName="w-12 h-12"
                  borderClassName="border-cyan-400/60"
                  showHQBadge={currentItem.isHQ}
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-base sm:text-lg font-bold text-white break-words">
                    Upgrade Suggestions for {currentItem.name}
                  </h3>
                  <p className="text-xs text-cyan-300/80 break-words">
                    Current Gear:{' '}
                    <strong>
                      Lv {resolveEffectiveEquipLevel(undefined, currentItem.itemLevel || 0, currentItem.name)} • iLvl {currentItem.itemLevel}
                    </strong>{' '}
                    • {currentItem.slotLabel} Slot
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setIsUpgradeModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Upgrade Options List */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
              {modalUpgrades.length === 0 ? (
                <div className="p-8 text-center bg-[#121A2C]/60 rounded-xl border border-slate-800 space-y-3">
                  <CheckCircle2 className="w-8 h-8 text-cyan-400 mx-auto opacity-80" />
                  <div>
                    <h4 className="text-sm font-bold text-white mb-1">
                      {activeJobLevel > 0 && activeJobLevel < 100 && currentItem.slot !== 'soul_crystal'
                        ? `No Upgrades Available at Lv. ${activeJobLevel}`
                        : 'No Upgrade Paths Required'}
                    </h4>
                    <p className="text-xs text-slate-400">
                      {activeJobLevel > 0 && activeJobLevel < 100 && currentItem.slot !== 'soul_crystal'
                        ? `You already have the highest equippable item level for this slot at Lv. ${activeJobLevel}.`
                        : 'This item is either a unique Job Soul Stone or already at peak tier for this leveling bracket.'}
                    </p>
                  </div>
                </div>
              ) : (
                (() => {
                  const renderUpgradeCard = (upgrade: GearUpgradeOption, keyPrefix: string, index: number) => {
                    const storageLabel = getUpgradeStorageLabel(upgrade.targetItemName, true);
                    const iconProps = getUpgradeIconProps(upgrade);
                    const upgradeEquipLevel = getUpgradeTargetEquipLevel(upgrade);
                    return (
                      <div
                        key={`${keyPrefix}-${upgrade.targetItemName}-${index}`}
                        onClick={() => {
                          if (!onSelectItem) return;
                          setHoveredTooltip(null);
                          const payload = buildUpgradeInspectPayload(upgrade, currentItem.slot);
                          onSelectItem(payload.item, payload.slot);
                        }}
                        onMouseEnter={(e) => {
                          const payload = buildUpgradeInspectPayload(upgrade, currentItem.slot);
                          setHoveredTooltip({ slot: payload.slot, rect: e.currentTarget.getBoundingClientRect() });
                        }}
                        onMouseLeave={() => setHoveredTooltip(null)}
                        className={`p-4 rounded-xl border transition-all shadow-md ${
                          storageLabel
                            ? 'bg-emerald-950/15 border-emerald-500/60 hover:border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.16)]'
                            : 'bg-[#121A2C] border-cyan-500/30 hover:border-cyan-400'
                        } ${onSelectItem ? 'cursor-pointer' : ''}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <FFXIVItemIcon
                              icon={iconProps.icon}
                              name={upgrade.targetItemName}
                              itemId={iconProps.itemId}
                              category="Gear & Glamour"
                              gearSlot={mapGearSlotToIconSlot(currentItem.slot)}
                              isHQ={iconProps.isHQ}
                              sizeClassName="w-11 h-11"
                              showHQBadge={iconProps.isHQ}
                            />
                            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                              <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-cyan-950 border border-cyan-400 text-cyan-300 shrink-0 whitespace-nowrap">
                                {upgrade.tierCategory}
                              </span>
                              <h4 className="font-bold text-white text-sm sm:text-base break-words">
                                {upgrade.targetItemName}
                              </h4>
                              {storageLabel && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.25)]">
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  In Storage: {storageLabel}
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="text-xs font-sans font-bold px-2 py-0.5 rounded bg-blue-950/80 border border-blue-400 text-blue-300 shrink-0 whitespace-nowrap tabular-nums">
                            Lv {upgradeEquipLevel} • iLvl {upgrade.targetItemLevel}
                          </span>
                        </div>

                        {/* Stat Gains */}
                        {upgrade.statGains.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 my-2 text-xs font-sans font-semibold text-emerald-400">
                            {upgrade.statGains.map((sg, sIdx) => (
                              <React.Fragment key={sIdx}>
                                {sIdx > 0 && (
                                  <span className="text-slate-600 select-none" aria-hidden="true">|</span>
                                )}
                                <span className="whitespace-nowrap">
                                  +{sg.gain} {sg.statName}
                                </span>
                              </React.Fragment>
                            ))}
                          </div>
                        )}

                        {/* Detailed Where to get guide */}
                        <div className="mt-3 p-3 rounded-lg bg-[#0B101D] border border-slate-800 text-xs space-y-1.5">
                          <div className="flex items-center gap-1.5 text-cyan-300 font-semibold">
                            <Compass className="w-4 h-4" />
                            <span>Acquisition Method: {upgrade.whereToGet.method}</span>
                          </div>

                          <div className="flex items-center gap-1.5 text-slate-300">
                            <MapPin className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                            <span>
                              <strong>Location / NPC:</strong> {upgrade.whereToGet.npcName ? `${upgrade.whereToGet.npcName} in ` : ''}
                              {upgrade.whereToGet.location}
                            </span>
                          </div>

                          {upgrade.whereToGet.currencyCost && (
                            <div className="flex items-center gap-1.5 text-amber-300">
                              <Coins className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                              <span>
                                Cost / Exchange: <strong>{upgrade.whereToGet.currencyCost}</strong>
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Action row */}
                        {onSelectItem && (
                          <div className="flex items-center justify-end gap-2 mt-3 pt-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHoveredTooltip(null);
                                const payload = buildUpgradeInspectPayload(upgrade, currentItem.slot);
                                onSelectItem(payload.item, payload.slot);
                              }}
                              className="flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-200 transition-colors cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Inspect Item</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-4">
                      {primaryUpgrades.map((upgrade, index) => renderUpgradeCard(upgrade, 'primary', index))}

                      {levelingAlternatives.length > 0 && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-3">
                          <button
                            id="toggle-leveling-alternatives-btn"
                            type="button"
                            onClick={() => setShowLevelingAlternatives((prev) => !prev)}
                            aria-expanded={showLevelingAlternatives}
                            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#0B111E] hover:bg-[#121C30] border border-slate-700/70 hover:border-cyan-500/40 text-left transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                                Leveling Alternatives ({levelingAlternatives.length})
                              </span>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Lower-level stepping-stone gear below your current Lv. {getActiveUpgradeTierFloor(activeJobLevel)} tier
                              </p>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 text-cyan-400 shrink-0 transition-transform duration-200 ${
                                showLevelingAlternatives ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {showLevelingAlternatives && (
                            <div className="space-y-3">
                              {levelingAlternatives.map((upgrade, index) =>
                                renderUpgradeCard(upgrade, 'leveling', index)
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </div>

            {/* Modal Footer */}
            <div className={`pt-3 border-t flex justify-end ${MODAL_GLOW_PRESETS.cyan.headerBorderClass}`}>
              <button
                onClick={() => setIsUpgradeModalOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors"
              >
                Done
              </button>
            </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Rich Hover Tooltip for Paperdoll Gear & Upgrade Cards */}
      {hoveredTooltip && (
        <ItemHoverTooltip
          slot={hoveredTooltip.slot}
          anchorRect={hoveredTooltip.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};

// Reusable Gear Callout Card Component using BeveledItemCard & 64x64px Rarity Icon Socket
interface GearCalloutCardProps {
  cardRef?: (el: HTMLDivElement | null) => void;
  item: GearItem;
  slotKey: GearSlotKey;
  jobLevel?: number;
  isDarkMode: boolean;
  beveledTone: BeveledCardTone;
  isSelected: boolean;
  isHovered: boolean;
  hasOwnedUpgradeInStorage?: boolean;
  hasEquippableUpgrade?: boolean;
  align: 'left' | 'right';
  compact?: boolean;
  hasGameTag?: boolean;
  onHover: (rect?: DOMRect) => void;
  onLeave: () => void;
  onClick: () => void;
}

const SLOT_LABEL_MAP: Record<GearSlotKey, string> = {
  main_hand: 'Main Hand',
  off_hand: 'Off Hand',
  head: 'Head',
  body: 'Body',
  hands: 'Hands',
  legs: 'Legs',
  feet: 'Feet',
  soul_crystal: 'Soul Crystal',
  ears: 'Earrings',
  neck: 'Necklace',
  wrists: 'Bracelets',
  right_ring: 'Right Ring',
  left_ring: 'Left Ring',
};

const GearCalloutCard: React.FC<GearCalloutCardProps> = ({
  cardRef,
  item,
  slotKey,
  jobLevel = 100,
  isDarkMode,
  beveledTone,
  isSelected,
  isHovered,
  hasOwnedUpgradeInStorage = false,
  hasEquippableUpgrade = false,
  onHover,
  onLeave,
  onClick,
}) => {
  const slotDisplayName = SLOT_LABEL_MAP[slotKey] || item.slotLabel || slotKey;
  const resolvedItemId =
    item.itemId ||
    (typeof item.id === 'number' ? item.id : Number(String(item.id).replace(/^[^\d]*/, '')) || undefined);

  const activePalette = getFallbackToneBorderColor(beveledTone, isDarkMode);
  const cardBorderColor = activePalette.borderColor;
  const cardBoxShadow = isSelected
    ? activePalette.activeBoxShadow
    : isHovered
    ? activePalette.hoverBoxShadow
    : activePalette.boxShadow;

  const ilvlToneClass =
    beveledTone === 'prestige'
      ? 'text-purple-300'
      : beveledTone === 'gold'
      ? 'text-amber-300'
      : beveledTone === 'emerald'
      ? 'text-emerald-300'
      : 'text-sky-300';

  return (
    <div
      ref={cardRef}
      data-gear-slot-card="true"
      className="w-full min-w-0"
    >
      <BeveledItemCard
        tone={beveledTone}
        isDarkMode={isDarkMode}
        isHighlighted={isSelected}
        sizeClassName="h-[88px] w-full px-3.5 py-2"
        cutoutColor={isDarkMode ? '#080D17' : '#F8FAFC'}
        style={{
          borderColor: cardBorderColor,
          boxShadow: cardBoxShadow,
        }}
        onPointerEnter={(e) => onHover(e.currentTarget.getBoundingClientRect())}
        onMouseEnter={(e) => onHover(e.currentTarget.getBoundingClientRect())}
        onPointerLeave={onLeave}
        onMouseLeave={onLeave}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <div className="flex items-center gap-3 min-w-0 w-full">
          {/* 64x64px Edge-to-Edge Single 2.5px Rounded Rarity Frame Socket */}
          <BeveledIconSocket
            tone={beveledTone}
            isDarkMode={isDarkMode}
            isHQ={Boolean(item.isHQ)}
            sizeClassName="w-16 h-16"
          >
            <FFXIVItemIcon
              icon={item.icon}
              name={item.name}
              itemId={resolvedItemId}
              category="Gear & Glamour"
              gearSlot={mapGearSlotToIconSlot(slotKey)}
              isHQ={item.isHQ}
              showHQBadge={false}
              flush
              sizeClassName="w-full h-full"
              roundedClassName="rounded-none"
            />
          </BeveledIconSocket>

          {/* Slot Label, Item Name, iLvl & Upgrade Indicator Arrow */}
          <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5 text-left">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span
                className={`text-[10.5px] font-bold uppercase tracking-[0.12em] truncate ${
                  isSelected ? 'text-cyan-300' : 'text-[#E2C275]'
                }`}
              >
                {slotDisplayName}
              </span>

              {hasOwnedUpgradeInStorage ? (
                <span
                  title="Upgrade owned in storage! (click slot to view location)"
                  aria-label="Upgrade owned in storage! (click slot to view location)"
                  className="inline-flex items-center justify-center w-5 h-5 rounded-sm bg-emerald-500/20 border border-emerald-400/65 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.45)] shrink-0"
                >
                  <ArrowUp className="w-3 h-3 stroke-[3]" />
                </span>
              ) : hasEquippableUpgrade && isHovered ? (
                <span
                  title="Equippable upgrade paths available (click slot to view)"
                  aria-label="Equippable upgrade paths available (click slot to view)"
                  className="inline-block w-1.5 h-1.5 rounded-full bg-slate-400/70 shrink-0"
                />
              ) : null}
            </div>

            <h4
              className={`text-sm font-bold leading-snug truncate transition-colors ${
                isSelected || isHovered ? 'text-cyan-100' : 'text-slate-100'
              }`}
              title={item.name}
            >
              {item.name}
            </h4>

            <div className="flex items-center gap-2 min-w-0">
              {slotKey === 'soul_crystal' ? (
                <span className="text-xs font-semibold font-sans tabular-nums text-purple-300 leading-none truncate">
                  {`Soul Crystal • Lv ${jobLevel}`}
                </span>
              ) : item.itemLevel > 1 ? (
                <span className={`text-xs font-semibold font-sans tabular-nums leading-none ${ilvlToneClass}`}>
                  iLvl {item.itemLevel}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </BeveledItemCard>
    </div>
  );
};
