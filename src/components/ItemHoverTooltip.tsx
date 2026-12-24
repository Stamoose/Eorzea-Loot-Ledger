import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Store,
  BookOpen,
  CheckCircle2,
  Wrench,
  MapPin,
  Tag,
} from 'lucide-react';
import { InventorySlot, CraftingUtility, ItemRarity } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import {
  BeveledCardTone,
  BeveledIconSocket,
  CornerBracketCap,
  resolveItemBeveledTone,
} from './BeveledItemCard';
import { STORAGE_LOCATION_NAMES } from '../utils/locationHelper';
import { classifyFFXIVItem, FFXIVClassification, getNpcSellPrice, getQuestUnlockInfo, isCurrencyItemByName, isExplicitlyNonUniqueItem, isVendorUnsellableItem, shouldShowItemLevel } from '../utils/itemClassificationHelper';
import { checkItemSafeToDiscard } from '../utils/relicProgressManager';
import { ItemUsageIndicator, hasVisibleUsageIndicator, isValidMeldableMateria } from './ItemUsageIndicator';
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

const STEPPED_CORNER_CLIP_PATH =
  'polygon(7px 0, calc(100% - 7px) 0, calc(100% - 7px) 7px, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 7px calc(100% - 7px), 0 calc(100% - 7px), 0 7px, 7px 7px)';

const TOOLTIP_FRAME_PALETTES: Record<
  BeveledCardTone,
  {
    outerColor: string;
    innerColor: string;
    dropShadowDark: string;
    dropShadowLight: string;
  }
> = {
  cyan: {
    outerColor: '#38BDF8',
    innerColor: 'rgba(56, 189, 248, 0.45)',
    dropShadowDark:
      'drop-shadow(0 18px 36px rgba(4, 10, 18, 0.8)) drop-shadow(0 0 18px rgba(56, 189, 248, 0.18))',
    dropShadowLight: 'drop-shadow(0 12px 28px rgba(15, 23, 42, 0.18))',
  },
  gold: {
    outerColor: '#D4AF37',
    innerColor: 'rgba(212, 175, 55, 0.45)',
    dropShadowDark:
      'drop-shadow(0 18px 36px rgba(4, 10, 18, 0.8)) drop-shadow(0 0 18px rgba(212, 175, 55, 0.18))',
    dropShadowLight: 'drop-shadow(0 12px 28px rgba(15, 23, 42, 0.18))',
  },
  prestige: {
    outerColor: '#A855F7',
    innerColor: 'rgba(168, 85, 247, 0.45)',
    dropShadowDark:
      'drop-shadow(0 18px 36px rgba(4, 10, 18, 0.8)) drop-shadow(0 0 20px rgba(168, 85, 247, 0.22))',
    dropShadowLight: 'drop-shadow(0 12px 28px rgba(15, 23, 42, 0.18))',
  },
  emerald: {
    outerColor: '#10B981',
    innerColor: 'rgba(16, 185, 129, 0.45)',
    dropShadowDark:
      'drop-shadow(0 18px 36px rgba(4, 10, 18, 0.8)) drop-shadow(0 0 18px rgba(16, 185, 129, 0.16))',
    dropShadowLight: 'drop-shadow(0 12px 28px rgba(15, 23, 42, 0.18))',
  },
  slate: {
    outerColor: '#64748B',
    innerColor: 'rgba(100, 116, 139, 0.40)',
    dropShadowDark: 'drop-shadow(0 18px 36px rgba(4, 10, 18, 0.78))',
    dropShadowLight: 'drop-shadow(0 12px 28px rgba(15, 23, 42, 0.16))',
  },
};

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
    return {
      tier: 'rare',
      label: 'Rare (EX / Unique)',
      subLabel: classification.isUnique ? 'Unique • Non-Market' : 'Rare Grade',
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
    acquisitionMethod = 'Vendor Purchase (250 Gil — City Merchants) • Deep Dungeon Sacks (PotD / HoH) • Treasure Chests & Ventures';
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
  const isForgottenFragment = /^forgotten fragment of\b/i.test(item.name || '');
  const effectiveStackSize = isUniqueItem
    ? 1
    : isNonUniqueOverride || isForgottenFragment
    ? Math.max(999, item.stackSize || 999)
    : (item.stackSize || 1);
  const effectiveQuantity = isUniqueItem ? 1 : Math.max(1, slot.quantity || 1);

  const isCurrencyItem =
    classification.authenticCategory === 'Currency & Scrip' ||
    isCurrencyItemByName(item.name, item.description);
  const isItemTradable =
    !isCurrencyItem &&
    !classification.isUntradable &&
    item.utility?.marketBoard?.isTradable !== false;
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

  const beveledTone = resolveItemBeveledTone(
    enrichedItemForProfile,
    Boolean(slot.isHQ),
    classification,
    rarityInfo.tier
  );
  const framePalette = TOOLTIP_FRAME_PALETTES[beveledTone];
  const dividerClass = isDarkMode ? 'border-teal-400/15' : 'border-slate-200';
  const showIlvl = shouldShowItemLevel(
    item.itemLevel,
    classification.authenticCategory,
    item.name,
    item.equipLevel,
    item.description
  );

  const renderSteppedFrameOverlay = (outerColor: string, innerColor: string) => (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
      <div
        className="absolute top-0 left-[20px] right-[20px] h-[1.5px]"
        style={{ backgroundColor: outerColor }}
      />
      <div
        className="absolute top-[3.25px] left-[20px] right-[20px] h-[1px]"
        style={{ backgroundColor: innerColor }}
      />
      <div
        className="absolute bottom-0 left-[20px] right-[20px] h-[1.5px]"
        style={{ backgroundColor: outerColor }}
      />
      <div
        className="absolute bottom-[3.25px] left-[20px] right-[20px] h-[1px]"
        style={{ backgroundColor: innerColor }}
      />
      <div
        className="absolute left-0 top-[20px] bottom-[20px] w-[1.5px]"
        style={{ backgroundColor: outerColor }}
      />
      <div
        className="absolute left-[3.25px] top-[20px] bottom-[20px] w-[1px]"
        style={{ backgroundColor: innerColor }}
      />
      <div
        className="absolute right-0 top-[20px] bottom-[20px] w-[1.5px]"
        style={{ backgroundColor: outerColor }}
      />
      <div
        className="absolute right-[3.25px] top-[20px] bottom-[20px] w-[1px]"
        style={{ backgroundColor: innerColor }}
      />
      <CornerBracketCap
        className="top-0 left-0"
        outerColor={outerColor}
        innerColor={innerColor}
        cutoutColor="transparent"
      />
      <CornerBracketCap
        className="top-0 right-0 scale-x-[-1]"
        outerColor={outerColor}
        innerColor={innerColor}
        cutoutColor="transparent"
      />
      <CornerBracketCap
        className="bottom-0 left-0 scale-y-[-1]"
        outerColor={outerColor}
        innerColor={innerColor}
        cutoutColor="transparent"
      />
      <CornerBracketCap
        className="bottom-0 right-0 scale-[-1]"
        outerColor={outerColor}
        innerColor={innerColor}
        cutoutColor="transparent"
      />
    </div>
  );

  if (questUnlockInfo) {
    const cyanPalette = TOOLTIP_FRAME_PALETTES.cyan;
    const unlockTooltip = (
      <div
        ref={tooltipRef}
        role="tooltip"
        style={{
          top: `${coords.top}px`,
          left: `${coords.left}px`,
          opacity: coords.ready ? 1 : 0,
          filter: isDarkMode ? cyanPalette.dropShadowDark : cyanPalette.dropShadowLight,
        }}
        className="fixed z-[120] w-[360px] max-w-[calc(100vw-24px)] pointer-events-none transition-opacity duration-150"
      >
        <div
          className={`relative overflow-hidden p-[3px] ${
            isDarkMode ? 'bg-[#0E1824] text-slate-100' : 'bg-white text-slate-900'
          }`}
          style={{ clipPath: STEPPED_CORNER_CLIP_PATH }}
        >
          {renderSteppedFrameOverlay(cyanPalette.outerColor, cyanPalette.innerColor)}

          <div
            className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 text-[11px] ${
              isDarkMode ? 'bg-[#132232]/85 border-teal-400/15' : 'bg-sky-50/70 border-sky-200'
            }`}
          >
            <span className={`font-bold uppercase tracking-wider ${isDarkMode ? 'text-sky-400' : 'text-sky-700'}`}>
              Quest Unlock
            </span>
            <span className={`font-medium ${isDarkMode ? 'text-slate-300/80' : 'text-slate-500'}`}>
              {questUnlockInfo.unlockType}
            </span>
          </div>

          <div className="p-3.5 space-y-3">
            <div className="flex items-start gap-3.5">
              <BeveledIconSocket tone="cyan" isDarkMode={isDarkMode} sizeClassName="w-14 h-14">
                <FFXIVItemIcon
                  flush
                  icon={effectiveIcon}
                  name={item.name}
                  itemId={0}
                  sizeClassName="w-full h-full"
                  roundedClassName="rounded-none"
                  showHQBadge={false}
                />
              </BeveledIconSocket>
              <div className="min-w-0 flex-1">
                <h4 className={`font-bold text-[15px] leading-snug ${isDarkMode ? 'text-sky-200' : 'text-sky-900'}`}>
                  {questUnlockInfo.title}
                </h4>
                <p className={`text-xs mt-1 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  {questUnlockInfo.summary}
                </p>
              </div>
            </div>

            {questUnlockInfo.details.length > 0 && (
              <div
                className={`pt-2.5 border-t text-xs leading-relaxed ${dividerClass} ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {questUnlockInfo.details[0]}
              </div>
            )}
          </div>

          <div
            className={`px-3.5 py-2 border-t flex items-center justify-between gap-2 text-[11.5px] ${dividerClass} ${
              isDarkMode ? 'bg-[#132232]/80' : 'bg-slate-50/70'
            }`}
          >
            <span className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>
              {questUnlockInfo.badgeLabel}
            </span>
            <span className={`font-semibold ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
              Click for Unlock Details &rarr;
            </span>
          </div>
        </div>
      </div>
    );

    return createPortal(unlockTooltip, document.body);
  }

  const restrictionTags: Array<{ label: string; className: string }> = [];
  if (isUniqueItem) {
    restrictionTags.push({
      label: 'Unique',
      className: isDarkMode ? 'text-amber-400' : 'text-amber-700',
    });
  }
  if (isCollectableItem) {
    restrictionTags.push({
      label: 'Collectable',
      className: isDarkMode ? 'text-cyan-400' : 'text-cyan-700',
    });
  }
  if (isDesynthableItem) {
    restrictionTags.push({
      label: 'Desynthable',
      className: isDarkMode ? 'text-indigo-400' : 'text-indigo-700',
    });
  }
  if (classification.isUntradable) {
    restrictionTags.push({
      label: 'Untradable',
      className: isDarkMode ? 'text-rose-400' : 'text-rose-700',
    });
  } else {
    restrictionTags.push({
      label: 'Marketable',
      className: isDarkMode ? 'text-emerald-400' : 'text-emerald-700',
    });
  }

  const expansionPatchLabel = (() => {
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
    return `${displayExpansion}${displayPatch ? ` · ${displayPatch}` : ''}`;
  })();

  const formattedLocationLabel = storageLocationLabel
    ? `${storageLocationLabel}${
        slot.location !== 'retainer_equipped' && typeof slot.slotIndex === 'number'
          ? ` · #${String(slot.slotIndex + 1).padStart(3, '0')}`
          : ''
      }${slot.location === 'retainer_equipped' && slot.armorySlot ? ` · ${slot.armorySlot}` : ''}`
    : '';

  const showUsageIndicator =
    hasVisibleUsageIndicator(item.name, classification) &&
    !(
      consumableProfile?.buffType === 'Field Recovery' &&
      consumableProfile.effects.some((eff) => {
        const normAction = (classification.actionLabel || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const normEffect = (eff.value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        if (!normAction || !normEffect) return false;
        const actionWords = normAction.split(' ').filter((w) => w.length > 2);
        const matchedWords = actionWords.filter((w) => normEffect.includes(w.replace(/s$/, '')));
        return actionWords.length > 0 && matchedWords.length >= Math.min(3, actionWords.length);
      })
    );

  const tooltipContent = (
    <div
      ref={tooltipRef}
      role="tooltip"
      style={{
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        opacity: coords.ready ? 1 : 0,
        filter: isDarkMode ? framePalette.dropShadowDark : framePalette.dropShadowLight,
      }}
      className="fixed z-[120] w-[388px] max-w-[calc(100vw-24px)] pointer-events-none transition-opacity duration-150"
    >
      <div
        className={`relative overflow-hidden p-[3px] ${
          isDarkMode ? 'bg-[#0E1824] text-slate-100' : 'bg-white text-slate-900'
        }`}
        style={{ clipPath: STEPPED_CORNER_CLIP_PATH }}
      >
        {/* Stepped-Corner Double-Line Rarity Border */}
        {renderSteppedFrameOverlay(framePalette.outerColor, framePalette.innerColor)}

        {/* Top Restriction & Expansion Bar (Unboxed Inline Text) */}
        <div
          className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 ${
            isDarkMode ? 'bg-[#132232]/80 border-teal-400/15' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0 overflow-hidden text-[10px] font-bold uppercase tracking-wider">
            {restrictionTags.map((tag, idx) => (
              <React.Fragment key={tag.label}>
                {idx > 0 && (
                  <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                    ·
                  </span>
                )}
                <span className={tag.className}>{tag.label}</span>
              </React.Fragment>
            ))}
          </div>

          <span
            className={`text-[11px] font-medium flex-shrink-0 whitespace-nowrap ${
              isDarkMode ? 'text-slate-300/80' : 'text-slate-500'
            }`}
          >
            {expansionPatchLabel}
          </span>
        </div>

        {/* Main Tooltip Content */}
        <div className="p-3.5 space-y-3">
          {/* 72x72px Edge-to-Edge Icon Socket + Tight 3-Row Identity Header */}
          <div className="flex items-start gap-3.5">
            <BeveledIconSocket
              tone={beveledTone}
              isDarkMode={isDarkMode}
              isHQ={Boolean(slot.isHQ)}
              sizeClassName="w-[72px] h-[72px]"
            >
              <FFXIVItemIcon
                flush
                icon={effectiveIcon}
                name={item.name}
                itemId={effectiveItemId}
                category={classification.authenticCategory}
                gearSlot={slot.armorySlot}
                isHQ={slot.isHQ}
                showHQBadge={false}
                sizeClassName="w-full h-full"
                roundedClassName="rounded-none"
              />
            </BeveledIconSocket>

            <div className="min-w-0 flex-1 min-h-[72px] flex flex-col justify-between py-0.5">
              <h4 className={`font-bold text-[15px] leading-snug line-clamp-2 ${rarityInfo.textClass}`}>
                {item.name}
              </h4>

              <div className="flex items-center gap-1.5 flex-wrap text-xs leading-snug">
                {showIlvl && (
                  <>
                    <span className={`font-semibold tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-700'}`}>
                      iLvl {item.itemLevel}
                    </span>
                    <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                      ·
                    </span>
                  </>
                )}
                <span className={`font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  {classification.authenticCategory}
                </span>
              </div>

              {formattedLocationLabel && (
                <div
                  className={`flex items-center gap-1.5 text-xs font-medium ${
                    cleanRetainerName
                      ? isDarkMode
                        ? 'text-amber-400'
                        : 'text-amber-700'
                      : isDarkMode
                      ? 'text-emerald-400'
                      : 'text-emerald-700'
                  }`}
                >
                  {slot.location === 'equipped' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">{formattedLocationLabel}</span>
                </div>
              )}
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

            const cleanNote = cleanSegments.join(' · ');
            if (!cleanNote) return null;
            return (
              <div
                className={`text-xs flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg border ${
                  isDarkMode
                    ? 'bg-[#132232]/70 border-teal-400/15 text-cyan-200'
                    : 'bg-sky-50 border-sky-200 text-sky-900'
                }`}
              >
                <Tag className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isDarkMode ? 'text-cyan-400' : 'text-sky-600'}`} />
                <span className="break-words leading-snug">{cleanNote}</span>
              </div>
            );
          })()}

          {/* 1. MATERIA STAT ENHANCEMENT & MELDING PANEL */}
          {materiaProfile && (
            <div
              className={`rounded-xl border p-3 space-y-2 ${
                isDarkMode ? 'bg-[#132232] border-teal-400/15' : 'bg-slate-50 border-slate-200'
              }`}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300' : 'text-cyan-800'}`}>
                  Materia Attribute Bonus
                </span>
                <span className={`text-xs font-bold tabular-nums ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  {materiaProfile.formattedBonus}
                </span>
              </div>
              <div className={`grid grid-cols-2 gap-2 text-xs pt-2 border-t tabular-nums ${dividerClass}`}>
                <div>
                  <span className={`text-[10px] uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Req. Gear Level
                  </span>
                  <span className={isDarkMode ? 'text-slate-100 font-semibold' : 'text-slate-800 font-semibold'}>
                    ilvl {materiaProfile.minEquipIlvl}+
                  </span>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Retrieval Rate
                  </span>
                  <span className={isDarkMode ? 'text-sky-300 font-semibold' : 'text-sky-700 font-semibold'}>
                    {materiaProfile.retrievalRateText}
                  </span>
                </div>
              </div>
              <div className={`text-[11px] pt-2 border-t ${dividerClass} ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                <strong className={isDarkMode ? 'text-cyan-300' : 'text-cyan-800'}>Overmelding: </strong>
                {materiaProfile.overmeldRuleText}
              </div>
            </div>
          )}

          {/* 2. EQUIPMENT COMBAT / CRAFTING ATTRIBUTES & DEFENSE PANEL */}
          {gearProfile && (
            <div
              className={`rounded-xl border p-3 space-y-2.5 ${
                isDarkMode ? 'bg-[#132232] border-teal-400/15' : 'bg-slate-50 border-slate-200'
              }`}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {/* Slot · Lv + Equippable Classes */}
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider shrink-0 ${isDarkMode ? 'text-sky-300' : 'text-sky-900'}`}>
                  {gearProfile.isSoulCrystal
                    ? `${gearProfile.slotLabel} · ${gearProfile.roleLabel}`
                    : `${gearProfile.slotLabel} · Lv ${gearProfile.equipLevel}`}
                </span>
                <span className={`text-[11px] font-semibold truncate ${isDarkMode ? 'text-amber-300' : 'text-amber-800'}`}>
                  {gearProfile.classJobAbbrs}
                </span>
              </div>

              {/* Defense / Magic Defense OR Weapon Damage / Delay */}
              {!gearProfile.isSoulCrystal &&
                ((gearProfile.isWeapon && (gearProfile.physicalDamage || gearProfile.magicDamage)) ||
                  (gearProfile.isShield && gearProfile.blockStrength) ||
                  (!gearProfile.isWeapon &&
                    !gearProfile.isShield &&
                    ((gearProfile.defense ?? 0) > 0 || (gearProfile.magicDefense ?? 0) > 0))) && (
                  <div className={`pt-2 border-t grid grid-cols-2 gap-2 text-xs tabular-nums ${dividerClass}`}>
                    {gearProfile.isWeapon ? (
                      <>
                        <div>
                          <span className={`text-[10px] uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Physical / Magic Dmg
                          </span>
                          <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.physicalDamage ?? gearProfile.magicDamage}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className={`text-[10px] uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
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
                          <span className={`text-[10px] uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Block Strength / Rate
                          </span>
                          <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.blockStrength} / {gearProfile.blockRate}
                          </span>
                        </div>
                        {(gearProfile.defense ?? 0) > 0 || (gearProfile.magicDefense ?? 0) > 0 ? (
                          <div className="text-right">
                            <span className={`text-[10px] uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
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
                          <span className={`text-[10px] uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Defense
                          </span>
                          <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                            {gearProfile.defense ?? 0}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className={`text-[10px] uppercase block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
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
                    <span className={`truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {st.name}
                    </span>
                    <span
                      className={`font-bold shrink-0 tabular-nums ${
                        st.isPrimary
                          ? isDarkMode ? 'text-sky-400' : 'text-sky-700'
                          : isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                      }`}
                    >
                      +{st.value}
                    </span>
                  </div>
                );

                return (
                  <div
                    className={`pt-2 border-t grid grid-cols-2 divide-x text-xs ${dividerClass} ${
                      isDarkMode ? 'divide-teal-400/15' : 'divide-slate-200'
                    }`}
                  >
                    <div className="pr-3 space-y-1 min-w-0">
                      {leftColStats.map(renderStatRow)}
                    </div>
                    <div className="pl-3 space-y-1 min-w-0">
                      {rightColStats.map(renderStatRow)}
                    </div>
                  </div>
                );
              })()}

              {/* Materia Sockets Row */}
              {gearProfile.materiaSlots > 0 && (
                <div className={`pt-2 border-t flex items-center justify-between text-[11px] ${dividerClass}`}>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: gearProfile.materiaSlots }).map((_, i) => (
                        <span
                          key={i}
                          className="w-2.5 h-2.5 rounded-full border border-emerald-400 bg-emerald-500/20 inline-block"
                        />
                      ))}
                    </div>
                    <span className={isDarkMode ? 'text-slate-200 font-medium' : 'text-slate-700 font-medium'}>
                      {gearProfile.materiaSlots} Materia {gearProfile.materiaSlots === 1 ? 'Socket' : 'Sockets'}
                    </span>
                  </div>
                  <span className={gearProfile.canPentameld ? 'text-emerald-400 font-medium' : 'text-slate-400'}>
                    {gearProfile.canPentameld ? 'Pentameldable (5 Max)' : 'Adv. Melding Restricted'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 3. CONSUMABLE MEAL / POTION / MANUAL STAT BONUSES */}
          {consumableProfile && (
            <div
              className={`rounded-xl border p-3 space-y-2 ${
                isDarkMode ? 'bg-[#132232] border-teal-400/15' : 'bg-slate-50 border-slate-200'
              }`}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className={`font-bold uppercase tracking-wider ${isDarkMode ? 'text-emerald-400' : 'text-emerald-800'}`}>
                  {consumableProfile.buffType}
                </span>
                <span className={`font-semibold ${isDarkMode ? 'text-amber-300' : 'text-amber-800'}`}>
                  {consumableProfile.duration}
                </span>
              </div>
              <div className={`space-y-1 pt-2 border-t text-xs ${dividerClass}`}>
                {consumableProfile.effects.map((eff, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3">
                    <span className={`shrink-0 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{eff.label}</span>
                    <span className={`font-bold text-right ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{eff.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Single-Line Recommended Action */}
          {showUsageIndicator && (
            <div className="px-0.5">
              <ItemUsageIndicator
                itemName={item.name}
                classification={classification}
                isDarkMode={isDarkMode}
                variant="tooltip"
                accentTone={beveledTone}
              />
            </div>
          )}

          {/* Optional Compact Secondary Details (Recipes, Desynth, Barter, Quests) */}
          {(craftingSources.recipes.length > 0 ||
            Boolean(craftingSources.desynthInfo) ||
            Boolean(item.utility?.tradeIns && item.utility.tradeIns.length > 0) ||
            Boolean(item.utility?.quests && item.utility.quests.length > 0)) && (
            <div className={`pt-2.5 border-t space-y-2 ${dividerClass}`}>
              {craftingSources.recipes.length > 0 && (
                <div className="space-y-1.5">
                  <span className={`text-[10px] font-bold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Crafting Recipes ({craftingSources.recipes.length})
                  </span>
                  <div className={`divide-y ${isDarkMode ? 'divide-teal-400/15' : 'divide-slate-200'}`}>
                    {craftingSources.recipes.slice(0, 3).map((recipe, idx) => (
                      <div
                        key={idx}
                        className="py-1 first:pt-0 last:pb-0 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1 flex items-center gap-2">
                          <span className={`text-[11px] font-semibold shrink-0 ${isDarkMode ? 'text-amber-300' : 'text-amber-800'}`}>
                            {recipe.job} Lv{recipe.level}
                            {recipe.stars ? ` ${'★'.repeat(recipe.stars)}` : ''}
                          </span>
                          <span className={`font-medium truncate ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                            {recipe.recipeName}
                          </span>
                        </div>
                        <span
                          className={`font-bold text-xs flex-shrink-0 tabular-nums ${
                            isDarkMode ? 'text-amber-300' : 'text-amber-700'
                          }`}
                        >
                          {recipe.countNeeded}x
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {craftingSources.desynthInfo && (
                <div className="text-[11px] flex items-center gap-1.5">
                  <Wrench className="w-3 h-3 text-teal-400 flex-shrink-0" />
                  <span className={isDarkMode ? 'text-teal-300/90' : 'text-teal-700'}>
                    {craftingSources.desynthInfo}
                  </span>
                </div>
              )}

              {item.utility?.tradeIns && item.utility.tradeIns.length > 0 && (
                <div className="text-[11px] flex items-start gap-1.5">
                  <Store className="w-3.5 h-3.5 text-sky-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-sky-400">Barter: </span>
                    <span className={isDarkMode ? 'text-slate-200' : 'text-slate-700'}>
                      {item.utility.tradeIns[0].costsCount.toLocaleString()}
                      {item.utility.tradeIns[0].costCurrency ? ` ${item.utility.tradeIns[0].costCurrency}` : 'x'} →{' '}
                      {item.utility.tradeIns[0].rewardItem} ({item.utility.tradeIns[0].npc}, {item.utility.tradeIns[0].location})
                    </span>
                  </div>
                </div>
              )}

              {item.utility?.quests && item.utility.quests.length > 0 && (
                <div className="text-[11px] flex items-start gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-purple-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-purple-400">Quest: </span>
                    <span className={isDarkMode ? 'text-slate-200' : 'text-slate-700'}>
                      {item.utility.quests[0].questName}
                      {item.utility.quests[0].countNeeded ? ` (${item.utility.quests[0].countNeeded} needed)` : ''}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Safe to Discard Milestone Callout */}
          {safeDiscard.isSafe && (
            <div
              className={`pt-2 border-t text-xs flex items-center gap-1.5 ${dividerClass} ${
                isDarkMode ? 'text-emerald-400' : 'text-emerald-800'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span className="truncate font-medium">{safeDiscard.reason}</span>
            </div>
          )}
        </div>

        {/* Crisp Footer: Origin · NPC Valuation · Full Inspector */}
        <div
          className={`px-3.5 py-2.5 border-t flex items-center justify-between gap-2 text-[11.5px] ${dividerClass} ${
            isDarkMode ? 'bg-[#132232]/80' : 'bg-slate-50/70'
          }`}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
            <span
              className={`truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}
              title={craftingSources.acquisitionMethod}
            >
              Origin: {craftingSources.acquisitionMethod}
            </span>

            {rawVendorSellPrice > 0 ? (
              <>
                <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                  ·
                </span>
                <span
                  className={`whitespace-nowrap shrink-0 font-medium ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}
                  title={
                    effectiveQuantity > 1
                      ? `NPC Vendor: ${rawVendorSellPrice.toLocaleString()} Gil each (${totalNpcGil.toLocaleString()} Gil for stack of ${effectiveQuantity})`
                      : `NPC Vendor: ${rawVendorSellPrice.toLocaleString()} Gil`
                  }
                >
                  NPC: {rawVendorSellPrice.toLocaleString()} Gil{effectiveQuantity > 1 ? ' ea' : ''}
                </span>
              </>
            ) : isItemTradable ? (
              <>
                <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                  ·
                </span>
                <span className={`whitespace-nowrap shrink-0 font-medium ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  Marketable
                </span>
              </>
            ) : item.utility?.grandCompany?.sealValue ? (
              <>
                <span aria-hidden="true" className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
                  ·
                </span>
                <span className="text-emerald-400 font-medium whitespace-nowrap shrink-0">
                  {item.utility.grandCompany.sealValue.toLocaleString()} Seals
                </span>
              </>
            ) : null}
          </div>

          <span className={`text-[11px] font-semibold shrink-0 whitespace-nowrap ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
            Full Inspector &rarr;
          </span>
        </div>
      </div>
    </div>
  );

  return createPortal(tooltipContent, document.body);
};
