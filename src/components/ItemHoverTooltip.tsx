import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Hammer,
  Award,
  Shield,
  Coins,
  Compass,
  Layers,
  TrendingUp,
  Store,
  BookOpen,
  CheckCircle2,
  Wrench,
  MapPin,
  Tag,
} from 'lucide-react';
import { InventorySlot, CraftingUtility, ItemRarity } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { STORAGE_LOCATION_NAMES } from '../utils/locationHelper';
import { classifyFFXIVItem, FFXIVClassification, getNpcSellPrice, getQuestUnlockInfo, isActualEquippableGear, isExplicitlyNonUniqueItem, isVendorUnsellableItem, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { ItemUsageIndicator, isValidMeldableMateria } from './ItemUsageIndicator';
import {
  getMateriaStatProfile,
  getGearStatProfile,
  getConsumableBuffProfile,
} from '../utils/ffxivStatCalculator';
import {
  getCachedItemIconAndIdByName,
  getCachedItemMetadata,
  isGenericPlaceholderIcon,
  resolveItemIconAndIdByName,
  ResolvedItemIconAndId,
} from '../services/ffxivApiService';
import { isSoulCrystalItem } from '../utils/actualGearStats';
import { prewarmItemInspector } from '../utils/itemInspectorPrewarm';

interface ItemHoverTooltipProps {
  slot: InventorySlot;
  anchorRect: DOMRect | null;
  isDarkMode: boolean;
}

interface DerivedRarityInfo {
  tier: ItemRarity;
  label: string;
  subLabel: string;
  textClass: string;
  iconBorderClass: string;
  titleTintClass: string;
  badgeClass: string;
  headerBorderClass: string;
  accentGlowClass: string;
}

export function deriveAuthenticRarity(
  slot: InventorySlot,
  classification: FFXIVClassification,
  isDarkMode: boolean
): DerivedRarityInfo {
  const rawRarity = slot.item.rarity;
  const equipLv = slot.item.equipLevel ?? 0;

  // 1. Relic Tier (Purple)
  if (
    rawRarity === 'relic' ||
    classification.relicInfo ||
    classification.relicToolInfo ||
    classification.sourceCategory === 'relic'
  ) {
    return {
      tier: 'relic',
      label: 'Relic Rarity',
      subLabel: classification.relicInfo
        ? 'Relic Weapon'
        : classification.relicToolInfo
        ? 'Relic Tool'
        : 'Relic Catalyst',
      textClass: isDarkMode ? 'text-purple-300' : 'text-purple-800',
      iconBorderClass: isDarkMode ? 'border-purple-400/85' : 'border-purple-500/85',
      titleTintClass: isDarkMode ? 'text-purple-200 group-hover:text-purple-100' : 'text-purple-800 group-hover:text-purple-950',
      badgeClass: isDarkMode
        ? 'bg-purple-950/90 text-purple-200 border-purple-500/60 shadow-[0_0_10px_rgba(168,85,247,0.3)]'
        : 'bg-purple-100 text-purple-900 border-purple-300',
      headerBorderClass: isDarkMode ? 'border-purple-500/40' : 'border-purple-200',
      accentGlowClass: isDarkMode
        ? 'border-purple-500/50 shadow-[0_16px_48px_rgba(0,0,0,0.85),0_0_24px_rgba(168,85,247,0.22)]'
        : 'border-purple-300 shadow-2xl',
    };
  }

  // 2. Aetherial Tier (Pink / Rose)
  if (rawRarity === 'aetherial') {
    return {
      tier: 'aetherial',
      label: 'Aetherial Rarity',
      subLabel: 'Arcane Bonus Stats',
      textClass: isDarkMode ? 'text-pink-300' : 'text-pink-700',
      iconBorderClass: isDarkMode ? 'border-pink-400/80' : 'border-pink-500/80',
      titleTintClass: isDarkMode ? 'text-pink-200 group-hover:text-pink-100' : 'text-pink-800 group-hover:text-pink-950',
      badgeClass: isDarkMode
        ? 'bg-pink-950/80 text-pink-200 border-pink-500/50'
        : 'bg-pink-100 text-pink-900 border-pink-300',
      headerBorderClass: isDarkMode ? 'border-pink-500/40' : 'border-pink-200',
      accentGlowClass: isDarkMode
        ? 'border-pink-500/40 shadow-[0_16px_48px_rgba(0,0,0,0.85),0_0_20px_rgba(236,72,153,0.18)]'
        : 'border-pink-300 shadow-2xl',
    };
  }

  // 3. Rare Tier (Blue / Cyan — Raid, Tomestone, Dungeon Unique/EX, or explicit rare on gear/unique collectibles)
  const blockStaleRareBadge =
    classification.authenticCategory === 'Food & Tincture' ||
    classification.authenticCategory === 'Crafting Material' ||
    classification.sourceCategory === 'dye' ||
    ((classification.authenticCategory === 'Housing & Furnishing' ||
      classification.authenticCategory === 'Music & Orchestrion') &&
      !classification.isUntradable);

  if (
    (rawRarity === 'rare' && !blockStaleRareBadge) ||
    classification.sourceCategory === 'raid' ||
    classification.sourceCategory === 'tomestone' ||
    (classification.isUnique && classification.isUntradable)
  ) {
    const isEquippableGearForRarity = isActualEquippableGear(
      slot.item.name,
      classification.authenticCategory,
      slot.item.equipLevel,
      slot.item.description
    );
    return {
      tier: 'rare',
      label: 'Rare (EX / Unique)',
      subLabel: classification.isUnique
        ? isEquippableGearForRarity
          ? 'Unique • Soulbound'
          : 'Unique • Non-Market'
        : 'Rare Grade',
      textClass: isDarkMode ? 'text-cyan-300' : 'text-sky-700',
      iconBorderClass: isDarkMode ? 'border-sky-400/80' : 'border-sky-500/80',
      titleTintClass: isDarkMode ? 'text-sky-200 group-hover:text-sky-100' : 'text-sky-800 group-hover:text-sky-950',
      badgeClass: isDarkMode
        ? 'bg-cyan-950/90 text-cyan-200 border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.25)]'
        : 'bg-sky-100 text-sky-900 border-sky-300',
      headerBorderClass: isDarkMode ? 'border-cyan-500/40' : 'border-sky-200',
      accentGlowClass: isDarkMode
        ? 'border-cyan-500/50 shadow-[0_16px_48px_rgba(0,0,0,0.85),0_0_24px_rgba(6,182,212,0.2)]'
        : 'border-sky-300 shadow-2xl',
    };
  }

  // 4. Uncommon Tier (Green / Emerald — Dungeon Gear, Crafted Gear, Materia, or explicit uncommon)
  if (
    rawRarity === 'uncommon' ||
    classification.sourceCategory === 'dungeon' ||
    classification.sourceCategory === 'materia' ||
    (classification.sourceCategory === 'crafting' && equipLv > 0) ||
    slot.isHQ
  ) {
    return {
      tier: 'uncommon',
      label: slot.isHQ ? 'Uncommon (HQ Masterwork)' : 'Uncommon Grade',
      subLabel: equipLv > 0 ? 'Masterwork Equipment' : 'Refined Grade',
      textClass: isDarkMode ? 'text-emerald-300' : 'text-emerald-700',
      iconBorderClass: isDarkMode ? 'border-emerald-400/75' : 'border-emerald-500/80',
      titleTintClass: isDarkMode ? 'text-emerald-200 group-hover:text-emerald-100' : 'text-emerald-800 group-hover:text-emerald-950',
      badgeClass: isDarkMode
        ? 'bg-emerald-950/85 text-emerald-200 border-emerald-500/50'
        : 'bg-emerald-100 text-emerald-900 border-emerald-300',
      headerBorderClass: isDarkMode ? 'border-emerald-500/35' : 'border-emerald-200',
      accentGlowClass: isDarkMode
        ? 'border-emerald-500/45 shadow-[0_16px_48px_rgba(0,0,0,0.85),0_0_22px_rgba(16,185,129,0.16)]'
        : 'border-emerald-300 shadow-2xl',
    };
  }

  // 5. Common Tier (Standard)
  return {
    tier: 'common',
    label: 'Common Grade',
    subLabel: 'Standard Issue',
    textClass: isDarkMode ? 'text-slate-200' : 'text-slate-700',
    iconBorderClass: isDarkMode ? 'border-slate-300/60' : 'border-slate-400/70',
    titleTintClass: isDarkMode ? 'text-slate-100 group-hover:text-orange-300' : 'text-slate-900 group-hover:text-orange-600',
    badgeClass: isDarkMode
      ? 'bg-slate-800/90 text-slate-300 border-slate-600/60'
      : 'bg-slate-100 text-slate-700 border-slate-300',
    headerBorderClass: isDarkMode ? 'border-cyan-950/90' : 'border-slate-200',
    accentGlowClass: isDarkMode
      ? 'border-cyan-800/60 shadow-[0_16px_48px_rgba(0,0,0,0.85),0_0_20px_rgba(8,145,178,0.15)]'
      : 'border-slate-300 shadow-2xl',
  };
}

interface SynthesizedCraftingInfo {
  recipes: CraftingUtility[];
  craftingDiscipline: string;
  acquisitionMethod: string;
  desynthInfo: string | null;
}

/**
 * Provides both explicit crafting recipes from `item.utility.crafting` AND
 * intelligent FFXIV crafting/source synthesis when an item was dynamically synced
 * or lacks hardcoded recipe arrays.
 */
export function getSynthesizedCraftingSources(
  slot: InventorySlot,
  classification: FFXIVClassification
): SynthesizedCraftingInfo {
  const item = slot.item;
  const nameLower = (item.name || '').toLowerCase();
  const ilvl = item.itemLevel || 1;

  const explicitRecipes = item.utility?.crafting && item.utility.crafting.length > 0
    ? [...item.utility.crafting]
    : [];

  let craftingDiscipline = 'General Utility / Non-Crafted';
  let acquisitionMethod = classification.sourceOrigin || 'Eorzea Duty / Vendor';
  let desynthInfo: string | null = null;

  if (item.utility?.desynthesis?.job) {
    desynthInfo = `${item.utility.desynthesis.job} (Skill ~${item.utility.desynthesis.levelReq || ilvl})`;
  }

  // Resolve crafting/gathering discipline & acquisition labels without fabricating placeholder recipes
  if (nameLower.includes('bomb ash')) {
    craftingDiscipline = 'Blacksmith (BSM) / Armorer (ARM) / Alchemist (ALC)';
    acquisitionMethod = 'Miner Quarrying (Southern Thanalan) • Kobold Vendor / Monster Drop';
  } else if (nameLower.includes('faded copy of')) {
    craftingDiscipline = 'Alchemist (ALC Lv 50–90)';
    acquisitionMethod = 'Trial / Raid / Dungeon Boss Drop • Treasure Maps';
  } else if (nameLower.includes('leather') || nameLower.includes('hide') || nameLower.includes('skin') || nameLower.includes('fleece')) {
    craftingDiscipline = 'Leatherworker (LTW)';
    acquisitionMethod = 'Leatherworker Synthesis • Hunting Retainer Venture / Monster Drop';
  } else if (nameLower.includes('lumber') || nameLower.includes('log') || nameLower.includes('plank') || nameLower.includes('branch')) {
    craftingDiscipline = 'Carpenter (CRP)';
    acquisitionMethod = 'Carpenter Synthesis • Botanist Logging / Mature Tree Node';
  } else if (nameLower.includes('ingot') || nameLower.includes('ore') || nameLower.includes('slate') || nameLower.includes('nugget') || nameLower.includes('steel')) {
    craftingDiscipline = 'Blacksmith (BSM) / Armorer (ARM)';
    acquisitionMethod = 'Smithing Forge • Miner Quarrying / Unspoiled Folklore Node';
  } else if (nameLower.includes('cloth') || nameLower.includes('silk') || nameLower.includes('thread') || nameLower.includes('yarn') || nameLower.includes('velvet')) {
    craftingDiscipline = 'Weaver (WVR)';
    acquisitionMethod = 'Weaver Loom • Botanist Harvesting / Treasure Maps';
  } else if (nameLower.includes('phoenix down')) {
    craftingDiscipline = 'Non-Craftable Item';
    acquisitionMethod = 'Palace of the Dead / Heaven-on-High / Deep Dungeon Sacks • Treasure Chests & Ventures';
    desynthInfo = null;
  } else if (nameLower.includes('durability draught') || nameLower.includes('company-issue tonic')) {
    craftingDiscipline = 'Non-Craftable Utility';
    acquisitionMethod = nameLower.includes('company-issue')
      ? 'Grand Company Quartermaster • Squadron Chemistry'
      : 'Merchant / Junkmonger Vendor • Field Drops';
    desynthInfo = null;
  } else if (
    nameLower.includes('gemdraught') ||
    nameLower.includes('tincture') ||
    nameLower.includes('potion') ||
    nameLower.includes('cordial') ||
    nameLower.includes('ether') ||
    nameLower.includes('elixir') ||
    nameLower.includes('water') ||
    nameLower.includes('reagent') ||
    nameLower.includes('alumen') ||
    nameLower.includes('oil')
  ) {
    craftingDiscipline = 'Alchemist (ALC)';
    acquisitionMethod = 'Alchemical Alembic • Timed Gathering & Aethersand Reduction';
  } else if (
    classification.authenticCategory === 'Food & Tincture' ||
    /\b(gratin|risotto|taco|tacos|moqueca|ceviche|pasta|noodle|noodles|salad|curry|cookie|cookies|bavarois|biryani|ponzecake|fruitcake|pie|pies|soup|stew|tea)\b/i.test(
      item.name || ''
    )
  ) {
    craftingDiscipline = 'Culinarian (CUL)';
    acquisitionMethod = 'Culinarian Skillet • Botanist & Fisher Ingredients';
  } else if (classification.sourceCategory === 'gathering' || nameLower.includes('goby') || nameLower.includes('kelp') || nameLower.includes('fish') || nameLower.includes('crab')) {
    craftingDiscipline = 'Fisher (FSH) → Culinarian / Alchemist';
    acquisitionMethod = 'Ocean / Coastal Fishing & Spearfishing';
    desynthInfo = desynthInfo || `CUL Desynthesis (Skill ~${Math.max(1, ilvl)}) → Water Shards & Catalysts`;
  } else if (classification.authenticCategory === 'Music & Orchestrion') {
    craftingDiscipline = 'ALC (Alchemist Orchestrion Binding) / Duty Drop';
    acquisitionMethod = 'Orchestrion Roll • Use to Register Track in Orchestrion List';
  } else if (classification.authenticCategory === 'Housing & Furnishing') {
    craftingDiscipline = 'CRP / GSM / WVR / ALC (Estate Craft)';
    acquisitionMethod = `${classification.sourceOrigin} • Housing Vendor / Crafter Synthesis`;
  } else if (classification.authenticCategory === 'Gear & Glamour') {
    const isSoulCrystal =
      isSoulCrystalItem(item, slot.armorySlot) || classification.sourceBadge === 'Soul Crystal';
    const isCoffer = /\bcoffer\b/i.test(item.name || '');

    if (isSoulCrystal) {
      craftingDiscipline = 'Soul Crystal (Job / Specialist)';
      acquisitionMethod = classification.sourceOrigin;
      desynthInfo = null;
    } else {
      let gearCraftJob = 'ARM / BSM / GSM';
      if (nameLower.includes('bow') || nameLower.includes('cane') || nameLower.includes('spear') || nameLower.includes('lance')) {
        gearCraftJob = 'CRP (Carpenter)';
      } else if (nameLower.includes('sword') || nameLower.includes('tulwar') || nameLower.includes('katana') || nameLower.includes('axe') || nameLower.includes('daggers')) {
        gearCraftJob = 'BSM (Blacksmith)';
      } else if (nameLower.includes('helm') || nameLower.includes('cuirass') || nameLower.includes('shield') || nameLower.includes('mail') || nameLower.includes('tabard') || nameLower.includes('pelta')) {
        gearCraftJob = 'ARM (Armorer)';
      } else if (nameLower.includes('gilet') || nameLower.includes('coat') || nameLower.includes('robe') || nameLower.includes('breeches')) {
        gearCraftJob = 'WVR / LTW';
      } else if (nameLower.includes('ring') || nameLower.includes('earring') || nameLower.includes('necklace') || nameLower.includes('bracelet') || nameLower.includes('staff')) {
        gearCraftJob = 'GSM (Goldsmith)';
      } else if (nameLower.includes('grimoire') || nameLower.includes('codex')) {
        gearCraftJob = 'ALC (Alchemist)';
      }

      if (item.actualStats?.isDesynthable === false || isCoffer) {
        desynthInfo = null;
      } else if (
        !classification.relicInfo &&
        !classification.relicToolInfo &&
        ((item.itemLevel || 0) > 1 || item.actualStats?.isDesynthable === true)
      ) {
        desynthInfo = desynthInfo || `${gearCraftJob} Desynthesis (Skill ~${ilvl})`;
      }

      if (classification.sourceCategory === 'crafting') {
        craftingDiscipline = `${gearCraftJob} Mastercraft`;
        acquisitionMethod = 'Master Recipe Tome Synthesis';
      } else {
        craftingDiscipline = classification.relicInfo
          ? `${classification.relicInfo.series} Forging`
          : classification.relicToolInfo
          ? `${classification.relicToolInfo.seriesTitle} Forging`
          : classification.sourceBadge;
        acquisitionMethod = classification.sourceOrigin;
      }
    }
  } else if (classification.sourceCategory === 'dye') {
    craftingDiscipline = 'CRP / BSM / ARM / GSM / LTW / WVR / ALC / CUL (Lv 30)';
    acquisitionMethod = 'Pigment Synthesis • Firmament / Tribal Vendor / Retainer Venture';
  } else if (classification.sourceCategory === 'materia' && isValidMeldableMateria(item.name)) {
    craftingDiscipline = 'Any Disciple of the Hand (Materia Melding)';
    acquisitionMethod = '100% Spiritbond Extraction • Mutamix Transmutation / Raid Clusters';
  }

  return {
    recipes: explicitRecipes,
    craftingDiscipline,
    acquisitionMethod,
    desynthInfo,
  };
}

export const ItemHoverTooltip: React.FC<ItemHoverTooltipProps> = ({
  slot,
  anchorRect,
  isDarkMode,
}) => {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: -9999,
    left: -9999,
    ready: false,
  });

  const item = slot.item;
  const rawItemId = slot.itemId || item.id || 0;
  const needsIconOrId =
    !rawItemId || rawItemId <= 0 || !item.icon || isGenericPlaceholderIcon(item.icon);

  const [resolvedMeta, setResolvedMeta] = useState<ResolvedItemIconAndId | null>(() =>
    needsIconOrId && item.name ? getCachedItemIconAndIdByName(item.name) : null
  );

  useEffect(() => {
    const curId = slot.itemId || item.id || 0;
    const missing =
      !curId || curId <= 0 || !item.icon || isGenericPlaceholderIcon(item.icon);
    if (!missing || !item.name || item.name.startsWith('Item #')) {
      setResolvedMeta(null);
      return;
    }

    const cached = getCachedItemIconAndIdByName(item.name);
    if (cached) {
      setResolvedMeta(cached);
      return;
    }

    setResolvedMeta(null);
    let active = true;
    resolveItemIconAndIdByName(item.name)
      .then((resolved) => {
        if (active && resolved) {
          setResolvedMeta(resolved);
        }
      })
      .catch(() => {
        // Ignore lookup error and allow FFXIVItemIcon slot fallback
      });

    return () => {
      active = false;
    };
  }, [item.name, item.id, item.icon, slot.itemId]);

  const effectiveIcon =
    (item.icon && !isGenericPlaceholderIcon(item.icon) ? item.icon : '') ||
    resolvedMeta?.iconUrl ||
    item.icon;
  const effectiveItemId =
    (rawItemId > 0 ? rawItemId : 0) ||
    resolvedMeta?.itemId ||
    0;

  const cachedApiItem = effectiveItemId > 0 ? getCachedItemMetadata(effectiveItemId) : null;
  const enrichedItemForProfile =
    cachedApiItem && (!item.actualStats || !item.classJobCategory || !item.uiCategory)
      ? {
          ...item,
          uiCategory: item.uiCategory || cachedApiItem.uiCategory,
          classJobCategory: item.classJobCategory || cachedApiItem.classJobCategory,
          actualStats: item.actualStats || cachedApiItem.actualStats,
          equipLevel: item.equipLevel || cachedApiItem.equipLevel,
          itemLevel: item.itemLevel || cachedApiItem.itemLevel,
        }
      : item;

  const classification = classifyFFXIVItem(
    enrichedItemForProfile.name,
    enrichedItemForProfile.uiCategory || enrichedItemForProfile.category,
    enrichedItemForProfile.itemLevel,
    enrichedItemForProfile.equipLevel,
    enrichedItemForProfile.utility?.marketBoard?.isTradable,
    slot.isHQ,
    isDarkMode,
    enrichedItemForProfile.utility?.patchVersion,
    enrichedItemForProfile.description,
    enrichedItemForProfile.equipSlotCategory
  );

  const rarityInfo = deriveAuthenticRarity(slot, classification, isDarkMode);
  const craftingSources = getSynthesizedCraftingSources(
    enrichedItemForProfile === item ? slot : { ...slot, item: enrichedItemForProfile },
    classification
  );
  const safeDiscard = checkItemSafeToDiscard(effectiveItemId);
  const materiaProfile = getMateriaStatProfile(enrichedItemForProfile.name);
  const classifiedItem =
    enrichedItemForProfile.category !== classification.authenticCategory
      ? { ...enrichedItemForProfile, category: classification.authenticCategory }
      : enrichedItemForProfile;
  const gearProfile =
    classification.authenticCategory === 'Gear & Glamour' || isSoulCrystalItem(classifiedItem, slot.armorySlot)
      ? getGearStatProfile(classifiedItem, slot.isHQ, slot.armorySlot)
      : null;
  const consumableProfile =
    !materiaProfile && !gearProfile ? getConsumableBuffProfile(classifiedItem, slot.isHQ) : null;

  const isPreviewSlot = Boolean(
    slot?.id?.startsWith('quest-reward-preview-') ||
      slot?.id?.startsWith('coffer-reward-preview-') ||
      slot?.id?.startsWith('linked-item-preview-')
  );
  const questUnlockInfo = isPreviewSlot
    ? getQuestUnlockInfo(item.name, {
        uiCategory: item.uiCategory,
        description: item.description,
        id: item.id,
      })
    : null;

  // Debounced hover pre-warm so clicking any hovered item opens ItemUtilityModal pre-populated
  useEffect(() => {
    if (!anchorRect || questUnlockInfo) return;
    if (effectiveItemId <= 0 && (!item.name || item.name.startsWith('Item #'))) return;
    const itemToWarm =
      effectiveItemId > 0 && enrichedItemForProfile.id !== effectiveItemId
        ? { ...enrichedItemForProfile, id: effectiveItemId }
        : enrichedItemForProfile;
    const timer = window.setTimeout(() => {
      prewarmItemInspector(itemToWarm, { isHQ: slot.isHQ });
    }, 75);
    return () => window.clearTimeout(timer);
  }, [
    anchorRect,
    questUnlockInfo,
    effectiveItemId,
    enrichedItemForProfile,
    item.name,
    slot.isHQ,
  ]);

  useLayoutEffect(() => {
    if (!anchorRect || !tooltipRef.current) return;

    const el = tooltipRef.current;
    const tooltipWidth = el.offsetWidth || 360;
    const tooltipHeight = el.offsetHeight || 320;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const gap = 12;
    const margin = 12;

    // Prefer right side of card if space allows, otherwise left side, otherwise above/below
    let left = anchorRect.right + gap;
    let top = anchorRect.top;

    if (left + tooltipWidth > viewportW - margin) {
      left = anchorRect.left - tooltipWidth - gap;
    }

    // If neither left nor right fits cleanly (e.g. narrow screen), align horizontally with card and place above/below
    if (left < margin) {
      left = Math.max(margin, Math.min(anchorRect.left, viewportW - tooltipWidth - margin));
      if (anchorRect.bottom + gap + tooltipHeight <= viewportH - margin) {
        top = anchorRect.bottom + gap;
      } else {
        top = Math.max(margin, anchorRect.top - tooltipHeight - gap);
      }
    } else {
      // Clamp vertical position within viewport
      if (top + tooltipHeight > viewportH - margin) {
        top = Math.max(margin, viewportH - tooltipHeight - margin);
      }
      if (top < margin) {
        top = margin;
      }
    }

    setCoords({ top, left, ready: true });
  }, [anchorRect, slot?.id, slot?.itemId]);

  if (!anchorRect || !item || typeof document === 'undefined') return null;

  const isEquippableGear = isActualEquippableGear(
    item.name,
    classification.authenticCategory,
    item.equipLevel,
    item.description
  );
  const isNonUniqueOverride = isExplicitlyNonUniqueItem(item.name, item.id);
  const isUniqueItem = isNonUniqueOverride ? false : Boolean(classification.isUnique || item.utility?.isUnique);
  const descLower = (item.description || '').toLowerCase();
  const actionLower = (classification.actionLabel || '').toLowerCase();
  const isCollectableItem =
    /\bcollectable\b|\(collectable\)/i.test(item.name || '') ||
    descLower.includes('collectable') ||
    actionLower.includes('collectable');
  const isSoulCrystal =
    isSoulCrystalItem(enrichedItemForProfile, slot.armorySlot) || classification.sourceBadge === 'Soul Crystal';
  const isCofferItem = /\bcoffer\b/i.test(enrichedItemForProfile.name || '');
  const isDesynthableItem =
    !isSoulCrystal &&
    !isCofferItem &&
    enrichedItemForProfile.actualStats?.isDesynthable !== false &&
    (enrichedItemForProfile.actualStats?.isDesynthable === true ||
      descLower.includes('desynth') ||
      actionLower.includes('desynth') ||
      (classification.authenticCategory === 'Gear & Glamour' &&
        (enrichedItemForProfile.itemLevel || 0) > 1 &&
        !classification.relicInfo &&
        !classification.relicToolInfo));
  const effectiveStackSize = isUniqueItem
    ? 1
    : isNonUniqueOverride
    ? Math.max(999, item.stackSize || 999)
    : (item.stackSize || 1);
  const effectiveQuantity = isUniqueItem ? 1 : Math.max(1, slot.quantity || 1);

  const isItemTradable = !classification.isUntradable && item.utility?.marketBoard?.isTradable !== false;
  const isNpcUnsellable = isVendorUnsellableItem(
    item.name,
    classification.authenticCategory,
    classification.sourceCategory,
    classification.sourceBadge,
    !isItemTradable,
    item.description
  );
  const rawVendorSellPrice = isNpcUnsellable ? 0 : getNpcSellPrice(enrichedItemForProfile);
  const totalNpcGil = rawVendorSellPrice * effectiveQuantity;

  const rawRetainerName = slot.retainerName?.trim();
  const cleanRetainerName =
    rawRetainerName &&
    !rawRetainerName.includes('Span<') &&
    !rawRetainerName.includes('System.') &&
    rawRetainerName.toLowerCase() !== 'null'
      ? rawRetainerName
      : undefined;
  const storageLocationLabel =
    !isPreviewSlot && slot.location && (slot.quantity > 0 || slot.location === 'equipped')
      ? cleanRetainerName
        ? `Retainer: ${cleanRetainerName}`
        : STORAGE_LOCATION_NAMES[slot.location] || ''
      : '';

  const dividerClass = isDarkMode ? 'border-white/10' : 'border-slate-200';

  if (questUnlockInfo) {
    const unlockTooltip = (
      <div
        ref={tooltipRef}
        role="tooltip"
        style={{
          top: `${coords.top}px`,
          left: `${coords.left}px`,
          opacity: coords.ready ? 1 : 0,
        }}
        className={`fixed z-[120] w-[340px] max-w-[calc(100vw-24px)] pointer-events-none rounded-xl border transition-opacity duration-150 overflow-hidden ${
          isDarkMode
            ? 'bg-[#080C15]/98 text-slate-100 border-sky-500/45 shadow-[0_16px_48px_rgba(0,0,0,0.85)] backdrop-blur-2xl'
            : 'bg-white/98 text-slate-900 border-sky-300 shadow-2xl backdrop-blur-xl'
        }`}
      >
        <div
          className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 ${
            isDarkMode ? 'bg-[#05080F] border-sky-500/30' : 'bg-sky-50/70 border-sky-200'
          }`}
        >
          <span
            className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
              isDarkMode
                ? 'bg-sky-950/80 text-sky-300 border-sky-500/40'
                : 'bg-sky-100 text-sky-900 border-sky-300'
            }`}
          >
            Quest Unlock
          </span>
          <span className={`text-[10px] font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            {questUnlockInfo.unlockType}
          </span>
        </div>

        <div className="p-3.5 space-y-3">
          <div className="flex items-start gap-3">
            <FFXIVItemIcon
              icon={effectiveIcon}
              name={item.name}
              itemId={0}
              sizeClassName="w-11 h-11 flex-shrink-0"
            />
            <div className="min-w-0 flex-1">
              <h4 className={`font-bold text-sm leading-snug ${isDarkMode ? 'text-sky-200' : 'text-sky-900'}`}>
                {questUnlockInfo.title}
              </h4>
              <p className={`text-[11px] mt-1 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                {questUnlockInfo.summary}
              </p>
            </div>
          </div>

          {questUnlockInfo.details.length > 0 && (
            <div
              className={`pt-2.5 border-t text-[11px] leading-relaxed ${dividerClass} ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {questUnlockInfo.details[0]}
            </div>
          )}
        </div>

        <div
          className={`px-3.5 py-2 border-t flex items-center justify-between gap-2 text-[11px] ${dividerClass} ${
            isDarkMode ? 'bg-transparent' : 'bg-slate-50/70'
          }`}
        >
          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>
            {questUnlockInfo.badgeLabel}
          </span>
          <span className={`text-[10px] font-medium ${isDarkMode ? 'text-cyan-400/80' : 'text-sky-600'}`}>
            Click for Unlock Details &rarr;
          </span>
        </div>
      </div>
    );

    return createPortal(unlockTooltip, document.body);
  }

  const tooltipContent = (
    <div
      ref={tooltipRef}
      role="tooltip"
      style={{
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        opacity: coords.ready ? 1 : 0,
      }}
      className={`fixed z-[120] w-[360px] max-w-[calc(100vw-24px)] pointer-events-none rounded-xl border transition-opacity duration-150 overflow-hidden ${
        isDarkMode
          ? 'bg-[#080C15]/98 text-slate-100 backdrop-blur-2xl'
          : 'bg-white/98 text-slate-900 backdrop-blur-xl'
      } ${rarityInfo.accentGlowClass}`}
    >
      {/* Top Rarity & Expansion Banner */}
      <div
        className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 ${
          isDarkMode ? 'bg-[#05080F]' : 'bg-slate-50'
        } ${rarityInfo.headerBorderClass}`}
      >
        <div className="flex items-center gap-1.5 flex-wrap">
          {isUniqueItem && (
            <span
              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                isDarkMode
                  ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                  : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}
            >
              Unique
            </span>
          )}
          {isCollectableItem && (
            <span
              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                isDarkMode
                  ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40'
                  : 'bg-cyan-100 text-cyan-800 border-cyan-300'
              }`}
            >
              Collectable
            </span>
          )}
          {isDesynthableItem && (
            <span
              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                isDarkMode
                  ? 'bg-indigo-950/80 text-indigo-300 border-indigo-500/40'
                  : 'bg-indigo-100 text-indigo-800 border-indigo-300'
              }`}
            >
              Desynthable
            </span>
          )}
          {classification.isUntradable ? (
            <span
              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                isDarkMode
                  ? 'bg-red-950/80 text-red-300 border-red-500/40'
                  : 'bg-red-100 text-red-800 border-red-300'
              }`}
            >
              Untradable
            </span>
          ) : (
            <span
              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                isDarkMode
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
              }`}
            >
              Marketable
            </span>
          )}
        </div>

        <span
          className={`text-[10px] font-mono font-semibold flex-shrink-0 ${
            isDarkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {(() => {
            const isArrFallbackWithoutPatch =
              !item.utility?.patchVersion &&
              Boolean(item.utility?.expansion && item.utility.expansion !== 'A Realm Reborn') &&
              classification.expansion === 'A Realm Reborn';
            const displayExpansion = isArrFallbackWithoutPatch
              ? item.utility?.expansion || 'FFXIV'
              : classification.expansion || item.utility?.expansion || 'FFXIV';
            const displayPatch = isArrFallbackWithoutPatch
              ? undefined
              : classification.patchVersion || item.utility?.patchVersion;
            return (
              <>
                {displayExpansion}
                {displayPatch ? ` • ${displayPatch}` : ''}
              </>
            );
          })()}
        </span>
      </div>

      {/* Item Identity Header & Flattened Hairline Sections */}
      <div className="p-3.5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="flex flex-col items-center gap-1 flex-shrink-0">
            <FFXIVItemIcon
              icon={effectiveIcon}
              name={item.name}
              itemId={effectiveItemId}
              category={classification.authenticCategory}
              gearSlot={slot.armorySlot}
              isHQ={slot.isHQ}
              sizeClassName="w-12 h-12 flex-shrink-0"
            />
            {shouldShowItemLevel(item.itemLevel, classification.authenticCategory, item.name, item.equipLevel, item.description) && (
              <span
                className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border whitespace-nowrap ${
                  isDarkMode
                    ? 'bg-indigo-950/70 text-indigo-300 border-indigo-500/40'
                    : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                }`}
              >
                ilvl {item.itemLevel}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-1.5">
              <h4 className={`font-bold text-sm leading-snug line-clamp-2 ${rarityInfo.textClass}`}>
                {item.name}
              </h4>
              {slot.isHQ && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex-shrink-0 mt-0.5">
                  HQ
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap text-[11px]">
              <span className={`font-semibold ${isDarkMode ? 'text-cyan-300' : 'text-sky-700'}`}>
                {classification.authenticCategory}
              </span>
              <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>•</span>
              <span className={`font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                {classification.sourceBadge}
              </span>
            </div>
            {storageLocationLabel && (
              <div
                className={`flex items-center gap-1.5 mt-1 text-[11px] font-medium ${
                  isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                }`}
              >
                {slot.location === 'equipped' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {storageLocationLabel}
                  {slot.location !== 'retainer_equipped' && typeof slot.slotIndex === 'number'
                    ? ` · #${String(slot.slotIndex + 1).padStart(3, '0')}`
                    : ''}
                  {slot.location === 'retainer_equipped' && slot.armorySlot
                    ? ` · ${slot.armorySlot}`
                    : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Core Item Statistics Matrix (Tabular Numerals) */}
        <div
          className={`grid grid-cols-3 gap-2 pt-3 border-t font-mono ${dividerClass}`}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {/* Stat 1: Equip Level / Category Scope */}
          <div>
            <span className={`text-[9px] font-sans uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Equip Level
            </span>
            <div className={`text-xs font-bold mt-0.5 ${isDarkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>
              {(item.equipLevel ?? 0) > 0
                ? `Lv ${item.equipLevel}`
                : classification.authenticCategory === 'Gear & Glamour'
                ? 'Lv 1'
                : 'Any Level'}
            </div>
          </div>

          {/* Stat 2: Rarity Tier & ID */}
          <div>
            <span className={`text-[9px] font-sans uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Rarity Tier
            </span>
            <div className={`text-xs font-bold capitalize mt-0.5 ${rarityInfo.textClass}`}>
              {rarityInfo.tier}
            </div>
          </div>

          {/* Stat 3: Stack & Quantity */}
          <div className="text-right">
            <span className={`text-[9px] font-sans uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Stack Qty
            </span>
            <div className={`text-xs font-bold mt-0.5 ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
              {effectiveQuantity.toLocaleString()}
              {effectiveStackSize > 1 && (
                <span className={`text-[10px] font-normal ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                  /{effectiveStackSize}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Custom Utility Note (if assigned, sanitized & deduplicated) */}
        {(() => {
          if (!slot.purposeNote) return null;
          const rawSegments = slot.purposeNote
            .split('•')
            .map((seg) =>
              seg
                .replace(/(?:\s*\/\s*|\s+or\s+)Market Board\b/gi, '')
                .replace(/~?\s*[\d,]+(?:\s*[–-]\s*[\d,]+)?\s*Gil\b/gi, '')
                .replace(/\bMarket\s*Board\s*(?:Value|Price|Estimate)\s*:?\s*/gi, '')
                .replace(/\s{2,}/g, ' ')
                .trim()
            )
            .filter(Boolean);

          const hasMasterCrafted = rawSegments.some((s) => s.toLowerCase() === 'master crafted');
          const cleanSegments: string[] = [];
          const seenSegments = new Set<string>();
          for (const seg of rawSegments) {
            if (hasMasterCrafted && /^crafted\s*\//i.test(seg)) {
              continue;
            }
            const subParts = seg.split('/').map((p) => p.trim()).filter(Boolean);
            const dedupedSubParts: string[] = [];
            const seenSub = new Set<string>();
            for (const sub of subParts) {
              const subKey = sub.toLowerCase();
              if (seenSub.has(subKey)) continue;
              seenSub.add(subKey);
              dedupedSubParts.push(sub);
            }
            const normalizedSeg = dedupedSubParts.join(' / ');
            const segKey = normalizedSeg.toLowerCase();
            if (!normalizedSeg || seenSegments.has(segKey)) continue;
            seenSegments.add(segKey);
            cleanSegments.push(normalizedSeg);
          }

          const cleanNote = cleanSegments.join(' • ');
          if (!cleanNote) return null;
          return (
            <div
              className={`pt-2.5 border-t text-[11px] flex items-start gap-1.5 ${dividerClass} ${
                isDarkMode ? 'text-cyan-200' : 'text-sky-900'
              }`}
            >
              <Tag className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isDarkMode ? 'text-cyan-400' : 'text-sky-600'}`} />
              <span className="break-words leading-snug">{cleanNote}</span>
            </div>
          );
        })()}

        {/* Visual Usage & Materia vs Item Distinction (suppressed when Field Recovery already displays the identical action) */}
        {!(
          consumableProfile?.buffType === 'Field Recovery' &&
          consumableProfile.effects.some((eff) => {
            const normAction = (classification.actionLabel || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            const normEffect = (eff.value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            if (!normAction || !normEffect) return false;
            const actionWords = normAction.split(' ').filter((w) => w.length > 2);
            const matchedWords = actionWords.filter((w) => normEffect.includes(w.replace(/s$/, '')));
            return actionWords.length > 0 && matchedWords.length >= Math.min(3, actionWords.length);
          })
        ) && (
          <div className={`pt-2.5 border-t ${dividerClass}`}>
            <ItemUsageIndicator
              itemName={item.name}
              classification={classification}
              isDarkMode={isDarkMode}
              variant="tooltip"
            />
          </div>
        )}

        {/* 1. MATERIA STAT ENHANCEMENT & MELDING MATRIX */}
        {materiaProfile && (
          <div
            className={`pt-3 border-t space-y-2.5 ${dividerClass}`}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300' : 'text-cyan-800'}`}>
                Materia Attribute Bonus
              </span>
              <span className={`font-mono text-xs font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                {materiaProfile.formattedBonus}
              </span>
            </div>
            <div className={`grid grid-cols-2 gap-2 text-[11px] pt-2.5 border-t font-mono ${dividerClass}`}>
              <div>
                <span className={`text-[9px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Req. Gear Level
                </span>
                <span className={isDarkMode ? 'text-slate-200 font-semibold' : 'text-slate-800 font-semibold'}>
                  ilvl {materiaProfile.minEquipIlvl}+
                </span>
              </div>
              <div className="text-right">
                <span className={`text-[9px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Retrieval Rate
                </span>
                <span className={isDarkMode ? 'text-cyan-300 font-semibold' : 'text-cyan-700 font-semibold'}>
                  {materiaProfile.retrievalRateText}
                </span>
              </div>
            </div>
            <div className={`text-[10px] pt-2.5 border-t ${dividerClass} ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
              <strong className={isDarkMode ? 'text-cyan-300' : 'text-cyan-800'}>Overmelding: </strong>
              {materiaProfile.overmeldRuleText}
            </div>
          </div>
        )}

        {/* 2. EQUIPMENT COMBAT / CRAFTING ATTRIBUTES & DEFENSE MATRIX */}
        {gearProfile && (
          <div
            className={`pt-3 border-t space-y-2.5 ${dividerClass}`}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {/* Slot, Role & Equippable Classes */}
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-indigo-300' : 'text-indigo-900'}`}>
                {gearProfile.isSoulCrystal
                  ? `${gearProfile.slotLabel} · ${gearProfile.roleLabel}`
                  : `${gearProfile.slotLabel} · Lv ${gearProfile.equipLevel}`}
              </span>
              <span className={`text-[10px] font-mono font-semibold truncate ${isDarkMode ? 'text-amber-300' : 'text-amber-800'}`}>
                {gearProfile.classJobAbbrs}
              </span>
            </div>

            {/* Defense / Magic Defense OR Weapon Damage / Delay (hidden for Soul Crystals or statless gear) */}
            {!gearProfile.isSoulCrystal &&
              ((gearProfile.isWeapon && (gearProfile.physicalDamage || gearProfile.magicDamage)) ||
                (gearProfile.isShield && gearProfile.blockStrength) ||
                (!gearProfile.isWeapon &&
                  !gearProfile.isShield &&
                  ((gearProfile.defense ?? 0) > 0 || (gearProfile.magicDefense ?? 0) > 0))) && (
                <div className={`pt-2.5 border-t grid grid-cols-2 gap-2 font-mono text-xs ${dividerClass}`}>
                  {gearProfile.isWeapon ? (
                    <>
                      <div>
                        <span className={`text-[9px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Physical / Magic Dmg
                        </span>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                          {gearProfile.physicalDamage ?? gearProfile.magicDamage}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className={`text-[9px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Auto-Attack · Delay
                        </span>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                          {gearProfile.autoAttack ?? '—'} · {gearProfile.delaySeconds ?? '—'}s
                        </span>
                      </div>
                    </>
                  ) : gearProfile.isShield ? (
                    <>
                      <div>
                        <span className={`text-[9px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Block Strength / Rate
                        </span>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                          {gearProfile.blockStrength} / {gearProfile.blockRate}
                        </span>
                      </div>
                      {(gearProfile.defense ?? 0) > 0 || (gearProfile.magicDefense ?? 0) > 0 ? (
                        <div className="text-right">
                          <span className={`text-[9px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Def / Magic Def
                          </span>
                          <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.defense ?? 0} / {gearProfile.magicDefense ?? 0}
                          </span>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <div>
                        <span className={`text-[9px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Defense
                        </span>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                          {gearProfile.defense ?? 0}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className={`text-[9px] font-sans uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          Magic Defense
                        </span>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                          {gearProfile.magicDefense ?? 0}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}

            {/* Primary & Secondary Attribute Bonuses */}
            {(gearProfile.primaryStats.length > 0 || gearProfile.secondaryStats.length > 0) && (() => {
              const allBonusStats = [...(gearProfile.primaryStats || []), ...(gearProfile.secondaryStats || [])];
              const leftColStats = allBonusStats.filter((_, idx) => idx % 2 === 0);
              const rightColStats = allBonusStats.filter((_, idx) => idx % 2 === 1);
              const renderStatRow = (st: (typeof allBonusStats)[number]) => (
                <div key={st.name} className="flex items-center justify-between gap-2 min-w-0">
                  <span className={`font-sans truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {st.name}
                  </span>
                  <span
                    className={`font-bold shrink-0 ${
                      st.isPrimary
                        ? isDarkMode ? 'text-cyan-300' : 'text-indigo-700'
                        : isDarkMode ? 'text-emerald-300' : 'text-emerald-700'
                    }`}
                  >
                    +{st.value}
                  </span>
                </div>
              );

              return (
                <div className={`pt-2.5 border-t space-y-1.5 ${dividerClass}`}>
                  <span className={`text-[9px] font-bold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Bonuses
                  </span>
                  <div
                    className={`grid grid-cols-2 divide-x text-[11px] font-mono ${
                      isDarkMode ? 'divide-white/10' : 'divide-slate-200'
                    }`}
                  >
                    <div className="pr-3 space-y-1 min-w-0">
                      {leftColStats.map(renderStatRow)}
                    </div>
                    <div className="pl-3 space-y-1 min-w-0">
                      {rightColStats.map(renderStatRow)}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Materia Sockets Row */}
            {gearProfile.materiaSlots > 0 && (
              <div className={`pt-2.5 border-t flex items-center justify-between text-[10px] ${dividerClass}`}>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: gearProfile.materiaSlots }).map((_, i) => (
                      <span
                        key={i}
                        className="w-2.5 h-2.5 rounded-full border border-emerald-400 bg-emerald-500/20 inline-block"
                      />
                    ))}
                  </div>
                  <span className={isDarkMode ? 'text-slate-300 font-medium' : 'text-slate-700 font-medium'}>
                    {gearProfile.materiaSlots} Materia {gearProfile.materiaSlots === 1 ? 'Socket' : 'Sockets'}
                  </span>
                </div>
                <span className={`font-mono ${gearProfile.canPentameld ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {gearProfile.canPentameld ? 'Pentameldable (5 Max)' : 'Adv. Melding Restricted'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* 3. CONSUMABLE MEAL / POTION / MANUAL STAT BONUSES */}
        {consumableProfile && (
          <div
            className={`pt-3 border-t space-y-2 ${dividerClass}`}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            <div className="flex items-center justify-between text-[10px]">
              <span className={`font-bold uppercase tracking-wider ${isDarkMode ? 'text-emerald-300' : 'text-emerald-800'}`}>
                {consumableProfile.buffType}
              </span>
              <span className={`font-mono font-semibold ${isDarkMode ? 'text-amber-300' : 'text-amber-800'}`}>
                {consumableProfile.duration}
              </span>
            </div>
            <div className={`space-y-1 pt-2 border-t text-[11px] font-mono ${dividerClass}`}>
              {consumableProfile.effects.map((eff, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3">
                  <span className={`font-sans shrink-0 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{eff.label}</span>
                  <span className={`font-bold text-right ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>{eff.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Crafting Sources, Recipes & Acquisition Section */}
        <div className={`pt-3 border-t space-y-2 ${dividerClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <Hammer className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              <span className={`text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${isDarkMode ? 'text-amber-300' : 'text-amber-800'}`}>
                Crafting & Acquisition Sources
              </span>
            </div>
            <span
              className={`text-[9px] font-mono font-semibold whitespace-nowrap flex-shrink-0 ${
                isDarkMode ? 'text-amber-200/90' : 'text-amber-800'
              }`}
            >
              {craftingSources.craftingDiscipline}
            </span>
          </div>

          {/* Primary Origin / Acquisition Line */}
          <div className="text-[11px] leading-snug flex items-start gap-1.5">
            <Compass className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className={`font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Origin: </span>
              <span className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>
                {craftingSources.acquisitionMethod}
              </span>
            </div>
          </div>

          {/* Crafting Recipes List (Explicit or Synthesized) */}
          {craftingSources.recipes.length > 0 && (
            <div className={`space-y-1.5 pt-2 border-t ${dividerClass}`}>
              <span className={`text-[9px] font-bold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Crafting Recipes ({craftingSources.recipes.length})
              </span>
              <div className={`divide-y ${isDarkMode ? 'divide-white/10' : 'divide-slate-200'}`}>
                {craftingSources.recipes.slice(0, 3).map((recipe, idx) => (
                  <div
                    key={idx}
                    className="py-1.5 first:pt-0 last:pb-0 text-[11px] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                            isDarkMode ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {recipe.job} Lv{recipe.level}
                          {recipe.stars ? ` ${'★'.repeat(recipe.stars)}` : ''}
                        </span>
                        {recipe.isMasterRecipe && (
                          <span className="text-[9px] px-1 py-0.2 rounded bg-purple-500/20 text-purple-300 font-semibold">
                            Master Tome
                          </span>
                        )}
                      </div>
                      <p className={`font-semibold truncate mt-0.5 ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                        {recipe.recipeName}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-bold text-xs flex-shrink-0 ${
                        isDarkMode ? 'text-amber-300' : 'text-amber-700'
                      }`}
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {recipe.countNeeded}x
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Desynthesis Info if applicable */}
          {craftingSources.desynthInfo && (
            <div className="text-[10px] flex items-center gap-1.5 pt-0.5">
              <Wrench className="w-3 h-3 text-teal-400 flex-shrink-0" />
              <span className={isDarkMode ? 'text-teal-300/90' : 'text-teal-700'}>
                {craftingSources.desynthInfo}
              </span>
            </div>
          )}

          {/* Vendor Trade-Ins or Relic Quest Usage if present */}
          {item.utility?.tradeIns && item.utility.tradeIns.length > 0 && (
            <div className={`text-[11px] flex items-start gap-1.5 pt-2 border-t ${dividerClass}`}>
              <Store className="w-3.5 h-3.5 text-sky-400 flex-shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-sky-400">Barter Exchange: </span>
                <span className={isDarkMode ? 'text-slate-200' : 'text-slate-700'}>
                  {item.utility.tradeIns[0].costsCount.toLocaleString()}
                  {item.utility.tradeIns[0].costCurrency ? ` ${item.utility.tradeIns[0].costCurrency}` : 'x'} →{' '}
                  {item.utility.tradeIns[0].rewardItem} ({item.utility.tradeIns[0].npc}, {item.utility.tradeIns[0].location})
                </span>
              </div>
            </div>
          )}

          {item.utility?.quests && item.utility.quests.length > 0 && (
            <div className={`text-[11px] flex items-start gap-1.5 pt-2 border-t ${dividerClass}`}>
              <BookOpen className="w-3.5 h-3.5 text-purple-400 flex-shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-purple-400">Quest / Relic: </span>
                <span className={isDarkMode ? 'text-slate-200' : 'text-slate-700'}>
                  {item.utility.quests[0].questName}
                  {item.utility.quests[0].countNeeded ? ` (${item.utility.quests[0].countNeeded} needed)` : ''}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Safe to Discard Milestone Callout */}
        {safeDiscard.isSafe && (
          <div
            className={`pt-2.5 border-t text-[11px] flex items-center gap-1.5 ${dividerClass} ${
              isDarkMode ? 'text-emerald-300' : 'text-emerald-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <span className="truncate font-medium">{safeDiscard.reason}</span>
          </div>
        )}
      </div>

      {/* Footer Valuation & Inspector Hint */}
      <div
        className={`px-3.5 py-2.5 border-t flex items-center justify-between gap-2 text-[11px] ${dividerClass} ${
          isDarkMode ? 'bg-transparent' : 'bg-slate-50/70'
        }`}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        <div className="flex items-center gap-1.5 font-mono">
          {isItemTradable ? (
            <>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span className={isDarkMode ? 'text-emerald-300 font-semibold' : 'text-emerald-700 font-bold'}>
                Market Tradable
              </span>
              {rawVendorSellPrice > 0 && (
                <span
                  className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}
                  title={
                    effectiveQuantity > 1
                      ? `NPC Vendor: ${rawVendorSellPrice.toLocaleString()} Gil each (${totalNpcGil.toLocaleString()} Gil for stack of ${effectiveQuantity})`
                      : `NPC Vendor: ${rawVendorSellPrice.toLocaleString()} Gil`
                  }
                >
                  • NPC: {rawVendorSellPrice.toLocaleString()}g{effectiveQuantity > 1 ? ' ea' : ''}
                </span>
              )}
            </>
          ) : (
            <>
              <Coins className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span
                className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}
                title={
                  rawVendorSellPrice > 0 && effectiveQuantity > 1
                    ? `NPC Vendor: ${rawVendorSellPrice.toLocaleString()} Gil each (${totalNpcGil.toLocaleString()} Gil for stack of ${effectiveQuantity})`
                    : undefined
                }
              >
                {rawVendorSellPrice > 0
                  ? `Vendor: ${rawVendorSellPrice.toLocaleString()} Gil${effectiveQuantity > 1 ? ' ea' : ''}`
                  : isEquippableGear
                  ? 'Soulbound / Non-Market'
                  : 'Market Prohibited'}
              </span>
              {item.utility?.grandCompany?.sealValue && (
                <span className="text-emerald-400 font-semibold ml-1">
                  • {item.utility.grandCompany.sealValue.toLocaleString()} Seals
                </span>
              )}
            </>
          )}
        </div>

        <span className={`text-[10px] font-medium ${isDarkMode ? 'text-cyan-400/80' : 'text-sky-600'}`}>
          Click for Full Inspector &rarr;
        </span>
      </div>
    </div>
  );

  return createPortal(tooltipContent, document.body);
};
