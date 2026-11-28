import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Shield,
  Sword,
  Sparkles,
  ChevronRight,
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
  ShoppingBag,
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
} from 'lucide-react';
import { LodestoneCharacter, GearItem, GearSlotKey, GearUpgradeOption, CharacterGearSet, InventorySlot, FFXIVItem } from '../types/ffxiv';
import { buildDynamicGearSetFromLodestone, getSlotMaxBiSItemLevel, inferGearItemLevel } from '../data/gearDatabase';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { formatJobName, resolveJobProfile } from '../utils/jobHelper';
import { resolveMateriaInfo } from '../utils/materiaHelper';
import { getItemLocations } from '../utils/locationHelper';
import {
  batchResolveItemsFromServer,
  batchResolveItemIconsAndIdsByName,
  getCachedItemIconAndIdByName,
  isGenericPlaceholderIcon,
  normalizeLookupItemName,
  ResolvedItemIconAndId,
} from '../services/ffxivApiService';
import { safeSetItem } from '../services/storageService';
import { StatVisualizer } from './StatVisualizer';
import { PortraitAuraCanvas } from './PortraitAuraCanvas';

interface CharacterGearViewProps {
  character: LodestoneCharacter;
  inventory?: InventorySlot[];
  isDarkMode: boolean;
  isActive?: boolean;
  onUpdateCharacter?: (updated: LodestoneCharacter) => void;
  onSelectItem?: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onNavigateToTab?: (tab: 'inventory' | 'relic_planner' | 'raid_gear' | 'encyclopedia' | 'analytics') => void;
  onOpenLodestoneSyncModal: () => void;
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

export const CharacterGearView: React.FC<CharacterGearViewProps> = ({
  character,
  inventory = [],
  isDarkMode,
  isActive = true,
  onUpdateCharacter,
  onSelectItem,
  onNavigateToTab,
  onOpenLodestoneSyncModal,
}) => {
  const [imageLoadFailed, setImageLoadFailed] = useState<boolean>(false);
  const portraitFrameRef = useRef<HTMLDivElement>(null);
  const [hoveredTooltip, setHoveredTooltip] = useState<{ slot: InventorySlot; rect: DOMRect } | null>(null);

  const activeGearSet: CharacterGearSet = useMemo(() => {
    return buildDynamicGearSetFromLodestone(character);
  }, [character]);

  const equippedGearNames = useMemo(() => {
    const names = new Set<string>();
    if (character?.equippedGear) {
      Object.values(character.equippedGear).forEach((gear) => {
        if (gear?.name) names.add(gear.name.trim().toLowerCase());
      });
    }
    return names;
  }, [character]);

  const getUpgradeOwnershipLabel = useMemo(() => {
    return (targetItemName: string): string | null => {
      const normalized = normalizeLookupItemName(targetItemName).toLowerCase();
      if (!normalized) return null;
      const locs = getItemLocations(inventory, 0, normalizeLookupItemName(targetItemName));
      if (locs.length > 0) {
        return locs.length > 1 ? `${locs[0].label} +${locs.length - 1}` : locs[0].label;
      }
      if (equippedGearNames.has(normalized)) {
        return 'Equipped';
      }
      return null;
    };
  }, [inventory, equippedGearNames]);

  // Automatically resolve any equipped gear that still has placeholder labels, missing icons, or unverified item levels
  useEffect(() => {
    const unresolvedIds: number[] = [];
    Object.values(activeGearSet.slots).forEach((item) => {
      if (item && item.slot !== 'soul_crystal') {
        const rawId = item.itemId || (typeof item.id === 'number' ? item.id : Number(String(item.id).replace(/^[^\d]*/, '')) || undefined);
        const rawSlotFromChar = character?.equippedGear?.[item.slot];
        const hasStale710 = rawSlotFromChar?.itemLevel === 710 && !item.name.toLowerCase().includes('archeo kingdom');
        if (rawId && rawId > 0 && (item.name.startsWith('Item #') || !item.icon || item.icon.includes('020000/020001.png') || item.itemLevel <= 1 || hasStale710)) {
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
              if (
                currentSlot.name !== remote.name ||
                currentSlot.itemLevel !== nextIlvl ||
                !currentSlot.icon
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

  // Active hovered or selected gear slot for detail & upgrade suggestions
  const [activeSlotKey, setActiveSlotKey] = useState<GearSlotKey>('body');
  const [pinnedSlotKey, setPinnedSlotKey] = useState<GearSlotKey | null>('body');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState<boolean>(false);
  const [hoveredStatKey, setHoveredStatKey] = useState<string | null>(null);
  const [resolvedUpgradeMeta, setResolvedUpgradeMeta] = useState<Record<string, ResolvedItemIconAndId>>({});

  // Reset UI selection, portrait fallback, and tooltips cleanly whenever active character changes
  useEffect(() => {
    setImageLoadFailed(false);
    setHoveredTooltip(null);
    const availableKeys = Object.keys(activeGearSet.slots) as GearSlotKey[];
    if (availableKeys.length > 0 && !activeGearSet.slots[pinnedSlotKey || activeSlotKey]) {
      const firstKey = availableKeys.includes('body') ? 'body' : availableKeys[0];
      setPinnedSlotKey(firstKey);
      setActiveSlotKey(firstKey);
    }
  }, [character.id, character.name, character.server]);

  // Dismiss hover tooltip on scroll or resize
  useEffect(() => {
    if (!hoveredTooltip) return;
    const clearHover = () => setHoveredTooltip(null);
    window.addEventListener('scroll', clearHover, true);
    window.addEventListener('resize', clearHover);
    return () => {
      window.removeEventListener('scroll', clearHover, true);
      window.removeEventListener('resize', clearHover);
    };
  }, [hoveredTooltip]);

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
    const ffxivItem: FFXIVItem = invMatch?.item
      ? {
          ...invMatch.item,
          icon: gear.icon || invMatch.item.icon,
          itemLevel: gear.itemLevel || invMatch.item.itemLevel,
          equipLevel: gear.equipLevel ?? invMatch.item.equipLevel,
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
      purposeNote: gear.sourceSummary || `Equipped ${gear.slotLabel || gear.slot.replace('_', ' ')}`,
      lastUpdated: character.lastSynced || new Date().toISOString(),
    };
    return { item: ffxivItem, slot: invSlot };
  };

  const buildUpgradeInspectPayload = (upgrade: GearUpgradeOption, slotKey: GearSlotKey): { item: FFXIVItem; slot: InventorySlot } => {
    const targetNorm = normalizeLookupItemName(upgrade.targetItemName).toLowerCase();
    const invMatch = inventory.find(
      (s) => normalizeLookupItemName(s.item?.name || '').toLowerCase() === targetNorm
    );
    const cachedOrBatchMeta =
      resolvedUpgradeMeta[targetNorm] || getCachedItemIconAndIdByName(upgrade.targetItemName);

    const tierLower = (upgrade.tierCategory || '').toLowerCase();
    const isCraftedUpgrade =
      tierLower.includes('crafted') ||
      /\(hq\)\s*$/i.test(upgrade.targetItemName || '') ||
      Boolean(upgrade.whereToGet.marketCost);
    const isTomestoneOrRaidUpgrade = !isCraftedUpgrade;
    const isHQUpgrade = Boolean(/\s*\(hq\)\s*$/i.test(upgrade.targetItemName || '') || isCraftedUpgrade);

    const statSummary = upgrade.statGains.map((sg) => `+${sg.gain} ${sg.statName}`).join(', ');
    const whereSummary = [
      upgrade.whereToGet.method,
      upgrade.whereToGet.npcName ? `${upgrade.whereToGet.npcName} (${upgrade.whereToGet.location})` : upgrade.whereToGet.location,
      upgrade.whereToGet.currencyCost || upgrade.whereToGet.marketCost,
    ]
      .filter(Boolean)
      .join(' • ');

    const upgradeSourceOrigin = upgrade.whereToGet.npcName
      ? `${upgrade.whereToGet.npcName} — ${upgrade.whereToGet.location}`
      : upgrade.whereToGet.location;
    const upgradeDescription = `${upgrade.tierCategory} upgrade (${statSummary || `ilvl ${upgrade.targetItemLevel}`}). ${whereSummary}`.trim();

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

    const ffxivItem: FFXIVItem = baseItem
      ? {
          ...baseItem,
          id: resolvedId,
          icon: resolvedIcon,
          itemLevel: upgrade.targetItemLevel || baseItem.itemLevel,
          canBeHQ: isCraftedUpgrade || baseItem.canBeHQ,
          description: baseItem.description || upgradeDescription,
          utility: {
            ...baseItem.utility,
            verdict: 'bis_gear',
            verdictLabel: upgrade.tierCategory,
            verdictReason: whereSummary || baseItem.utility?.verdictReason || upgrade.tierCategory,
            sourceOrigin: upgradeSourceOrigin || baseItem.utility?.sourceOrigin,
            isUntradable: isTomestoneOrRaidUpgrade,
            expansion: baseItem.utility?.expansion || 'Dawntrail',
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
          equipLevel: activeJobLevel || 100,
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
            expansion: 'Dawntrail',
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
      purposeNote: `${upgrade.tierCategory} • ${whereSummary}`,
      lastUpdated: new Date().toISOString(),
    };
    return { item: ffxivItem, slot: invSlot };
  };

  // Currently focused item
  const focusedSlot = pinnedSlotKey || activeSlotKey;
  const currentItem: GearItem | null = activeGearSet.slots[focusedSlot] || Object.values(activeGearSet.slots)[0] || null;

  // Batch pre-resolve icons and item IDs for the active gear slot's upgrade suggestions
  useEffect(() => {
    const upgrades = currentItem?.upgrades || [];
    if (upgrades.length === 0) return;

    const namesToResolve = upgrades
      .map((u) => u.targetItemName)
      .filter((n): n is string => Boolean(n && n.trim()));
    if (namesToResolve.length === 0) return;

    const immediate: Record<string, ResolvedItemIconAndId> = {};
    for (const rawName of namesToResolve) {
      const cached = getCachedItemIconAndIdByName(rawName);
      if (cached) {
        immediate[normalizeLookupItemName(rawName).toLowerCase()] = cached;
      }
    }
    if (Object.keys(immediate).length > 0) {
      setResolvedUpgradeMeta((prev) => ({ ...prev, ...immediate }));
    }

    let active = true;
    batchResolveItemIconsAndIdsByName(namesToResolve).then((resolvedMap) => {
      if (!active || !resolvedMap || Object.keys(resolvedMap).length === 0) return;
      setResolvedUpgradeMeta((prev) => ({ ...prev, ...resolvedMap }));
    });

    return () => {
      active = false;
    };
  }, [currentItem?.id, currentItem?.slot, currentItem?.upgrades]);

  const handleSlotHover = (slotKey: GearSlotKey, gear: GearItem, rect?: DOMRect) => {
    setActiveSlotKey(slotKey);
    if (rect) {
      const payload = buildGearInspectPayload(gear);
      setHoveredTooltip({ slot: payload.slot, rect });
    }
  };

  const handleSlotClick = (slotKey: GearSlotKey) => {
    setPinnedSlotKey(slotKey);
    setActiveSlotKey(slotKey);
  };

  // Milestone / BiS progression calculation (790 for Gear, 795 for Weapons)
  const maxPatchIL = 790;
  const currentAvgIL = activeGearSet.averageItemLevel || 0;
  const currentSlotBiSCap = currentItem ? getSlotMaxBiSItemLevel(currentItem.slot) : 790;
  const isCurrentItemBiS = Boolean(currentItem && currentItem.itemLevel >= currentSlotBiSCap);
  const rawCharJobLevel = Number(character.activeJob?.level);
  const rawSetJobLevel = Number(activeGearSet.level);
  const activeJobLevel =
    Number.isFinite(rawCharJobLevel) && rawCharJobLevel > 0
      ? Math.floor(rawCharJobLevel)
      : Number.isFinite(rawSetJobLevel) && rawSetJobLevel > 0
      ? Math.floor(rawSetJobLevel)
      : 0;
  const hasSyncedCharacter = Boolean(character.name && character.name.trim().length > 0);
  const hasEquippedSlots = Object.keys(activeGearSet.slots).length > 0;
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
          labelClass: 'text-purple-400 group-hover:text-purple-300',
          valueClass: 'text-purple-300 drop-shadow-[0_0_6px_rgba(168,85,247,0.7)]',
          barClass: 'bg-purple-400 w-4/5 shadow-[0_0_6px_rgba(168,85,247,0.8)]',
          vizColor: '#a855f7',
        },
        {
          key: 'craftsmanship',
          label: 'Craftsmanship',
          value: hud.craftsmanship ?? 5280,
          labelClass: 'text-cyan-400 group-hover:text-cyan-300',
          valueClass: 'text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]',
          barClass: 'bg-cyan-400 w-4/5 shadow-[0_0_6px_rgba(34,211,238,0.8)]',
          vizColor: '#22d3ee',
        },
        {
          key: 'control',
          label: 'Control',
          value: hud.control ?? 4960,
          labelClass: 'text-amber-400 group-hover:text-amber-300',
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
          labelClass: 'text-emerald-400 group-hover:text-emerald-300',
          valueClass: 'text-emerald-300 drop-shadow-[0_0_6px_rgba(52,211,153,0.7)]',
          barClass: 'bg-emerald-400 w-4/5 shadow-[0_0_6px_rgba(52,211,153,0.8)]',
          vizColor: '#34d399',
        },
        {
          key: 'gathering',
          label: 'Gathering',
          value: hud.gathering ?? 4850,
          labelClass: 'text-cyan-400 group-hover:text-cyan-300',
          valueClass: 'text-cyan-200 drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]',
          barClass: 'bg-cyan-400 w-4/5 shadow-[0_0_6px_rgba(34,211,238,0.8)]',
          vizColor: '#22d3ee',
        },
        {
          key: 'perception',
          label: 'Perception',
          value: hud.perception ?? 4720,
          labelClass: 'text-amber-400 group-hover:text-amber-300',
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
      labelClass: 'text-slate-400 group-hover:text-cyan-300 transition-colors',
      valueClass: 'text-white',
      barClass: 'bg-cyan-400 w-full shadow-[0_0_6px_rgba(34,211,238,0.8)]',
      vizColor: '#22d3ee',
    };

    const primaryCard = {
      key: 'primary',
      label: primaryStat.label,
      value: primaryStat.value,
      labelClass: 'text-slate-400 group-hover:text-cyan-300 transition-colors',
      valueClass: 'text-cyan-200',
      barClass: 'bg-cyan-400 w-4/5 shadow-[0_0_6px_rgba(34,211,238,0.8)]',
      vizColor: '#22d3ee',
    };

    const vitCard = {
      key: 'vit',
      label: 'VIT',
      value: hud.vit,
      labelClass: 'text-slate-400 group-hover:text-emerald-300 transition-colors',
      valueClass: 'text-emerald-300',
      barClass: 'bg-emerald-400 w-4/5 shadow-[0_0_6px_rgba(52,211,153,0.8)]',
      vizColor: '#34d399',
    };

    const critCard = {
      key: 'crit',
      label: 'Crit',
      value: hud.crit,
      labelClass: 'text-cyan-400',
      valueClass: 'text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]',
      barClass: 'bg-cyan-400 w-2/3 shadow-[0_0_6px_rgba(34,211,238,0.8)]',
      vizColor: '#22d3ee',
    };

    const directHitCard = {
      key: 'directHit',
      label: 'Direct Hit',
      value: hud.directHit,
      labelClass: 'text-sky-400',
      valueClass: 'text-sky-300 drop-shadow-[0_0_6px_rgba(56,189,248,0.7)]',
      barClass: 'bg-sky-400 w-1/2 shadow-[0_0_6px_rgba(56,189,248,0.8)]',
      vizColor: '#38bdf8',
    };

    const detCard = {
      key: 'det',
      label: 'Det',
      value: hud.det,
      labelClass: 'text-pink-400',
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
          labelClass: 'text-indigo-400',
          valueClass: 'text-indigo-300 drop-shadow-[0_0_6px_rgba(129,140,248,0.7)]',
          barClass: 'bg-indigo-400 w-1/2 shadow-[0_0_6px_rgba(129,140,248,0.8)]',
          vizColor: '#818cf8',
        },
        {
          key: 'spellSpeed',
          label: 'Spell Speed',
          value: hud.spellSpeed || 820,
          labelClass: 'text-amber-400',
          valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]',
          barClass: 'bg-amber-400 w-1/2 shadow-[0_0_6px_rgba(245,158,11,0.8)]',
          vizColor: '#f59e0b',
        },
      ];
    }

    const seventhCard =
      cat === 'tank'
        ? {
            key: 'tenacity',
            label: 'Tenacity',
            value: hud.tenacity || 1420,
            labelClass: 'text-amber-400',
            valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]',
            barClass: 'bg-amber-400 w-1/2 shadow-[0_0_6px_rgba(245,158,11,0.8)]',
            vizColor: '#f59e0b',
          }
        : cat === 'caster'
        ? {
            key: 'spellSpeed',
            label: 'Spell Speed',
            value: hud.spellSpeed || 820,
            labelClass: 'text-amber-400',
            valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]',
            barClass: 'bg-amber-400 w-1/2 shadow-[0_0_6px_rgba(245,158,11,0.8)]',
            vizColor: '#f59e0b',
          }
        : {
            key: 'skillSpeed',
            label: 'Skill Speed',
            value: hud.skillSpeed || 648,
            labelClass: 'text-amber-400',
            valueClass: 'text-amber-200 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]',
            barClass: 'bg-amber-400 w-1/2 shadow-[0_0_6px_rgba(245,158,11,0.8)]',
            vizColor: '#f59e0b',
          };

    return [hpCard, primaryCard, vitCard, critCard, directHitCard, detCard, seventhCard];
  }, [activeGearSet.statsHud, resolvedJobProfile.statCategory]);

  return (
    <div
      id="character-gear-screen"
      className="relative min-h-[calc(100vh-8rem)] w-full overflow-hidden flex flex-col justify-between bg-transparent text-slate-100 select-none font-sans"
    >
      {/* Background Atmosphere Subtle Vignette */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-gradient-to-t from-[#06080D] via-transparent to-[#06080D]/60" />
      </div>

      {/* Full-Stage Ambient Ember & Dual-Tone Cyan-to-Amber Perimeter Canvas */}
      <PortraitAuraCanvas portraitRef={portraitFrameRef} borderRadius={16} isActive={isActive} />

      {/* Main Interactive Stage */}
      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-2 sm:px-6 py-3 flex flex-col items-center justify-between">
        
        {/* Character Title, Guild/FC, Name & Job Headline */}
        <div className="text-center my-1">
          {/* Free Company Name in Yellow Gold font */}
          {(character.freeCompany || character.companyTag) && (
            <div className="flex items-center justify-center gap-2 flex-wrap mb-0.5">
              <span className="text-xs font-bold tracking-widest uppercase text-amber-400 drop-shadow-[0_1px_8px_rgba(251,191,36,0.35)]">
                « {character.freeCompany || character.companyTag} »
              </span>
            </div>
          )}

          {/* Character Main Name */}
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.03em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] flex items-center justify-center">
            <span>{hasSyncedCharacter ? (character.name || activeGearSet.characterName) : 'No Character Synced'}</span>
          </h1>

          {character.title && (
            <p className="text-[11px] font-medium text-slate-400 mt-0.5">
              {character.title}
            </p>
          )}

          {/* Current Job, Avg ilvl & Server/DataCenter Headline */}
          {hasSyncedCharacter ? (
            <div className="flex items-center justify-center flex-wrap gap-2 text-xs sm:text-sm font-medium text-cyan-300/90 tracking-wide mt-1.5 drop-shadow">
              {(character.activeJob?.name || activeGearSet.job) && (
                <span className="px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-cyan-200 font-semibold shadow-[0_0_10px_rgba(34,211,238,0.2)]">
                  {activeJobLevel > 0 ? `Level ${activeJobLevel} ` : ''}
                  {formatJobName(character.activeJob?.name || activeGearSet.job)}
                </span>
              )}
              {currentAvgIL > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-amber-950/70 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold shadow-[0_0_10px_rgba(245,158,11,0.2)]">
                  Avg ilvl {currentAvgIL}
                </span>
              )}
              {(character.server || activeGearSet.server) && (
                <>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-300 font-medium">
                    {character.server || activeGearSet.server}
                    {(character.datacenter || activeGearSet.datacenter)
                      ? ` (${character.datacenter || activeGearSet.datacenter})`
                      : ''}
                  </span>
                </>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400 mt-1.5">
              Connect via Dalamud or search the Lodestone to view equipped gear and job-specific upgrade paths.
            </p>
          )}
        </div>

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
        <div className="relative w-full max-w-6xl flex-1 md:min-h-[450px] flex flex-col md:flex-row items-center justify-center gap-4 md:gap-0 my-2">

          {/* Portrait + Pedestal Wrapper */}
          <div className="relative flex items-center justify-center shrink-0">
            {/* Ambient Glowing Pedestal & Atmospheric Floor Platform Aura */}
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[300px] sm:w-[460px] h-32 sm:h-44 pointer-events-none flex items-center justify-center z-0">
              <div className="absolute inset-0 rounded-[100%] bg-gradient-to-t from-cyan-500/40 via-fuchsia-600/30 to-transparent blur-3xl animate-pulse-glow" />
              <div className="w-60 sm:w-[360px] h-20 sm:h-28 rounded-[100%] bg-gradient-to-r from-cyan-400/50 via-purple-400/45 to-pink-500/45 blur-2xl animate-pulse shadow-[0_0_50px_rgba(236,72,153,0.4)]" />
              <div className="w-40 sm:w-60 h-8 sm:h-12 rounded-[100%] bg-cyan-300/30 blur-lg" />
            </div>

            {/* Hero Character Visual / Authentic Lodestone Portrait with Rounded Glass Mask & Front Border */}
            <div className="relative z-10 h-[310px] sm:h-[380px] md:h-[410px] aspect-[640/873] flex items-center justify-center group">
              <div className="absolute -inset-10 bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.55)_0%,rgba(168,85,247,0.45)_35%,rgba(34,211,238,0.5)_65%,transparent_80%)] rounded-full blur-3xl pointer-events-none animate-spin-slow" />
              <div className="absolute -inset-6 bg-[conic-gradient(from_0deg,rgba(34,211,238,0.55),rgba(168,85,247,0.6),rgba(244,114,182,0.65),rgba(59,130,246,0.5),rgba(34,211,238,0.55))] rounded-full blur-2xl pointer-events-none animate-spin-slow-reverse" />
              <div className="absolute inset-0 bg-gradient-to-t from-cyan-400/60 via-fuchsia-500/50 to-indigo-500/40 rounded-full blur-xl pointer-events-none animate-pulse-glow" />

              {/* Masked Character Container with Rounded Edges & Outer Dual-Tone Bloom */}
              <div
                ref={portraitFrameRef}
                className="relative w-full h-full rounded-2xl overflow-hidden ring-1 ring-sky-400/50 shadow-[0_-4px_24px_rgba(56,189,248,0.28),0_6px_28px_rgba(245,158,11,0.35),0_4px_30px_rgba(0,0,0,0.85)] transition-shadow duration-300 bg-[#080C16]"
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
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-gradient-to-b from-[#0D1322] to-[#070A12]">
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

                <div className="absolute bottom-0 inset-x-0 h-10 bg-gradient-to-t from-[#080C16]/70 to-transparent pointer-events-none z-10" />
                <div className="absolute inset-0 rounded-2xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)] pointer-events-none z-20" />
              </div>
            </div>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1 md:mt-0 md:contents">
          {/* LEFT COLUMN: Main Hand Weapon & Left-Side Armor (Main Hand, Head, Body, Hands, Legs, Feet) */}
          <div className="flex flex-col gap-2 sm:gap-2.5 z-20 w-full md:w-[31%] lg:w-[33%] xl:max-w-[360px] md:absolute md:left-2 md:top-1/2 md:-translate-y-1/2">
            
            {(['main_hand', 'off_hand', 'head', 'body', 'hands', 'legs', 'feet'] as GearSlotKey[]).map((sk) => {
              const slotItem = activeGearSet.slots[sk];
              if (!slotItem) return null;
              return (
                <GearCalloutCard
                  key={sk}
                  item={slotItem}
                  slotKey={sk}
                  isPinned={pinnedSlotKey === sk}
                  isActive={activeSlotKey === sk}
                  align="left"
                  onHover={(rect) => handleSlotHover(sk, slotItem, rect)}
                  onLeave={() => setHoveredTooltip(null)}
                  onClick={() => handleSlotClick(sk)}
                />
              );
            })}
          </div>

          {/* RIGHT COLUMN: Soul Crystal & Accessories (Soul Crystal, Ears, Neck, Wrists, Right Ring, Left Ring) */}
          <div className="flex flex-col gap-2 sm:gap-2.5 z-20 w-full md:w-[31%] lg:w-[33%] xl:max-w-[360px] items-stretch md:items-end md:absolute md:right-2 md:top-1/2 md:-translate-y-1/2">
            
            {activeGearSet.slots.soul_crystal ? (
              <GearCalloutCard
                item={activeGearSet.slots.soul_crystal}
                slotKey="soul_crystal"
                jobLevel={activeJobLevel}
                isPinned={pinnedSlotKey === 'soul_crystal'}
                isActive={activeSlotKey === 'soul_crystal'}
                align="right"
                onHover={(rect) => handleSlotHover('soul_crystal', activeGearSet.slots.soul_crystal!, rect)}
                onLeave={() => setHoveredTooltip(null)}
                onClick={() => handleSlotClick('soul_crystal')}
              />
            ) : (
              <div className="h-10 sm:h-12" />
            )}

            {(['ears', 'neck', 'wrists', 'right_ring', 'left_ring'] as GearSlotKey[]).map((sk) => {
              const slotItem = activeGearSet.slots[sk];
              if (!slotItem) return null;
              return (
                <GearCalloutCard
                  key={sk}
                  item={slotItem}
                  slotKey={sk}
                  isPinned={pinnedSlotKey === sk}
                  isActive={activeSlotKey === sk}
                  align="right"
                  onHover={(rect) => handleSlotHover(sk, slotItem, rect)}
                  onLeave={() => setHoveredTooltip(null)}
                  onClick={() => handleSlotClick(sk)}
                />
              );
            })}
          </div>
          </div>
        </div>
        )}

        {/* Hovered / Pinned Item Upgrade Panel (Bottom Overlay Drawer) */}
        {currentItem && (
          <div className="relative z-30 w-full max-w-4xl bg-[#0C111D]/95 backdrop-blur-xl border border-cyan-500/40 rounded-xl p-3 sm:p-4 shadow-[0_8px_32px_rgba(0,0,0,0.8)] my-1.5">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-cyan-950/60 pb-3">
              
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
                className={`flex items-start gap-3 min-w-0 flex-1 ${onSelectItem ? 'cursor-pointer group rounded-lg p-1 -m-1 hover:bg-cyan-950/25 transition-colors' : ''}`}
                title={onSelectItem ? `Click to inspect ${currentItem.name}` : undefined}
              >
                <div className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div className="relative w-12 h-12 rounded-lg bg-[#0A0D15] border border-cyan-500/50 group-hover:border-cyan-300 p-1 flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.3)] transition-colors">
                    <FFXIVItemIcon
                      icon={currentItem.icon}
                      name={currentItem.name}
                      itemId={currentItem.itemId || (typeof currentItem.id === 'number' ? currentItem.id : Number(String(currentItem.id).replace(/^[^\d]*/, '')) || undefined)}
                      isHQ={currentItem.isHQ}
                      className="w-full h-full object-contain"
                      sizeClassName="w-10 h-10"
                      showHQBadge={currentItem.isHQ}
                    />
                  </div>
                  {currentItem.slot !== 'soul_crystal' && currentItem.itemLevel > 1 && (
                    <span className="px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-400/60 text-[10px] font-mono text-cyan-300 font-bold whitespace-nowrap">
                      ilvl {currentItem.itemLevel}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-white group-hover:text-cyan-200 transition-colors break-words">
                      {currentItem.name}
                    </h3>
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 font-mono">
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
                    
                    {/* Melded Gems visual pills OR Job Stone indicator */}
                    {currentItem.slot === 'soul_crystal' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300">
                        <Sparkles className="w-2.5 h-2.5 text-cyan-400" />
                        Class Specialization
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5 bg-[#090D17] border border-cyan-900/60 px-2 py-0.5 rounded-md max-w-full">
                        <span className="text-[10px] text-cyan-300 font-semibold">Materia:</span>
                        {(currentItem.meldedMateria && currentItem.meldedMateria.length > 0) ? (
                          (currentItem.meldedMateria || []).map((m, mIdx) => {
                            const resolved = resolveMateriaInfo(m);
                            const val = resolved?.value ?? m.value ?? 54;
                            const statName = resolved?.stat || m.stat || 'Substat';
                            const statAbbr = resolved?.statAbbr || (m.stat || m.name || 'MELD').slice(0, 4);
                            const style = resolved?.colorClass || getMateriaColor(statName);
                            return (
                              <span
                                key={mIdx}
                                className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${style.bg}/20 border ${style.border} ${style.text} ${style.glow}`}
                                title={`${resolved?.name || m.name || 'Materia'}: +${val} ${statName}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${style.bg} animate-pulse`} />
                                +{val} {statAbbr}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono italic">Ready to meld</span>
                        )}
                        {Array.from({ length: Math.max(0, (currentItem.materiaSlots || 2) - (currentItem.meldedMateria?.length || 0)) }).map((_, eIdx) => (
                          <span
                            key={eIdx}
                            className="w-3.5 h-3.5 rounded-full border border-dashed border-cyan-700/60 flex items-center justify-center text-[8px] text-cyan-400 font-bold"
                            title="Open Materia Socket"
                          >
                            +
                          </span>
                        ))}
                      </div>
                    )}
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
                ) : (currentItem.upgrades || []).length > 0 ? (
                  <button
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all cursor-pointer"
                  >
                    <TrendingUp className="w-4 h-4" />
                    <span>View Upgrade Paths ({(currentItem.upgrades || []).length})</span>
                  </button>
                ) : isCurrentItemBiS ? (
                  <button
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-slate-800/80 border border-slate-700 text-slate-300 hover:bg-slate-700/80 transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Peak Item Status (ilvl {currentSlotBiSCap})</span>
                  </button>
                ) : (
                  <button
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-slate-800/80 border border-amber-500/40 text-amber-300 hover:bg-slate-700/80 transition-all cursor-pointer"
                  >
                    <TrendingUp className="w-4 h-4 text-amber-400" />
                    <span>Upgradable to ilvl {currentSlotBiSCap}</span>
                  </button>
                )}

              </div>
            </div>

            {/* Quick Upgrade Recommendations Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-3 mt-2.5">
              {currentItem.slot === 'soul_crystal' ? (
                <>
                  {/* Card 1: Specialization */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-cyan-500/30 hover:border-cyan-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group min-w-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          Job Specialization
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                          Level 30+
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words">
                        {currentItem.name}
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono font-semibold">
                          Job Discipline
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 font-mono font-semibold">
                          Lv. 100 Dawntrail
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-cyan-300 flex items-start gap-1 font-mono min-w-0">
                      <CheckCircle2 className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                      <span className="break-words">Permanent Key Soul Stone</span>
                    </div>
                  </div>

                  {/* Card 2: Actions & Gauge */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-indigo-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group min-w-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                          Action Traits
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-indigo-950 border border-indigo-500/40 text-indigo-300">
                          Gauge Active
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-indigo-200 break-words">
                        Job Gauge & Action Pool
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 font-mono font-semibold">
                          Burst Actions
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono font-semibold">
                          Role Actions
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                      <Sparkles className="w-3 h-3 text-indigo-400 flex-shrink-0 mt-0.5" />
                      <span className="break-words">Zero ilvl / No Upgrades Needed</span>
                    </div>
                  </div>

                  {/* Card 3: Mastery Guide */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-amber-500/30 hover:border-amber-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group min-w-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5C358]">
                          Job Mastery
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-500/40 text-amber-300">
                          BiS Enabler
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-amber-200 break-words">
                        {activeGearSet.job} Master Discipline
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950/60 border border-amber-500/30 text-amber-300 font-mono font-semibold">
                          High-End Duty Ready
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-[#E5C358] flex items-start gap-1 font-semibold min-w-0">
                      <Sparkles className="w-3 h-3 text-amber-400 flex-shrink-0 mt-0.5" />
                      <span className="break-words">View {activeGearSet.job} Details &rarr;</span>
                    </div>
                  </div>
                </>
              ) : (currentItem.upgrades || []).length === 0 ? (
                <>
                  {/* Peak Gear: Card 1 */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-emerald-500/30 hover:border-emerald-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group min-w-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          {isCurrentItemBiS ? 'Peak Tier Achieved' : `Current Tier (Max ilvl ${currentSlotBiSCap})`}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300">
                          ilvl {currentItem.itemLevel}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-emerald-200 break-words">
                        {currentItem.name}
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold">
                          {isCurrentItemBiS ? 'Best-in-Slot' : `Tier ilvl ${currentItem.itemLevel} / ${currentSlotBiSCap}`}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono font-semibold">
                          {currentItem.rarity === 'relic' ? 'Relic Weapon' : 'Active Gear'}
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-emerald-300 flex items-start gap-1 font-mono min-w-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span className="break-words">{isCurrentItemBiS ? `Optimal Progression Tier (ilvl ${currentSlotBiSCap})` : `Upgradable to ilvl ${currentSlotBiSCap} BiS`}</span>
                    </div>
                  </div>

                  {/* Peak Gear: Card 2 */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group min-w-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          Materia Status
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                          {`${currentItem.meldedMateria?.length || 0}/${currentItem.materiaSlots || (currentItem.meldedMateria?.length ? Math.max(currentItem.meldedMateria.length, 2) : 2)} Melded`}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words">
                        {currentItem.meldedMateria && currentItem.meldedMateria.length > 0
                          ? currentItem.meldedMateria.map((m) => {
                              const r = resolveMateriaInfo(m);
                              return `+${r?.value ?? m.value ?? 54} ${r?.statAbbr || 'Stat'}`;
                            }).join(', ')
                          : 'Open Sockets Available'}
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        {currentItem.meldedMateria && currentItem.meldedMateria.length > 0 ? (
                          currentItem.meldedMateria.slice(0, 2).map((m, idx) => {
                            const r = resolveMateriaInfo(m);
                            return (
                              <span key={idx} className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono font-semibold">
                                +{r?.value ?? m.value ?? 54} {r?.statAbbr || r?.stat || 'Stat'}
                              </span>
                            );
                          })
                        ) : (
                          <>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono font-semibold">
                              Ready to Meld
                            </span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-400 font-mono font-semibold">
                              {currentItem.materiaSlots || 2} Open Sockets
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                      <Sparkles className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                      <span className="break-words">{currentItem.meldedMateria?.length ? 'Melded Stat Boosts Active' : 'Materia Melds Available'}</span>
                    </div>
                  </div>

                  {/* Peak Gear: Card 3 */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-slate-500 transition-all cursor-pointer flex flex-col justify-between shadow-sm group min-w-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Next Major Tier
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300">
                          Upcoming Patch
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-slate-200 break-words">
                        Future Raid & Crafted Sets
                      </h4>
                      <div className="flex flex-wrap gap-1.5 my-1">
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono font-semibold">
                          Savage Tier
                        </span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono font-semibold">
                          Augmented
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-start gap-1 font-mono min-w-0">
                      <Compass className="w-3 h-3 text-slate-400 flex-shrink-0 mt-0.5" />
                      <span className="break-words">Check back for new patch releases</span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Upgrade Card 1: Primary Upgrade */}
                  <div
                    onClick={() => {
                      setHoveredTooltip(null);
                      if (onSelectItem) {
                        const payload = buildUpgradeInspectPayload(currentItem.upgrades[0], currentItem.slot);
                        onSelectItem(payload.item, payload.slot);
                      } else {
                        setIsUpgradeModalOpen(true);
                      }
                    }}
                    onMouseEnter={(e) => {
                      const payload = buildUpgradeInspectPayload(currentItem.upgrades[0], currentItem.slot);
                      setHoveredTooltip({ slot: payload.slot, rect: e.currentTarget.getBoundingClientRect() });
                    }}
                    onMouseLeave={() => setHoveredTooltip(null)}
                    className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/80 transition-all cursor-pointer group shadow-sm hover:shadow-[0_0_12px_rgba(34,211,238,0.2)] flex flex-col justify-between min-w-0"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          {currentItem.upgrades[0].tierCategory}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                          ilvl {currentItem.upgrades[0].targetItemLevel}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words">
                          {currentItem.upgrades[0].targetItemName}
                        </h4>
                        {(() => {
                          const ownedLabel = getUpgradeOwnershipLabel(currentItem.upgrades[0].targetItemName);
                          return ownedLabel ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300">
                              <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                              Owned · {ownedLabel}
                            </span>
                          ) : null;
                        })()}
                      </div>

                      {/* Stat Gains Preview */}
                      <div className="flex flex-wrap gap-1.5 my-1">
                        {currentItem.upgrades[0].statGains.map((sg, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                          >
                            +{sg.gain} {sg.statName}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Where to get */}
                    <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                      <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                      <span className="break-words">{currentItem.upgrades[0].whereToGet.location}</span>
                    </div>
                  </div>

                  {/* Card 2: Upgrade 2 OR Materia Optimization */}
                  {currentItem.upgrades[1] ? (
                    <div
                      onClick={() => {
                        setHoveredTooltip(null);
                        if (onSelectItem) {
                          const payload = buildUpgradeInspectPayload(currentItem.upgrades[1], currentItem.slot);
                          onSelectItem(payload.item, payload.slot);
                        } else {
                          setIsUpgradeModalOpen(true);
                        }
                      }}
                      onMouseEnter={(e) => {
                        const payload = buildUpgradeInspectPayload(currentItem.upgrades[1], currentItem.slot);
                        setHoveredTooltip({ slot: payload.slot, rect: e.currentTarget.getBoundingClientRect() });
                      }}
                      onMouseLeave={() => setHoveredTooltip(null)}
                      className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/80 transition-all cursor-pointer group shadow-sm hover:shadow-[0_0_12px_rgba(34,211,238,0.2)] flex flex-col justify-between min-w-0"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                            {currentItem.upgrades[1].tierCategory}
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                            ilvl {currentItem.upgrades[1].targetItemLevel}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words">
                            {currentItem.upgrades[1].targetItemName}
                          </h4>
                          {(() => {
                            const ownedLabel = getUpgradeOwnershipLabel(currentItem.upgrades[1].targetItemName);
                            return ownedLabel ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300">
                                <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                Owned · {ownedLabel}
                              </span>
                            ) : null;
                          })()}
                        </div>

                        <div className="flex flex-wrap gap-1.5 my-1">
                          {currentItem.upgrades[1].statGains.map((sg, sIdx) => (
                            <span
                              key={sIdx}
                              className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                            >
                              +{sg.gain} {sg.statName}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                        <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                        <span className="break-words">{currentItem.upgrades[1].whereToGet.location}</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-emerald-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group min-w-0"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            Materia Optimization
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300">
                            {`${currentItem.meldedMateria?.length || 0}/${currentItem.materiaSlots || (currentItem.meldedMateria?.length ? Math.max(currentItem.meldedMateria.length, 2) : 2)} Melded`}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-white group-hover:text-emerald-200 break-words">
                          Grade XI / XII Overmeld
                        </h4>
                        <div className="flex flex-wrap gap-1.5 my-1">
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono font-semibold">
                            +54 Crit Hit (XII)
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 font-mono font-semibold">
                            +54 Direct Hit (XII)
                          </span>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                        <Sparkles className="w-3 h-3 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span className="break-words">Maximize secondary substat caps</span>
                      </div>
                    </div>
                  )}

                  {/* Card 3: Upgrade 3 OR Acquisition Vendor */}
                  {currentItem.upgrades[2] ? (
                    <div
                      onClick={() => {
                        setHoveredTooltip(null);
                        if (onSelectItem) {
                          const payload = buildUpgradeInspectPayload(currentItem.upgrades[2], currentItem.slot);
                          onSelectItem(payload.item, payload.slot);
                        } else {
                          setIsUpgradeModalOpen(true);
                        }
                      }}
                      onMouseEnter={(e) => {
                        const payload = buildUpgradeInspectPayload(currentItem.upgrades[2], currentItem.slot);
                        setHoveredTooltip({ slot: payload.slot, rect: e.currentTarget.getBoundingClientRect() });
                      }}
                      onMouseLeave={() => setHoveredTooltip(null)}
                      className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-cyan-400/80 transition-all cursor-pointer group shadow-sm hover:shadow-[0_0_12px_rgba(34,211,238,0.2)] flex flex-col justify-between min-w-0"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                            {currentItem.upgrades[2].tierCategory}
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                            ilvl {currentItem.upgrades[2].targetItemLevel}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words">
                            {currentItem.upgrades[2].targetItemName}
                          </h4>
                          {(() => {
                            const ownedLabel = getUpgradeOwnershipLabel(currentItem.upgrades[2].targetItemName);
                            return ownedLabel ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300">
                                <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                Owned · {ownedLabel}
                              </span>
                            ) : null;
                          })()}
                        </div>

                        <div className="flex flex-wrap gap-1.5 my-1">
                          {currentItem.upgrades[2].statGains.map((sg, sIdx) => (
                            <span
                              key={sIdx}
                              className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                            >
                              +{sg.gain} {sg.statName}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                        <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                        <span className="break-words">{currentItem.upgrades[2].whereToGet.location}</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className="min-h-[96px] h-auto p-2.5 rounded-lg bg-[#0E1524]/90 border border-slate-700/60 hover:border-amber-400/70 transition-all cursor-pointer flex flex-col justify-between shadow-sm group min-w-0"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5C358]">
                            Exchange Route
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-500/40 text-amber-300">
                            Vendor
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-white group-hover:text-amber-200 break-words">
                          {currentItem.upgrades[0]?.whereToGet.method || 'Allagan Tomestone / Raid'}
                        </h4>
                        <div className="flex flex-wrap gap-1.5 my-1">
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950/60 border border-amber-500/30 text-amber-300 font-mono font-semibold">
                            Tokens & Tomestones
                          </span>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                        <Compass className="w-3 h-3 text-amber-400 flex-shrink-0 mt-0.5" />
                        <span className="break-words">{currentItem.upgrades[0]?.whereToGet.location || 'Solution Nine (X:8.7, Y:13.4)'}</span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Bottom HUD: Stats Attributes Bar with Glowing Meters */}
        {hasSyncedCharacter && hasEquippedSlots && (
        <div
          id="gear-stats-hud"
          className="relative z-20 w-full max-w-4xl bg-[#090D16]/90 backdrop-blur-md border border-cyan-900/50 rounded-xl px-4 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.8)] mt-1"
        >
          <div
            className={
              statCards.length === 3
                ? 'grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 text-center max-w-xl mx-auto'
                : 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3 text-center'
            }
          >
            {statCards.map((stat, idx) => (
              <div
                key={stat.key}
                onMouseEnter={() => setHoveredStatKey(stat.key)}
                onMouseLeave={() => setHoveredStatKey(null)}
                className="group flex flex-col items-center cursor-default"
              >
                <span className={`text-[10px] uppercase font-bold ${stat.labelClass}`}>
                  {stat.label}
                </span>
                <span className={`text-xs sm:text-sm font-bold font-mono ${stat.valueClass}`}>
                  {stat.value.toLocaleString()}
                </span>
                <div className="w-full h-1 bg-slate-800 rounded-full mt-1 overflow-hidden">
                  <div className={`h-full rounded-full ${stat.barClass}`} />
                </div>
                <div className="w-full mt-1 opacity-60 group-hover:opacity-100 transition-opacity duration-200">
                  <StatVisualizer
                    color={stat.vizColor}
                    isHovered={hoveredStatKey === stat.key}
                    isActive={isActive}
                    seed={idx + 1}
                  />
                </div>
              </div>
            ))}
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
          <div
            className="relative w-full max-w-2xl bg-[#0E1422] border border-cyan-500/50 rounded-2xl p-6 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col app-no-drag"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            
            {/* Modal Header */}
            <div className="flex items-start sm:items-center justify-between gap-3 pb-4 border-b border-cyan-950/80">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-12 h-12 rounded-xl bg-[#090D16] border border-cyan-400/60 p-1 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(34,211,238,0.3)]">
                  <img
                    src={currentItem.icon}
                    alt={currentItem.name}
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base sm:text-lg font-bold text-white break-words">
                    Upgrade Suggestions for {currentItem.name}
                  </h3>
                  <p className="text-xs text-cyan-300/80 break-words">
                    Current Item Level: <strong>ilvl {currentItem.itemLevel}</strong> • {currentItem.slotLabel} Slot
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsUpgradeModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Upgrade Options List */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
              {(currentItem.upgrades || []).length === 0 ? (
                <div className="p-8 text-center bg-[#121A2C]/60 rounded-xl border border-slate-800">
                  <Sparkles className="w-8 h-8 text-cyan-400 mx-auto mb-2 opacity-80" />
                  <h4 className="text-sm font-bold text-white mb-1">No Upgrade Paths Required</h4>
                  <p className="text-xs text-slate-400">
                    This item is either a unique Job Soul Stone or already at peak tier for this leveling bracket.
                  </p>
                </div>
              ) : (
                (currentItem.upgrades || []).map((upgrade, index) => (
                  <div
                    key={index}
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
                    className={`p-4 rounded-xl bg-[#121A2C] border border-cyan-500/30 hover:border-cyan-400 transition-all shadow-md ${onSelectItem ? 'cursor-pointer' : ''}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                        <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-cyan-950 border border-cyan-400 text-cyan-300 shrink-0 whitespace-nowrap">
                          {upgrade.tierCategory}
                        </span>
                        <h4 className="font-bold text-white text-sm sm:text-base break-words">
                          {upgrade.targetItemName}
                        </h4>
                        {(() => {
                          const ownedLabel = getUpgradeOwnershipLabel(upgrade.targetItemName);
                          return ownedLabel ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 shrink-0">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              Owned · {ownedLabel}
                            </span>
                          ) : null;
                        })()}
                      </div>

                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-950/80 border border-blue-400 text-blue-300 shrink-0 whitespace-nowrap">
                        ilvl {upgrade.targetItemLevel}
                      </span>
                    </div>

                    {/* Stat Gains */}
                    <div className="flex flex-wrap gap-2 my-2">
                      {upgrade.statGains.map((sg, sIdx) => (
                        <span
                          key={sIdx}
                          className="text-xs px-2 py-0.5 rounded-md bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-mono font-semibold"
                        >
                          +{sg.gain} {sg.statName}
                        </span>
                      ))}
                    </div>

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

                      {upgrade.whereToGet.marketCost && (
                        <div className="flex items-center gap-1.5 text-emerald-300">
                          <ShoppingBag className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span>
                            Market Board Value: <strong>{upgrade.whereToGet.marketCost}</strong>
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
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-3 border-t border-cyan-950 flex justify-end">
              <button
                onClick={() => setIsUpgradeModalOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors"
              >
                Done
              </button>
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

// Reusable Gear Callout Card Component with Glowing Materia Socket Orbs & Paperdoll Tooltip
interface GearCalloutCardProps {
  item: GearItem;
  slotKey: GearSlotKey;
  jobLevel?: number;
  isPinned: boolean;
  isActive: boolean;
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
  item,
  slotKey,
  jobLevel = 100,
  isPinned,
  isActive,
  align,
  compact = false,
  hasGameTag = false,
  onHover,
  onLeave,
  onClick,
}) => {
  const isHighlighted = isPinned || isActive;
  const slotDisplayName = SLOT_LABEL_MAP[slotKey] || item.slotLabel || slotKey;

  // Compute Materia Socket Visuals
  const totalSlots = item.materiaSlots || (item.meldedMateria ? item.meldedMateria.length : 0);
  const meldedList = item.meldedMateria || [];

  return (
    <div
      onMouseEnter={(e) => onHover(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={onLeave}
      onClick={onClick}
      className={`group relative flex items-center gap-2 sm:gap-2.5 transition-all duration-200 cursor-pointer min-w-0 ${
        align === 'right' ? 'flex-row md:flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Item Icon Box + ilvl beneath */}
      <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
        <div
          className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl p-1 flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
            isHighlighted
              ? 'bg-[#0B111F] border-2 border-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.7)] scale-105'
              : 'bg-[#0A0E18]/90 border border-cyan-900/60 group-hover:border-cyan-400/80 group-hover:scale-102'
          }`}
        >
          <FFXIVItemIcon
            icon={item.icon}
            name={item.name}
            itemId={item.itemId || (typeof item.id === 'number' ? item.id : Number(String(item.id).replace(/^[^\d]*/, '')) || undefined)}
            isHQ={item.isHQ}
            className="w-full h-full object-contain"
            sizeClassName="w-8 h-8 sm:w-9 sm:h-9"
            showHQBadge={item.isHQ}
          />
          {/* Glowing Indicator for available upgrades */}
          {item.upgrades && item.upgrades.length > 0 && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#07090E] shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          )}
        </div>
        {item.itemLevel > 1 && slotKey !== 'soul_crystal' && (
          <span className="text-[8px] sm:text-[9px] font-mono font-bold text-amber-300 whitespace-nowrap leading-none">
            ilvl {item.itemLevel}
          </span>
        )}
      </div>

      {/* Info Callout Box */}
      <div
        className={`rounded-xl px-2.5 py-1 sm:py-1.5 transition-all duration-200 backdrop-blur-md min-w-0 flex-1 md:flex-initial ${
          isHighlighted
            ? 'bg-[#0C1220]/95 border border-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.4)]'
            : 'bg-[#090D17]/85 border border-slate-800/80 group-hover:border-cyan-700/80'
        } ${align === 'right' ? 'text-left md:text-right' : 'text-left'}`}
      >
        <div className={`flex items-center gap-1.5 ${align === 'right' ? 'justify-start md:justify-end' : 'justify-start'}`}>
          <span className="text-[8px] sm:text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-cyan-950/90 text-cyan-300 border border-cyan-800/60 font-mono tracking-wider">
            {slotDisplayName}
          </span>
        </div>

        <h4 className="text-[11px] sm:text-xs font-bold text-white group-hover:text-cyan-200 leading-tight break-words mt-0.5">
          {item.name}
        </h4>

        {!compact && slotKey === 'soul_crystal' && (
          <p className="text-[10px] sm:text-[11px] text-cyan-300/90 font-mono mt-0.5 leading-tight break-words">
            {`Soul Crystal • Lv ${jobLevel}`}
          </p>
        )}
      </div>
    </div>
  );
};
