import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  CheckCircle2,
  Gem,
  PawPrint,
  Shield,
  Music,
  Layers,
  Footprints,
  Glasses,
  PackageCheck,
  Loader2,
  MapPin,
  Swords,
  Castle,
  Skull,
  Mountain,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronsUpDown,
} from 'lucide-react';
import { FFXIVItem, InventorySlot, ItemCategory, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import {
  CompendiumCollectibleCategory,
  CompendiumDutyLootTable,
  CompendiumDutySummary,
  CompendiumDutyType,
  CompendiumExpansion,
  CompendiumGearDrop,
  CompendiumGearRole,
  CompendiumRareDrop,
  OwnedItemLocation,
} from '../types/compendium';
import { COMPENDIUM_DUTIES, COMPENDIUM_ROLES } from '../data/compendiumCatalog';
import {
  buildOwnedItemLookup,
  buildSyncedCollectibleUnlockSet,
  computeDutyProgress,
  findOwnedLocation,
  isCollectibleUnlockedInSet,
  isCompendiumEntryUnobtainable,
} from '../utils/compendiumTracker';
import { getRetiredItemInfo } from '../utils/itemClassificationHelper';
import {
  getCachedCategoryCollectiblesSync,
  getCachedCompendiumCatalogSync,
  getCachedDutyLootSync,
  isCompendiumCacheHydratedSync,
  loadAllCachedDutyLoot,
  loadCachedCompendiumCatalog,
  saveCachedCompendiumCatalog,
  saveCachedDutyLoot,
  saveCachedDutyLootBatch,
  setCachedCategoryCollectibles,
} from '../utils/compendiumDb';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { useCardGridViewMode, TwoWayViewMode } from '../contexts/ViewDensityContext';
import { ViewDensitySwitcher } from './ViewDensitySwitcher';
import { scanExTrialTotems, ScannedExTrialTotem } from '../utils/completionistProgressManager';
import { getLocationBadgeStyle } from '../utils/locationHelper';
import { resolveItemIconAndIdByName } from '../services/ffxivApiService';
import { ThemedSelect } from './ThemedSelect';
import { PageHeader } from './PageHeader';

interface CompendiumViewProps {
  inventory?: InventorySlot[];
  character?: LodestoneCharacter;
  syncedUnlocks?: SyncedCharacterUnlocks;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  isDarkMode: boolean;
}

type CompendiumSubTab = 'by_duty' | 'by_category';

const EXPANSION_ORDER: CompendiumExpansion[] = [
  'Dawntrail',
  'Endwalker',
  'Shadowbringers',
  'Stormblood',
  'Heavensward',
  'A Realm Reborn',
];

const EXPANSION_PATCH_RANGE: Record<CompendiumExpansion, string> = {
  Dawntrail: 'Patch 7.0 – 7.5',
  Endwalker: 'Patch 6.0 – 6.5',
  Shadowbringers: 'Patch 5.0 – 5.5',
  Stormblood: 'Patch 4.0 – 4.5',
  Heavensward: 'Patch 3.0 – 3.5',
  'A Realm Reborn': 'Patch 2.0 – 2.5',
};

const DUTY_TYPE_ORDER: CompendiumDutyType[] = [
  'dungeons',
  'trials',
  'raids',
  'field_operations',
];

const DUTY_TYPE_LABELS: Record<CompendiumDutyType, string> = {
  dungeons: 'Dungeons',
  trials: 'Trials',
  raids: 'Alliance Raids',
  field_operations: 'Field Operations',
};

const COLLECTIBLE_CATEGORIES: CompendiumCollectibleCategory[] = [
  'Mounts',
  'Minions',
  'Orchestrion Rolls',
  'Triple Triad Cards',
  'Fashion Accessories',
];

const ROLE_ACCENT_CLASS: Record<CompendiumGearRole, string> = {
  Fending: 'text-sky-300 border-sky-500/35 bg-sky-500/10',
  Maiming: 'text-rose-300 border-rose-500/35 bg-rose-500/10',
  Striking: 'text-amber-300 border-amber-500/35 bg-amber-500/10',
  Scouting: 'text-teal-300 border-teal-500/35 bg-teal-500/10',
  Aiming: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
  Casting: 'text-purple-300 border-purple-500/35 bg-purple-500/10',
  Healing: 'text-lime-300 border-lime-500/35 bg-lime-500/10',
};

function getDutyTypeIcon(dutyType: CompendiumDutyType) {
  switch (dutyType) {
    case 'dungeons':
      return Castle;
    case 'trials':
      return Swords;
    case 'raids':
      return Skull;
    case 'field_operations':
      return Mountain;
  }
}

function getCategoryIcon(category: CompendiumCollectibleCategory) {
  switch (category) {
    case 'Mounts':
      return Footprints;
    case 'Minions':
      return PawPrint;
    case 'Orchestrion Rolls':
      return Music;
    case 'Triple Triad Cards':
      return Layers;
    case 'Fashion Accessories':
      return Glasses;
  }
}

function mapCollectibleToItemCategory(category?: CompendiumCollectibleCategory): ItemCategory {
  if (category === 'Orchestrion Rolls') return 'Music & Orchestrion';
  if (category === 'Mounts' || category === 'Minions' || category === 'Triple Triad Cards') {
    return 'Miscellany & Salvage';
  }
  return 'Gear & Glamour';
}

function getDefaultPatchForExpansion(expansion: CompendiumExpansion): string {
  switch (expansion) {
    case 'Dawntrail':
      return '7.0';
    case 'Endwalker':
      return '6.0';
    case 'Shadowbringers':
      return '5.0';
    case 'Stormblood':
      return '4.0';
    case 'Heavensward':
      return '3.0';
    case 'A Realm Reborn':
    default:
      return '2.0';
  }
}

const COMPENDIUM_ICON_CACHE_KEY = 'ffxiv_compendium_xivapi_icons_v1';
const MAX_CACHED_ICON_ENTRIES = 1200;
const COLLECTIBLES_BATCH_SIZE = 60;

interface ResolvedIconEntry {
  id?: number;
  icon: string;
  ts?: number;
}

function isUsableXivapiIconUrl(url: string | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed.includes('020000/020001.png') ||
    trimmed.includes('020000/020801.png') ||
    trimmed.includes('020000/020501.png') ||
    trimmed.includes('026000/026168.png') ||
    trimmed.includes('065000/065089.png') ||
    trimmed.includes('065000/065088.png') ||
    trimmed.includes('21203') ||
    trimmed.includes('files/icons/item/26880.png') ||
    trimmed.includes('/060000/') ||
    trimmed.includes('/061000/') ||
    trimmed.includes('/062000/') ||
    trimmed.includes('/063000/') ||
    trimmed.includes('/064000/')
  ) {
    return false;
  }
  return true;
}

function loadCompendiumIconCache(): Record<string, ResolvedIconEntry> {
  try {
    const raw = localStorage.getItem(COMPENDIUM_ICON_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, ResolvedIconEntry> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, any>)) {
      if (v && typeof v === 'object' && isUsableXivapiIconUrl(v.icon)) {
        result[k.toLowerCase()] = {
          id: typeof v.id === 'number' && v.id > 0 ? v.id : undefined,
          icon: v.icon,
          ts: typeof v.ts === 'number' ? v.ts : undefined,
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

function saveCompendiumIconCache(cache: Record<string, ResolvedIconEntry>): void {
  try {
    const entries = Object.entries(cache);
    let trimmed = cache;
    if (entries.length > MAX_CACHED_ICON_ENTRIES) {
      entries.sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0));
      trimmed = Object.fromEntries(entries.slice(0, MAX_CACHED_ICON_ENTRIES - 200));
    }
    localStorage.setItem(COMPENDIUM_ICON_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

const COLLECTIBLE_NAME_ALIASES: Record<string, string[]> = {
  'rose-colored glasses': ['Rose-colored Spectacles', 'The Faces We Wear - Rose-colored Spectacles'],
  'shishioji whistle': ['Shishioji Flute'],
  'black-bordered spectacles': ['False Classic Spectacles', 'False Oval Spectacles'],
  'quetzalcoatl whistle': ['Spectral Statice Whistle', 'Quaqua Horn'],
};

function buildLookupCandidates(name: string, slot?: string): string[] {
  const clean = name.trim();
  if (!clean) return [];
  const aliases = COLLECTIBLE_NAME_ALIASES[clean.toLowerCase()] || [];
  if (slot !== 'Coffer' && !/\bcoffer\b/i.test(clean)) {
    return Array.from(new Set([clean, ...aliases]));
  }
  // Strip role suffix like "(Fending)" because XIVAPI coffer items use "(IL xxx)"
  const withoutRole = clean
    .replace(/\s*\((Fending|Maiming|Striking|Scouting|Aiming|Casting|Healing)\)\s*$/i, '')
    .trim();
  const candidates = [withoutRole, ...aliases];
  if (/accessory coffer/i.test(withoutRole)) {
    const prefix = withoutRole.replace(/\s*accessory coffer/i, '').trim();
    candidates.push(`${prefix} Ring Coffer`, `${prefix} Earring Coffer`, `${prefix} Ring of Fending`);
  } else if (/(body|armor|gear|chest) coffer/i.test(withoutRole)) {
    const prefix = withoutRole.replace(/\s*(body|armor|gear|chest) coffer/i, '').trim();
    candidates.push(
      `${prefix} Chest Coffer`,
      `${prefix} Weapon Coffer`,
      `${prefix} Cuirass of Fending`,
      `${prefix} Mail of Fending`,
      `${prefix} Coat of Fending`
    );
  } else if (/weapon coffer/i.test(withoutRole)) {
    const prefix = withoutRole.replace(/\s*weapon coffer/i, '').trim();
    candidates.push(`${prefix} Weapon Coffer`, `${prefix} Sword`, `${prefix} Blade`);
  }
  return Array.from(new Set(candidates.filter((c) => c.length >= 2)));
}

const TRAILING_GEAR_SLOT_WORDS = new Set([
  'helm', 'hat', 'cap', 'hood', 'mask', 'visor', 'beret', 'circlet', 'coronet', 'headgear',
  'hairpin', 'crown', 'eyepatch', 'monocle', 'spectacles', 'barbut', 'sallet', 'kabuto', 'serpus',
  'armet', 'burgonet', 'celata', 'elmo', 'calot', 'bonnet', 'chapeau', 'coif', 'cowl', 'goggles',
  'scope', 'eyeglasses', 'blinder', 'halfmask', 'headband', 'hachigane', 'hachimaki', 'mengu',
  'tiara', 'tricorne', 'turban', 'ushanka', 'wimple', 'bandana', 'klobuk', 'petasos', 'sandogasa',
  'plunder',
  'coat', 'armor', 'armour', 'cuirass', 'mail', 'jacket', 'tunic', 'chiton', 'robe', 'gown',
  'shirt', 'top', 'surcoat', 'doublet', 'haori', 'tabard', 'cyclas', 'vest', 'poncho',
  'chestpiece', 'chestwrap', 'brigandine', 'hauberk', 'haubergeon', 'jerkin', 'bliaud', 'acton',
  'dalmatica', 'hara-ate', 'togi', 'dogi', 'joi', 'corselet', 'gambison', 'greatcoat',
  'vestments', 'breastplate', 'alb', 'bolero', 'casaque', 'chasuble', 'cloak', 'cape', 'dolman',
  'fur', 'gilet', 'harness', 'halfrobe', 'justaucorps', 'koromo', 'longcoat', 'lorica', 'mantle',
  'pelt', 'shroud', 'toga',
  'gloves', 'gauntlets', 'vambraces', 'armguards', 'mitts', 'halfgloves', 'grips', 'wristguards',
  'bracelets', 'bracelet', 'wristlet', 'wristlets', 'bracers', 'kote', 'sleeves', 'armlets',
  'armwraps', 'clawtips', 'fingerwraps', 'ringbands', 'tekko', 'yugake', 'wristwraps',
  'wristband', 'wristbands', 'wristdress', 'wristgloves', 'gantai',
  'trousers', 'hose', 'brais', 'chausses', 'breeches', 'pantaloons', 'sarouel', 'kecks', 'slops',
  'skirt', 'culottes', 'tassets', 'kilt', 'hakama', 'subligar', 'loincloth', 'bottoms', 'chaps',
  'cuisses', 'flanchard', 'gaskin', 'gaskins', 'haidate', 'halfslops', 'kohakama', 'longkilt',
  'smalls', 'tights', 'tsutsu-hakama',
  'boots', 'greaves', 'sollerets', 'shoes', 'sandals', 'sabatons', 'moccasins', 'leggings',
  'thigboots', 'thighboots', 'highboots', 'jackboots', 'crakows', 'caligae', 'babouches',
  'duckbills', 'espadrilles', 'gaiters', 'kyahan', 'pattens', 'pigaches', 'poleyns', 'poulaines',
  'pumps', 'sune-ate', 'zori',
  'earring', 'earrings', 'choker', 'necklace', 'gorget', 'ribbon', 'ribbons', 'collar', 'ring',
  'amulet', 'band', 'bangle', 'bangles', 'chaplets', 'cuffs', 'neckband', 'scarf', 'armillae',
  'sword', 'falchion', 'shamshir', 'longsword', 'broadsword', 'scimitar', 'blade', 'shield',
  'scutum', 'buckler', 'targe', 'axe', 'battleaxe', 'labrys', 'bardiche', 'greatsword',
  'claymore', 'guillotine', 'bill', 'gunblade', 'bayonet', 'manatrigger', 'faussar', 'spear',
  'lance', 'halberd', 'partisan', 'partizan', 'trident', 'fork', 'scythe', 'sickle', 'zaghnal', 'naigama', 'fists',
  'claws', 'knuckles', 'baghnakhs', 'tonfa', 'patas', 'sainti', 'katana', 'tachi', 'odachi',
  'daggers', 'knives', 'kunai', 'cleavers', 'dzi', 'twinfangs', 'bow', 'longbow', 'shortbow', 'greatbow',
  'pistol', 'musketoon', 'arquebus', 'revolver', 'handgonne', 'culverin', 'chakrams', 'glaives',
  'tathlums', 'quoits', 'rod', 'staff', 'wand', 'cane', 'crook', 'scepter', 'grimoire', 'index',
  'codex', 'rapier', 'foil', 'brush', 'paintbrush', 'wings', 'globe', 'planisphere',
  'astrometer', 'torquetum', 'pendulums', 'nouliths', 'milpreves', 'syrinxi', 'hanbo',
]);

const MULTI_WORD_TRAILING_SLOTS = new Set([
  'star globe',
  'round brush',
  'flat brush',
  'filbert brush',
  'war axe',
  'war quoits',
  'war scythe',
  'ear cuffs',
  'pot helm',
  'kite shield',
  'temple chain',
  'face guard',
  'leg guards',
  'leg wraps',
  'head wrap',
  'field dressing',
  'chain hose',
  'celestial gloves',
]);

const KNOWN_ZERO_DROP_DUTY_CIDS = new Set<number>([
  20001, // The Bowl of Embers
  20002, // The Navel
  20003, // The Howling Eye
  20019, // A Relic Reborn: the Chimera
  20020, // A Relic Reborn: the Hydra
  20029, // The Chrysalis
  20035, // The Singularity Reactor
  20053, // The Great Hunt
  20082, // The Porta Decumana
  64013, // Shinryu's Domain (Unreal)
  20102, // The Windward Wilds
  20104, // The Ageless Necropolis
  20106, // Hell on Rails
  20108, // The Unmaking
]);

function deriveCleanGearSetLabel(
  itemName: string,
  role: string,
  existingDropSource?: string,
  dutyName?: string
): string {
  const raw = (existingDropSource || '').trim();
  const shouldRederiveFromItem =
    !raw ||
    /xivapi matched duty item level/i.test(raw) ||
    /^boss chest/i.test(raw) ||
    /^dungeon boss/i.test(raw) ||
    /^boss coffer/i.test(raw) ||
    /\s+set$/i.test(raw);

  if (!shouldRederiveFromItem) {
    return raw;
  }

  const cleanName = String(itemName || '').trim();
  if (!cleanName) {
    return dutyName ? `${dutyName} ${role} Set` : `${role} Set`;
  }
  if (/\bof Naught$/i.test(cleanName)) {
    return `Unmaking ${role} Set`;
  }
  if (/\bof the Forgiven$/i.test(cleanName)) {
    return `Forgiven ${role} Set`;
  }
  if (/^(Book of the Doomed|Word of the Rail)$/i.test(cleanName)) {
    return `Runaway ${role} Set`;
  }
  if (/^(Book of Chivalry|Word of the Knighthood)$/i.test(cleanName)) {
    return `Queensknight ${role} Set`;
  }
  if (/coffer\b/i.test(cleanName)) {
    const base = cleanName
      .replace(/\s*\((Fending|Maiming|Striking|Scouting|Aiming|Casting|Healing)\)\s*$/i, '')
      .replace(/\s*\(IL\s*\d+\)\s*$/i, '')
      .replace(
        /\s*(Weapon|Armor|Gear|Body|Chest|Head|Hands|Legs|Feet|Accessory|Earring|Necklace|Bracelet|Ring)\s*Coffer$/i,
        ''
      )
      .trim();
    return base ? `${base} ${role} Coffer` : `${role} Coffer`;
  }

  const stem = cleanName
    .replace(/\s+of\s+(Fending|Maiming|Striking|Scouting|Aiming|Casting|Healing|Slaying)$/i, '')
    .trim();

  const slotOfMatch = stem.match(
    /^(?:Helm|Crown|Hat|Cap|Hood|Mask|Visor|Beret|Circlet|Coronet|Headgear|Tricorne|Eyepatch|Barbut|Sallet|Armet|Armor|Armour|Coat|Cuirass|Breastplate|Mail|Hauberk|Tunic|Surcoat|Vest|Jacket|Robe|Gown|Gauntlets|Gloves|Armguards|Vambraces|Sleeves|Breeches|Trousers|Braies|Brais|Chausses|Loincloth|Greaves|Sabatons|Boots|Shoes|Sandals|Earrings|Earring|Necklace|Choker|Bracelet|Bracelets|Bangle|Armillae|Ring|Axe|Labrys|Blade|Greatsword|Sword|Shield|Buckler|Fists|Claws|Spear|Lance|Halberd|Partisan|Partizan|War Scythe|Scythe|Naigama|Bow|Longbow|Greatbow|Gun|Musketoon|Staff|Rod|Wand|Cane|Grimoire|Codex|Index|Daggers|Cleavers|Knives|Katana|Gunblade|Rapier|Brush|Glaives|Chakrams|Quoits|Van|Gaze|Beak|Wile|Will|Pain|Abandon|Lift|Tail|Blood|Honor|Spine|Plumes|Embrace|Star Globe|Planisphere|Astrometer|Torquetum|Nouliths|Pendulums)\s+of\s+(?:the\s+)?(.+)$/i
  );
  if (slotOfMatch && slotOfMatch[1] && slotOfMatch[1].trim().length >= 2) {
    return `${slotOfMatch[1].trim()} ${role} Set`;
  }

  const words = stem.split(/\s+/);
  while (words.length > 1) {
    const last = words[words.length - 1].toLowerCase();
    const lastTwo = words.length >= 2 ? `${words[words.length - 2].toLowerCase()} ${last}` : '';
    if (MULTI_WORD_TRAILING_SLOTS.has(lastTwo)) {
      words.pop();
      words.pop();
    } else if (TRAILING_GEAR_SLOT_WORDS.has(last)) {
      words.pop();
    } else {
      break;
    }
  }
  const prefix = words.join(' ').trim();
  if (!prefix || prefix.length < 2) {
    return dutyName ? `${dutyName} ${role} Set` : `${role} Set`;
  }
  return `${prefix} ${role} Set`;
}

interface CompendiumDropRowProps {
  name: string;
  itemId?: number;
  directIcon?: string;
  subtitle: string;
  badgeText: string;
  badgeClassName?: string;
  itemLevel?: number;
  collectibleCategory?: CompendiumCollectibleCategory;
  gearSlot?: string;
  expansion: CompendiumExpansion;
  patch?: string;
  unobtainable?: boolean;
  retiredPatch?: string;
  isConsumable: boolean;
  ownedLocation: OwnedItemLocation | null;
  isUnlocked: boolean;
  resolvedMeta?: ResolvedIconEntry;
  isBatchResolving?: boolean;
  viewDensity: TwoWayViewMode;
  onInspect: (
    name: string,
    itemId: number | undefined,
    expansion: CompendiumExpansion,
    subtitle: string,
    itemLevel: number | undefined,
    collectibleCategory: CompendiumCollectibleCategory | undefined,
    resolvedMeta: ResolvedIconEntry | undefined,
    ownedLocation: OwnedItemLocation | null,
    patch?: string
  ) => void;
  onHoverDrop: (
    name: string,
    itemId: number | undefined,
    expansion: CompendiumExpansion,
    subtitle: string,
    itemLevel: number | undefined,
    collectibleCategory: CompendiumCollectibleCategory | undefined,
    resolvedMeta: ResolvedIconEntry | undefined,
    ownedLocation: OwnedItemLocation | null,
    isUnlocked: boolean,
    rect: DOMRect,
    gearSlot?: string,
    patch?: string
  ) => void;
  onLeaveDrop: () => void;
}

const CompendiumDropRow = React.memo<CompendiumDropRowProps>(
  ({
    name,
    itemId,
    directIcon,
    subtitle,
    badgeText,
    badgeClassName,
    itemLevel,
    collectibleCategory,
    gearSlot,
    expansion,
    patch,
    unobtainable,
    retiredPatch,
    isConsumable,
    ownedLocation,
    isUnlocked,
    resolvedMeta,
    isBatchResolving = false,
    viewDensity,
    onInspect,
    onHoverDrop,
    onLeaveDrop,
  }) => {
    // Prefer live inventory icon -> XIVAPI v2 loot table icon -> cached XIVAPI lookup icon
    const verifiedIconItemId = ownedLocation?.itemId || itemId || resolvedMeta?.id;
    const effectiveIcon = ownedLocation?.slot.item?.icon || directIcon || resolvedMeta?.icon || '';
    const effectiveMeta: ResolvedIconEntry | undefined =
      resolvedMeta || (effectiveIcon ? { id: verifiedIconItemId, icon: effectiveIcon } : undefined);
    const inspectItemId = verifiedIconItemId;
    const isCollected = Boolean(ownedLocation) || (isConsumable && isUnlocked);
    const retiredInfo = getRetiredItemInfo(name, {
      category: mapCollectibleToItemCategory(collectibleCategory),
      uiCategory: gearSlot,
      itemLevel,
      unobtainable,
      retiredPatch,
    });

    if (viewDensity === 'grid') {
      return (
        <button
          type="button"
          onClick={() => {
            onLeaveDrop();
            onInspect(
              name,
              inspectItemId,
              expansion,
              subtitle,
              itemLevel,
              collectibleCategory,
              effectiveMeta,
              ownedLocation,
              patch
            );
          }}
          onMouseEnter={(e) =>
            onHoverDrop(
              name,
              inspectItemId,
              expansion,
              subtitle,
              itemLevel,
              collectibleCategory,
              effectiveMeta,
              ownedLocation,
              isUnlocked,
              e.currentTarget.getBoundingClientRect(),
              gearSlot,
              patch
            )
          }
          onMouseLeave={onLeaveDrop}
          className={`group relative aspect-square rounded-lg border p-1 transition-all cursor-pointer flex items-center justify-center ${
            isCollected
              ? 'bg-emerald-950/20 border-emerald-500/45 hover:border-emerald-400'
              : 'bg-[#070A12] border-slate-800 hover:border-slate-600'
          }`}
        >
          <FFXIVItemIcon
            icon={effectiveIcon}
            name={name}
            itemId={verifiedIconItemId}
            category={mapCollectibleToItemCategory(collectibleCategory)}
            collectibleCategory={collectibleCategory}
            gearSlot={gearSlot}
            deferSelfLookup={isBatchResolving && !ownedLocation && !directIcon && !resolvedMeta?.icon}
            sizeClassName="w-full h-full"
          />
          {typeof itemLevel === 'number' && itemLevel > 1 ? (
            <span className="absolute top-0.5 left-0.5 px-1 rounded text-[8.5px] font-mono font-bold bg-black/80 text-slate-200 leading-tight pointer-events-none">
              i{itemLevel}
            </span>
          ) : (
            <span className="absolute top-0.5 left-0.5 px-1 rounded text-[8px] font-bold bg-black/80 text-amber-200 leading-tight pointer-events-none max-w-[90%] truncate">
              {badgeText.slice(0, 5)}
            </span>
          )}
          <span
            className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-black/60 pointer-events-none ${
              isUnlocked || (ownedLocation && !isConsumable)
                ? 'bg-emerald-400'
                : ownedLocation
                ? 'bg-teal-400'
                : 'bg-slate-600'
            }`}
          />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => {
          onLeaveDrop();
          onInspect(
            name,
            inspectItemId,
            expansion,
            subtitle,
            itemLevel,
            collectibleCategory,
            effectiveMeta,
            ownedLocation,
            patch
          );
        }}
        onMouseEnter={(e) =>
          onHoverDrop(
            name,
            inspectItemId,
            expansion,
            subtitle,
            itemLevel,
            collectibleCategory,
            effectiveMeta,
            ownedLocation,
            isUnlocked,
            e.currentTarget.getBoundingClientRect(),
            gearSlot,
            patch
          )
        }
        onMouseLeave={onLeaveDrop}
        className={`group flex items-stretch w-full text-left rounded-xl border overflow-hidden transition-colors cursor-pointer min-w-0 ${
          isCollected
            ? 'bg-emerald-950/15 border-emerald-500/35 hover:border-emerald-400/60'
            : 'bg-[#0B101B] border-slate-800 hover:border-slate-600'
        }`}
      >
        {/* Left Flush High-Res Item Artwork */}
        <div
          className={`w-20 min-h-[80px] self-stretch shrink-0 overflow-hidden border-r bg-[#070A12] ${
            isCollected ? 'border-emerald-500/30' : 'border-slate-800'
          }`}
        >
          <FFXIVItemIcon
            icon={effectiveIcon}
            name={name}
            itemId={verifiedIconItemId}
            category={mapCollectibleToItemCategory(collectibleCategory)}
            collectibleCategory={collectibleCategory}
            gearSlot={gearSlot}
            deferSelfLookup={isBatchResolving && !ownedLocation && !directIcon && !resolvedMeta?.icon}
            flush
            roundedClassName="rounded-none"
            sizeClassName="w-full h-full"
          />
        </div>

        {/* Right Column: Title, Subtitle & Bottom Badges */}
        <div className="min-w-0 flex-1 p-2.5 sm:p-3 flex flex-col justify-between gap-2">
          <div className="min-w-0">
            <div
              className={`text-[13px] font-semibold leading-snug break-words transition-colors ${
                isCollected
                  ? 'text-emerald-200 group-hover:text-emerald-100'
                  : 'text-slate-100 group-hover:text-emerald-300'
              }`}
              title={name}
            >
              {name}
            </div>
            <p className="text-[11px] text-slate-400 break-words leading-snug mt-0.5" title={subtitle}>
              {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span
                className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                  badgeClassName || 'bg-[#070A12] text-slate-300 border-slate-800'
                }`}
              >
                {badgeText}
              </span>
              {typeof itemLevel === 'number' && itemLevel > 1 && (
                <span className="px-1.5 py-0.5 rounded bg-[#070A12] border border-slate-800 text-[10px] font-mono tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                  ilvl {itemLevel}
                </span>
              )}
              {retiredInfo && (
                <span
                  className="px-1.5 py-0.5 rounded bg-rose-950/40 border border-rose-500/35 text-[10px] font-semibold text-rose-300 whitespace-nowrap shrink-0"
                  title={retiredInfo.reason}
                >
                  Legacy
                </span>
              )}
            </div>

            <div className="min-w-0 max-w-full">
              {isConsumable ? (
                isUnlocked ? (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-[11px] font-semibold whitespace-nowrap"
                    title={
                      ownedLocation
                        ? `Unlocked on character (auto-synced via Dalamud) · Also in ${ownedLocation.locationLabel}`
                        : 'Unlocked on character (auto-synced via Dalamud)'
                    }
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>Unlocked</span>
                  </span>
                ) : ownedLocation ? (
                  <span
                    className="inline-flex flex-wrap items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold"
                    title={`In storage (${ownedLocation.locationLabel}) — use item to unlock`}
                  >
                    <PackageCheck className="w-3 h-3 shrink-0" />
                    <span>In Bag</span>
                    <span className="text-emerald-500/70">·</span>
                    <span className="text-emerald-200 break-words">
                      {ownedLocation.locationLabel}
                    </span>
                    {ownedLocation.quantity > 1 && (
                      <span className="font-mono tabular-nums text-[10px] text-emerald-300/90">
                        ×{ownedLocation.quantity}
                      </span>
                    )}
                  </span>
                ) : retiredInfo ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-rose-950/30 border border-rose-500/30 text-[10.5px] font-medium text-rose-300 whitespace-nowrap">
                    Retired
                  </span>
                ) : null
              ) : ownedLocation ? (
                <div
                  className="inline-flex flex-wrap items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold"
                  title={
                    ownedLocation.matchedViaCoffer
                      ? `Owned in ${ownedLocation.locationLabel} · Matched via ${ownedLocation.matchedViaCoffer}`
                      : `Owned in ${ownedLocation.locationLabel}`
                  }
                >
                  <PackageCheck className="w-3 h-3 shrink-0" />
                  <span>Owned</span>
                  <span className="text-emerald-500/70">·</span>
                  <span className="text-emerald-200 break-words">
                    {ownedLocation.locationLabel}
                  </span>
                  {!ownedLocation.matchedViaCoffer && ownedLocation.quantity > 1 && (
                    <span className="font-mono tabular-nums text-[10px] text-emerald-300/90">
                      ×{ownedLocation.quantity}
                    </span>
                  )}
                </div>
              ) : retiredInfo ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-rose-950/30 border border-rose-500/30 text-[10.5px] font-medium text-rose-300 whitespace-nowrap">
                  Retired
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#070A12] border border-slate-800 text-[10.5px] font-medium text-slate-400 whitespace-nowrap">
                  Missing
                </span>
              )}
            </div>
          </div>
        </div>
      </button>
    );
  }
);
CompendiumDropRow.displayName = 'CompendiumDropRow';

export const CompendiumView: React.FC<CompendiumViewProps> = ({
  inventory = [],
  character,
  syncedUnlocks,
  onSelectItem,
  isDarkMode,
}) => {
  const { viewMode: cardGridMode, setViewMode: setCardGridMode } = useCardGridViewMode();
  const [subTab, setSubTab] = useState<CompendiumSubTab>('by_duty');
  const [selectedExpansion, setSelectedExpansion] = useState<'All' | CompendiumExpansion>('All');
  const [selectedDutyType, setSelectedDutyType] = useState<'All' | CompendiumDutyType>('All');
  const [selectedCategory, setSelectedCategory] = useState<'All' | CompendiumCollectibleCategory>('All');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'All' | CompendiumGearRole>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredSlotState, setHoveredSlotState] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  useEffect(() => {
    if (!hoveredSlotState) return;
    const handleScrollOrResize = () => setHoveredSlotState(null);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [hoveredSlotState]);
  const [isExRadarExpanded, setIsExRadarExpanded] = useState<boolean>(false);
  const [showAllExTrials, setShowAllExTrials] = useState<boolean>(false);
  const [expandedExpansions, setExpandedExpansions] = useState<
    Partial<Record<CompendiumExpansion, boolean>>
  >({});

  const [selectedDutyId, setSelectedDutyId] = useState<string>('');
  const [gridColumns, setGridColumns] = useState<1 | 2 | 3>(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth >= 1280) return 3;
    if (window.innerWidth >= 768) return 2;
    return 1;
  });

  useEffect(() => {
    const xlQuery = window.matchMedia('(min-width: 1280px)');
    const mdQuery = window.matchMedia('(min-width: 768px)');
    const updateCols = () => {
      if (xlQuery.matches) setGridColumns(3);
      else if (mdQuery.matches) setGridColumns(2);
      else setGridColumns(1);
    };
    updateCols();
    xlQuery.addEventListener('change', updateCols);
    mdQuery.addEventListener('change', updateCols);
    return () => {
      xlQuery.removeEventListener('change', updateCols);
      mdQuery.removeEventListener('change', updateCols);
    };
  }, []);

  const FIELD_OPS_DUTIES = useMemo(
    () => COMPENDIUM_DUTIES.filter((d) => d.dutyType === 'field_operations'),
    []
  );

  // Full XIVAPI Duty Catalog (initialized synchronously from in-memory/localStorage cache to eliminate 0 -> N jump on mount)
  const [baseDuties, setBaseDuties] = useState<CompendiumDutySummary[]>(() => {
    const syncCatalog = getCachedCompendiumCatalogSync();
    if (syncCatalog && syncCatalog.duties.length > 0) {
      return syncCatalog.duties.filter((d) => d.dutyType !== 'field_operations');
    }
    return COMPENDIUM_DUTIES.filter((d) => d.dutyType !== 'field_operations');
  });
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(
    () => !getCachedCompendiumCatalogSync()
  );
  const [catalogUpdatedAt, setCatalogUpdatedAt] = useState<number | null>(
    () => getCachedCompendiumCatalogSync()?.updatedAt ?? null
  );

  // Lazy-loaded duty loot cache (initialized synchronously from prewarmed in-memory cache)
  const [loadedLootTables, setLoadedLootTables] = useState<
    Record<string, CompendiumDutyLootTable>
  >(() => getCachedDutyLootSync());
  const [isLoadingDutyLoot, setIsLoadingDutyLoot] = useState<boolean>(false);

  // Lazy-loaded all-category collectibles (reuses prewarmed in-memory list when available)
  const [categoryCollectibles, setCategoryCollectibles] = useState<CompendiumRareDrop[] | null>(
    () => getCachedCategoryCollectiblesSync()
  );
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(false);
  const [visibleCollectiblesCount, setVisibleCollectiblesCount] = useState<number>(
    COLLECTIBLES_BATCH_SIZE
  );

  // Auto-resolved character unlocks from live Dalamud sync (Minions, Mounts, Cards, Orchestrions, Fashion)
  const unlockedSet = useMemo(
    () => buildSyncedCollectibleUnlockSet(syncedUnlocks),
    [syncedUnlocks]
  );

  // Resolved XIVAPI icon/ID cache backed by localStorage
  const [resolvedIcons, setResolvedIcons] = useState<Record<string, ResolvedIconEntry>>(() =>
    loadCompendiumIconCache()
  );
  const [resolvingBatchNames, setResolvingBatchNames] = useState<Set<string>>(() => new Set());
  const requestedNamesRef = useRef<Set<string>>(new Set());
  const prefetchedDutyIdsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const mergeWithFieldOpsAndCachedLoot = useCallback(
    (
      dynamicDuties: CompendiumDutySummary[],
      lootMap: Record<string, CompendiumDutyLootTable>
    ): CompendiumDutySummary[] => {
      const mergedDynamic = dynamicDuties
        .filter((d) => d.dutyType !== 'field_operations')
        .map((d) => {
          const cachedTable = lootMap[d.id];
          if (cachedTable) {
            const rebuiltKeys = [
              ...cachedTable.rareDrops.map((r) => ({
                name: r.name,
                itemId: r.itemId,
                kind: 'rare' as const,
                isConsumable: true,
                ...(r.unobtainable ? { unobtainable: true, retiredPatch: r.retiredPatch } : {}),
              })),
              ...cachedTable.gearDrops.map((g) => ({
                name: g.name,
                itemId: g.itemId,
                kind: 'gear' as const,
                cofferMatch: g.cofferMatch,
                ...(g.unobtainable ? { unobtainable: true, retiredPatch: g.retiredPatch } : {}),
              })),
            ];
            return { ...d, summaryKeys: rebuiltKeys };
          }
          return d;
        });
      return [...mergedDynamic, ...FIELD_OPS_DUTIES];
    },
    [FIELD_OPS_DUTIES]
  );

  // Derive the full catalog synchronously during render from baseDuties + loadedLootTables + field ops
  const catalogDuties = useMemo(
    () => mergeWithFieldOpsAndCachedLoot(baseDuties, loadedLootTables),
    [baseDuties, loadedLootTables, mergeWithFieldOpsAndCachedLoot]
  );

  // Background cache verification & stale catalog refresh (runs without clobbering synchronous initial state)
  useEffect(() => {
    let cancelled = false;
    const CATALOG_TTL_MS = 7 * 24 * 60 * 60 * 1000;

    async function syncCatalogInBackground() {
      const syncCatalog = getCachedCompendiumCatalogSync();
      if (
        isCompendiumCacheHydratedSync() &&
        syncCatalog &&
        syncCatalog.duties.length > 50 &&
        Date.now() - (syncCatalog.updatedAt || 0) < CATALOG_TTL_MS
      ) {
        setIsLoadingCatalog(false);
        return;
      }

      const [cachedCatalog, cachedLoot] = await Promise.all([
        loadCachedCompendiumCatalog(),
        loadAllCachedDutyLoot(),
      ]);

      if (cancelled || !isMountedRef.current) return;

      if (Object.keys(cachedLoot).length > 0) {
        setLoadedLootTables((prev) => {
          const hasNew = Object.keys(cachedLoot).some((k) => !prev[k]);
          return hasNew ? { ...cachedLoot, ...prev } : prev;
        });
      }

      const hasValidCache = Boolean(cachedCatalog && cachedCatalog.duties.length > 50);

      if (hasValidCache && cachedCatalog) {
        const cleanDuties = cachedCatalog.duties.filter((d) => d.dutyType !== 'field_operations');
        setBaseDuties((prev) =>
          prev.length === cleanDuties.length && syncCatalog?.updatedAt === cachedCatalog.updatedAt
            ? prev
            : cleanDuties
        );
        setCatalogUpdatedAt((prev) =>
          prev === cachedCatalog.updatedAt ? prev : cachedCatalog.updatedAt
        );
        setIsLoadingCatalog(false);
        // Automatically refresh in background if cached catalog is older than 7 days
        if (Date.now() - (cachedCatalog.updatedAt || 0) < CATALOG_TTL_MS) {
          return;
        }
      }

      // First-time load or expired cache: fetch full XIVAPI roster automatically
      try {
        const res = await fetch('/api/compendium/catalog');
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && isMountedRef.current && Array.isArray(json?.duties) && json.duties.length > 0) {
            const updatedAt = typeof json.updatedAt === 'number' ? json.updatedAt : Date.now();
            const cleanDuties = (json.duties as CompendiumDutySummary[]).filter(
              (d) => d.dutyType !== 'field_operations'
            );
            setBaseDuties(cleanDuties);
            setCatalogUpdatedAt(updatedAt);
            await saveCachedCompendiumCatalog({ duties: cleanDuties, updatedAt });
          }
        }
      } catch {
        // Keep static/cached catalog offline fallback if API is unavailable
      } finally {
        if (!cancelled && isMountedRef.current) {
          setIsLoadingCatalog(false);
        }
      }
    }

    syncCatalogInBackground();
    return () => {
      cancelled = true;
    };
  }, []);

  // Memoized inventory ownership lookup across all synced containers
  const ownedItemLookup = useMemo(() => buildOwnedItemLookup(inventory), [inventory]);

  // Compute progress per duty from catalog metadata synchronously during render
  const dutyProgressMap = useMemo(() => {
    const map = new Map<
      string,
      { collected: number; total: number; percent: number; isCompleted: boolean }
    >();
    for (const duty of catalogDuties) {
      map.set(duty.id, computeDutyProgress(duty, ownedItemLookup, unlockedSet));
    }
    return map;
  }, [catalogDuties, ownedItemLookup, unlockedSet]);

  const isZeroDropDuty = useCallback(
    (duty: CompendiumDutySummary): boolean => {
      if (duty.contentId && KNOWN_ZERO_DROP_DUTY_CIDS.has(duty.contentId)) return true;
      const loaded = loadedLootTables[duty.id];
      if (loaded) {
        return loaded.rareDrops.length === 0 && loaded.gearDrops.length === 0;
      }
      return false;
    },
    [loadedLootTables]
  );

  // Global summary metrics across active duties (excludes 0/0 zero-drop story/Unreal trials)
  const catalogTotals = useMemo(() => {
    let totalTracked = 0;
    let totalCollected = 0;
    let completedDuties = 0;
    let activeDutyCount = 0;
    for (const duty of catalogDuties) {
      if (isZeroDropDuty(duty)) continue;
      activeDutyCount += 1;
      const p = dutyProgressMap.get(duty.id);
      if (p && p.total > 0) {
        totalTracked += p.total;
        totalCollected += p.collected;
        if (p.isCompleted) completedDuties += 1;
      }
    }
    return {
      totalTracked,
      totalCollected,
      completedDuties,
      totalDuties: activeDutyCount,
    };
  }, [catalogDuties, dutyProgressMap, isZeroDropDuty]);

  // Filter duties in "By Duty" (hides 0/0 zero-drop duties so players aren't cluttered by empty loot tables)
  const filteredDuties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogDuties.filter((duty) => {
      if (isZeroDropDuty(duty)) return false;
      if (selectedExpansion !== 'All' && duty.expansion !== selectedExpansion) return false;
      if (selectedDutyType !== 'All' && duty.dutyType !== selectedDutyType) return false;
      if (q) {
        const matchesDuty =
          duty.name.toLowerCase().includes(q) ||
          duty.patch.toLowerCase().includes(q) ||
          duty.expansion.toLowerCase().includes(q);
        const matchesDrop = duty.summaryKeys.some((k) => k.name.toLowerCase().includes(q));
        if (!matchesDuty && !matchesDrop) return false;
      }
      return true;
    });
  }, [
    catalogDuties,
    isZeroDropDuty,
    selectedExpansion,
    selectedDutyType,
    searchQuery,
  ]);

  // Group filtered duties by Expansion -> DutyType
  const groupedDuties = useMemo(() => {
    const byExpansion: Array<{
      expansion: CompendiumExpansion;
      groups: Array<{
        dutyType: CompendiumDutyType;
        duties: CompendiumDutySummary[];
      }>;
      totalDutiesInExp: number;
      expCollectedDrops: number;
      expTotalDrops: number;
      expPct: number;
      isExpComplete: boolean;
    }> = [];

    for (const exp of EXPANSION_ORDER) {
      const expDuties = filteredDuties.filter((d) => d.expansion === exp);
      if (expDuties.length === 0) continue;

      const groups: Array<{ dutyType: CompendiumDutyType; duties: CompendiumDutySummary[] }> = [];
      let totalDutiesInExp = 0;
      let expCollectedDrops = 0;
      let expTotalDrops = 0;

      for (const dt of DUTY_TYPE_ORDER) {
        const list = expDuties.filter((d) => d.dutyType === dt);
        if (list.length > 0) {
          groups.push({ dutyType: dt, duties: list });
          totalDutiesInExp += list.length;
          for (const d of list) {
            const prog = dutyProgressMap.get(d.id);
            if (prog) {
              expCollectedDrops += prog.collected;
              expTotalDrops += prog.total;
            }
          }
        }
      }

      if (groups.length > 0) {
        const isExpComplete = expTotalDrops > 0 && expCollectedDrops >= expTotalDrops;
        const expPct =
          expTotalDrops > 0
            ? Math.min(100, Math.round((expCollectedDrops / expTotalDrops) * 100))
            : 0;
        byExpansion.push({
          expansion: exp,
          groups,
          totalDutiesInExp,
          expCollectedDrops,
          expTotalDrops,
          expPct,
          isExpComplete,
        });
      }
    }
    return byExpansion;
  }, [filteredDuties, dutyProgressMap]);

  const groupedDutiesRef = useRef(groupedDuties);
  groupedDutiesRef.current = groupedDuties;

  // Auto-expand matching expansions whenever a search query or specific expansion filter becomes active
  useEffect(() => {
    if (selectedExpansion !== 'All') {
      setExpandedExpansions((prev) =>
        prev[selectedExpansion] ? prev : { ...prev, [selectedExpansion]: true }
      );
      return;
    }
    if (searchQuery.trim()) {
      const visibleExps = groupedDutiesRef.current.map((g) => g.expansion);
      if (visibleExps.length > 0) {
        setExpandedExpansions((prev) => {
          let changed = false;
          const next = { ...prev };
          for (const exp of visibleExps) {
            if (!next[exp]) {
              next[exp] = true;
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      }
    }
  }, [selectedExpansion, searchQuery]);

  const activeDuty = useMemo(
    () => filteredDuties.find((d) => d.id === selectedDutyId) || null,
    [filteredDuties, selectedDutyId]
  );

  // Batch XIVAPI icon/ID resolution helper (fallback for items missing direct XIVAPI v2 icon URLs)
  const resolveMissingDropIcons = useCallback(
    async (items: Array<{ name: string; itemId?: number; slot?: string; icon?: string }>) => {
      const candidateToTargetKeys = new Map<string, { rawCandidate: string; targetKeys: string[] }>();
      const targetKeyToCandidates = new Map<string, string[]>();
      const knownIdsByCandidateLower: Record<string, number> = {};
      const batchTargetKeys: string[] = [];

      for (const it of items) {
        if (it.icon) continue;
        const lower = it.name.trim().toLowerCase();
        if (!lower) continue;
        if (resolvedIcons[lower] || requestedNamesRef.current.has(lower)) continue;

        requestedNamesRef.current.add(lower);
        batchTargetKeys.push(lower);

        const candidates = buildLookupCandidates(it.name, it.slot);
        targetKeyToCandidates.set(lower, candidates);
        for (const cand of candidates) {
          const candLower = cand.toLowerCase();
          if (typeof it.itemId === 'number' && it.itemId > 0 && !knownIdsByCandidateLower[candLower]) {
            knownIdsByCandidateLower[candLower] = it.itemId;
          }
          const existing = candidateToTargetKeys.get(candLower);
          if (existing) {
            if (!existing.targetKeys.includes(lower)) existing.targetKeys.push(lower);
          } else {
            candidateToTargetKeys.set(candLower, { rawCandidate: cand, targetKeys: [lower] });
          }
        }
      }

      if (candidateToTargetKeys.size === 0) return;

      setResolvingBatchNames((prev) => {
        const next = new Set(prev);
        for (const key of batchTargetKeys) next.add(key);
        return next;
      });

      const queryNames = Array.from(candidateToTargetKeys.values()).map((v) => v.rawCandidate);
      const CHUNK_SIZE = 35;
      const resolvedTargets = new Set<string>();

      try {
        for (let i = 0; i < queryNames.length; i += CHUNK_SIZE) {
          const chunk = queryNames.slice(i, i + CHUNK_SIZE);
          const chunkKnownIds: Record<string, number> = {};
          for (const cand of chunk) {
            const candLower = cand.toLowerCase();
            if (knownIdsByCandidateLower[candLower]) {
              chunkKnownIds[candLower] = knownIdsByCandidateLower[candLower];
            }
          }
          try {
            const res = await fetch('/api/items/resolve-names', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                names: chunk,
                ...(Object.keys(chunkKnownIds).length > 0 ? { knownIds: chunkKnownIds } : {}),
              }),
            });
            if (!res.ok) continue;
            const data = await res.json();
            if (!isMountedRef.current || !data?.items) continue;

            const resolvedMap = data.items as Record<string, { id?: number; icon?: string }>;
            const updates: Record<string, ResolvedIconEntry> = {};
            const now = Date.now();

            for (const cand of chunk) {
              const candLower = cand.toLowerCase();
              const val = resolvedMap[candLower];
              if (val && isUsableXivapiIconUrl(val.icon)) {
                const mapping = candidateToTargetKeys.get(candLower);
                if (mapping) {
                  for (const targetKey of mapping.targetKeys) {
                    if (!updates[targetKey]) {
                      updates[targetKey] = {
                        id: typeof val.id === 'number' && val.id > 0 ? val.id : undefined,
                        icon: val.icon!,
                        ts: now,
                      };
                      resolvedTargets.add(targetKey);
                    }
                  }
                }
              }
            }

            if (Object.keys(updates).length > 0) {
              setResolvedIcons((prev) => {
                const next = { ...prev, ...updates };
                saveCompendiumIconCache(next);
                return next;
              });
            }
          } catch {
            // Fall through to client-side name lookup fallback below
          }
        }

        // Client-side XIVAPI/GarlandTools fallback for any items still unresolved
        const missingTargetKeys = batchTargetKeys.filter((k) => !resolvedTargets.has(k));
        const FALLBACK_CONCURRENCY = 4;
        for (let i = 0; i < missingTargetKeys.length; i += FALLBACK_CONCURRENCY) {
          if (!isMountedRef.current) break;
          const slice = missingTargetKeys.slice(i, i + FALLBACK_CONCURRENCY);
          const fallbackUpdates: Record<string, ResolvedIconEntry> = {};
          const now = Date.now();

          await Promise.all(
            slice.map(async (targetKey) => {
              const candidates = targetKeyToCandidates.get(targetKey) || [targetKey];
              for (const cand of candidates) {
                try {
                  const res = await resolveItemIconAndIdByName(cand);
                  if (res?.iconUrl && isUsableXivapiIconUrl(res.iconUrl)) {
                    fallbackUpdates[targetKey] = {
                      id: typeof res.itemId === 'number' && res.itemId > 0 ? res.itemId : undefined,
                      icon: res.iconUrl,
                      ts: now,
                    };
                    resolvedTargets.add(targetKey);
                    break;
                  }
                } catch {
                  // Try next candidate
                }
              }
            })
          );

          if (isMountedRef.current && Object.keys(fallbackUpdates).length > 0) {
            setResolvedIcons((prev) => {
              const next = { ...prev, ...fallbackUpdates };
              saveCompendiumIconCache(next);
              return next;
            });
          }
        }
      } finally {
        if (isMountedRef.current) {
          setResolvingBatchNames((prev) => {
            const next = new Set(prev);
            for (const key of batchTargetKeys) next.delete(key);
            return next;
          });
        }
      }
    },
    [resolvedIcons]
  );

  // Normalize resolved duty loot tables: strip phantom armor/accessory sets from Trials & ensure clean <Set Name> labels
  const normalizeResolvedDutyTable = useCallback(
    (duty: CompendiumDutySummary, rawTable: CompendiumDutyLootTable): CompendiumDutyLootTable => {
      let rareDrops = rawTable.rareDrops || [];
      if (/worqor lar dor \(extreme\)/i.test(duty.name)) {
        rareDrops = rareDrops.map((r) =>
          r.name === 'Wings of Ruin'
            ? {
                ...r,
                itemId: 43594,
                name: 'Wings of Resolve',
              }
            : r
        );
      } else if (/everkeep \(extreme\)/i.test(duty.name)) {
        rareDrops = rareDrops.map((r) =>
          r.name === 'Wings of Resolve'
            ? {
                ...r,
                itemId: 43593,
                name: 'Wings of Ruin',
              }
            : r
        );
      }

      const isTrial = duty.dutyType === 'trials';
      const isExOrUnreal =
        isTrial && /(\((?:extreme|unreal)\)|minstrel's ballad|urth's fount)/i.test(duty.name);
      const isNormalTrial = isTrial && !isExOrUnreal;

      let gearDrops = (rawTable.gearDrops || []).filter((g) => {
        if (!isTrial) return true;
        if (isNormalTrial) {
          return g.slot === 'Weapon';
        }
        if (g.slot === 'Coffer') {
          return /(?:weapon|accessory) coffer/i.test(g.name);
        }
        return true;
      });

      gearDrops = gearDrops.map((g) => ({
        ...g,
        dropSource: deriveCleanGearSetLabel(g.name, g.role, g.dropSource, duty.name),
      }));

      return {
        dutyId: duty.id,
        rareDrops,
        gearDrops,
        resolvedAt: rawTable.resolvedAt || Date.now(),
      };
    },
    []
  );

  // Lazy-load duty loot table dynamically from XIVAPI/GarlandTools when a duty is expanded
  useEffect(() => {
    if (subTab !== 'by_duty' || !activeDuty) return;
    const cached = loadedLootTables[activeDuty.id];
    if (cached) {
      resolveMissingDropIcons([...cached.rareDrops, ...cached.gearDrops]);
      return;
    }

    let cancelled = false;
    setIsLoadingDutyLoot(true);

    const loadLoot = async () => {
      if (activeDuty.contentId) {
        try {
          const qs = new URLSearchParams({
            dutyId: activeDuty.id,
            name: activeDuty.name,
            expansion: activeDuty.expansion,
            dutyType: activeDuty.dutyType,
            ...(activeDuty.itemLevel ? { ilvl: String(activeDuty.itemLevel) } : {}),
          });
          const res = await fetch(`/api/compendium/duty/${activeDuty.contentId}?${qs.toString()}`);
          if (res.ok) {
            const json = await res.json();
            if (cancelled || !isMountedRef.current) return;
            const table = normalizeResolvedDutyTable(activeDuty, {
              dutyId: activeDuty.id,
              rareDrops: Array.isArray(json.rareDrops) ? json.rareDrops : [],
              gearDrops: Array.isArray(json.gearDrops) ? json.gearDrops : [],
              resolvedAt: Date.now(),
            });
            setLoadedLootTables((prev) => ({ ...prev, [activeDuty.id]: table }));
            saveCachedDutyLoot(table);

            const nextSummaryKeys = [
              ...table.rareDrops.map((r) => ({
                name: r.name,
                itemId: r.itemId,
                kind: 'rare' as const,
                isConsumable: true,
                ...(r.unobtainable ? { unobtainable: true, retiredPatch: r.retiredPatch } : {}),
              })),
              ...table.gearDrops.map((g) => ({
                name: g.name,
                itemId: g.itemId,
                kind: 'gear' as const,
                cofferMatch: g.cofferMatch,
                ...(g.unobtainable ? { unobtainable: true, retiredPatch: g.retiredPatch } : {}),
              })),
            ];
            setBaseDuties((prev) => {
              const next = prev.map((d) =>
                d.id === activeDuty.id
                  ? {
                      ...d,
                      patch: json.patch || d.patch,
                      unlockNote: json.unlockNote || d.unlockNote,
                      summaryKeys: nextSummaryKeys,
                    }
                  : d
              );
              saveCachedCompendiumCatalog({
                duties: next.filter((d) => d.dutyType !== 'field_operations'),
                updatedAt: catalogUpdatedAt || Date.now(),
              });
              return next;
            });
            resolveMissingDropIcons([...table.rareDrops, ...table.gearDrops]);
            return;
          }
        } catch {
          // Fall back to static module if server is unreachable
        }
      }

      try {
        const mod = await import('../data/compendiumLootTables');
        if (cancelled || !isMountedRef.current) return;
        const table = mod.loadDutyLootTable(activeDuty.id);
        setLoadedLootTables((prev) => ({ ...prev, [activeDuty.id]: table }));
        resolveMissingDropIcons([...table.rareDrops, ...table.gearDrops]);
      } catch {}
    };

    loadLoot().finally(() => {
      if (!cancelled && isMountedRef.current) {
        setIsLoadingDutyLoot(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    subTab,
    activeDuty,
    loadedLootTables,
    resolveMissingDropIcons,
    normalizeResolvedDutyTable,
    catalogUpdatedAt,
  ]);

  // Progressive background prefetch for visible unresolved XIVAPI duties so card progress counts populate automatically
  useEffect(() => {
    if (subTab !== 'by_duty' || isLoadingCatalog) return;
    const candidates = filteredDuties
      .filter(
        (d) =>
          Boolean(d.contentId) &&
          !loadedLootTables[d.id] &&
          !prefetchedDutyIdsRef.current.has(d.id)
      )
      .slice(0, 10);

    if (candidates.length === 0) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      for (const c of candidates) {
        prefetchedDutyIdsRef.current.add(c.id);
      }
      try {
        const res = await fetch('/api/compendium/duties/prefetch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            duties: candidates.map((d) => ({
              contentId: d.contentId,
              dutyId: d.id,
              dutyName: d.name,
              expansion: d.expansion,
              dutyType: d.dutyType,
              itemLevel: d.itemLevel,
            })),
          }),
        });
        if (!res.ok || cancelled || !isMountedRef.current) return;
        const json = await res.json();
        const tablesRaw = Array.isArray(json?.tables) ? json.tables : [];
        if (tablesRaw.length === 0) return;

        const newTables: CompendiumDutyLootTable[] = [];
        const patchMap = new Map<string, { patch?: string; unlockNote?: string; summaryKeys: any[] }>();
        const candidateById = new Map(candidates.map((c) => [c.id, c]));

        for (const raw of tablesRaw) {
          const duty = candidateById.get(raw.dutyId);
          if (!duty) continue;
          const norm = normalizeResolvedDutyTable(duty, {
            dutyId: duty.id,
            rareDrops: Array.isArray(raw.rareDrops) ? raw.rareDrops : [],
            gearDrops: Array.isArray(raw.gearDrops) ? raw.gearDrops : [],
            resolvedAt: Date.now(),
          });
          newTables.push(norm);
          patchMap.set(duty.id, {
            patch: raw.patch,
            unlockNote: raw.unlockNote,
            summaryKeys: [
              ...norm.rareDrops.map((r) => ({
                name: r.name,
                itemId: r.itemId,
                kind: 'rare' as const,
                isConsumable: true,
                ...(r.unobtainable ? { unobtainable: true, retiredPatch: r.retiredPatch } : {}),
              })),
              ...norm.gearDrops.map((g) => ({
                name: g.name,
                itemId: g.itemId,
                kind: 'gear' as const,
                cofferMatch: g.cofferMatch,
                ...(g.unobtainable ? { unobtainable: true, retiredPatch: g.retiredPatch } : {}),
              })),
            ],
          });
        }

        if (newTables.length > 0 && !cancelled && isMountedRef.current) {
          setLoadedLootTables((prev) => {
            const next = { ...prev };
            for (const t of newTables) next[t.dutyId] = t;
            return next;
          });
          saveCachedDutyLootBatch(newTables);

          setBaseDuties((prev) => {
            const next = prev.map((d) => {
              const info = patchMap.get(d.id);
              return info
                ? {
                    ...d,
                    patch: info.patch || d.patch,
                    unlockNote: info.unlockNote || d.unlockNote,
                    summaryKeys: info.summaryKeys,
                  }
                : d;
            });
            saveCachedCompendiumCatalog({
              duties: next.filter((d) => d.dutyType !== 'field_operations'),
              updatedAt: catalogUpdatedAt || Date.now(),
            });
            return next;
          });
        }
      } catch {
        // Ignore transient prefetch errors
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    subTab,
    isLoadingCatalog,
    filteredDuties,
    loadedLootTables,
    normalizeResolvedDutyTable,
    catalogUpdatedAt,
  ]);

  // Lazy-load category collectibles
  useEffect(() => {
    if (subTab !== 'by_category' || categoryCollectibles) return;

    let cancelled = false;
    setIsLoadingCategories(true);
    import('../data/compendiumLootTables')
      .then((mod) => {
        if (cancelled || !isMountedRef.current) return;
        const baseList = mod.getAllCategoryCollectibles();
        setCachedCategoryCollectibles(baseList);
        setCategoryCollectibles(baseList);
      })
      .finally(() => {
        if (!cancelled && isMountedRef.current) {
          setIsLoadingCategories(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [subTab, categoryCollectibles]);

  const activeDutyLoot: CompendiumDutyLootTable | null = activeDuty
    ? loadedLootTables[activeDuty.id] || null
    : null;

  // Separate Rare Drops vs Flat Ordered Gear Drops inside active duty
  const { visibleRareDrops, visibleGearDrops } = useMemo(() => {
    if (!activeDutyLoot) {
      return {
        visibleRareDrops: [] as CompendiumRareDrop[],
        visibleGearDrops: [] as CompendiumGearDrop[],
      };
    }

    const q = searchQuery.trim().toLowerCase();
    const matchesQuery = (name: string, src: string) =>
      !q ||
      name.toLowerCase().includes(q) ||
      src.toLowerCase().includes(q) ||
      (activeDuty?.name.toLowerCase().includes(q) ?? false);

    const rares = activeDutyLoot.rareDrops.filter((drop) =>
      matchesQuery(drop.name, drop.dropSource)
    );

    const gearList: CompendiumGearDrop[] = [];
    for (const role of COMPENDIUM_ROLES) {
      if (selectedRoleFilter !== 'All' && selectedRoleFilter !== role) continue;
      for (const g of activeDutyLoot.gearDrops) {
        if (g.role !== role) continue;
        if (!matchesQuery(g.name, g.dropSource)) continue;
        gearList.push(g);
      }
    }

    return {
      visibleRareDrops: rares,
      visibleGearDrops: gearList,
    };
  }, [
    activeDutyLoot,
    activeDuty,
    searchQuery,
    selectedRoleFilter,
  ]);

  const mergedCategoryCollectibles = useMemo(() => {
    if (!categoryCollectibles) return null;
    const seen = new Set(categoryCollectibles.map((i) => i.name.trim().toLowerCase()));
    const combined = [...categoryCollectibles];
    for (const table of Object.values(loadedLootTables)) {
      for (const rare of table.rareDrops || []) {
        const k = rare.name.trim().toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          combined.push(rare);
        }
      }
    }
    return combined;
  }, [categoryCollectibles, loadedLootTables]);

  useEffect(() => {
    if (subTab !== 'by_category' || !mergedCategoryCollectibles) return;
    resolveMissingDropIcons(mergedCategoryCollectibles);
  }, [subTab, mergedCategoryCollectibles, resolveMissingDropIcons]);

  // Filtered Category collectibles & completion counts
  const { filteredCategoryItems, categoryStats } = useMemo(() => {
    if (!mergedCategoryCollectibles) {
      return {
        filteredCategoryItems: [] as CompendiumRareDrop[],
        categoryStats: { collected: 0, total: 0, percent: 0 },
      };
    }

    const q = searchQuery.trim().toLowerCase();
    const scopedByExpAndCat = mergedCategoryCollectibles.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (selectedExpansion !== 'All' && item.expansion !== selectedExpansion) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.dutyName.toLowerCase().includes(q) &&
        !item.dropSource.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const obtainableScoped = scopedByExpAndCat.filter(
      (item) => !isCompendiumEntryUnobtainable(item)
    );

    let collected = 0;
    for (const item of obtainableScoped) {
      const owned = findOwnedLocation(ownedItemLookup, item.itemId, item.name);
      const resolvedId = item.itemId || resolvedIcons[item.name.trim().toLowerCase()]?.id;
      const unlocked = isCollectibleUnlockedInSet(unlockedSet, item.name, resolvedId);
      if (owned || unlocked) collected += 1;
    }

    const total = obtainableScoped.length;
    return {
      filteredCategoryItems: scopedByExpAndCat,
      categoryStats: {
        collected,
        total,
        percent:
          total > 0
            ? Math.round((collected / total) * 100)
            : scopedByExpAndCat.length > 0
            ? 100
            : 0,
      },
    };
  }, [
    mergedCategoryCollectibles,
    selectedCategory,
    selectedExpansion,
    searchQuery,
    ownedItemLookup,
    unlockedSet,
    resolvedIcons,
  ]);

  useEffect(() => {
    setVisibleCollectiblesCount(COLLECTIBLES_BATCH_SIZE);
  }, [searchQuery, selectedExpansion, selectedCategory, cardGridMode]);

  const visibleCategoryItems = useMemo(
    () => filteredCategoryItems.slice(0, visibleCollectiblesCount),
    [filteredCategoryItems, visibleCollectiblesCount]
  );

  const hasMoreCollectibles = visibleCategoryItems.length < filteredCategoryItems.length;

  const dutyPatchById = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of catalogDuties) {
      if (d.patch) map.set(d.id, d.patch);
    }
    return map;
  }, [catalogDuties]);

  const handleInspectDrop = useCallback(
    (
      name: string,
      itemId: number | undefined,
      expansion: CompendiumExpansion,
      subtitle: string,
      itemLevel: number | undefined,
      collectibleCategory: CompendiumCollectibleCategory | undefined,
      resolvedMeta: ResolvedIconEntry | undefined,
      ownedLocation: OwnedItemLocation | null,
      patch?: string
    ) => {
      if (ownedLocation?.slot?.item) {
        onSelectItem(ownedLocation.slot.item, ownedLocation.slot);
        return;
      }
      const itemCategory = mapCollectibleToItemCategory(collectibleCategory);
      const retiredInfo = getRetiredItemInfo(name, {
        category: itemCategory,
        itemLevel,
      });
      const syntheticItem: FFXIVItem = {
        id: itemId || resolvedMeta?.id || 0,
        name,
        icon: resolvedMeta?.icon || '',
        itemLevel: itemLevel || 1,
        rarity: 'rare',
        category: itemCategory,
        description: subtitle,
        stackSize: 1,
        canBeHQ: false,
        ...(retiredInfo
          ? { unobtainable: true, retiredPatch: retiredInfo.retiredPatch }
          : {}),
        utility: {
          marketBoard: { isTradable: false },
          verdict: 'collectible',
          verdictLabel: collectibleCategory || 'Duty Drop',
          verdictReason: subtitle,
          sourceOrigin: subtitle,
          expansion,
          patchVersion: patch || getDefaultPatchForExpansion(expansion),
          ...(retiredInfo
            ? { unobtainable: true, retiredPatch: retiredInfo.retiredPatch }
            : {}),
        },
      };
      onSelectItem(syntheticItem);
    },
    [onSelectItem]
  );

  const handleHoverDrop = useCallback(
    (
      name: string,
      itemId: number | undefined,
      expansion: CompendiumExpansion,
      subtitle: string,
      itemLevel: number | undefined,
      collectibleCategory: CompendiumCollectibleCategory | undefined,
      resolvedMeta: ResolvedIconEntry | undefined,
      ownedLocation: OwnedItemLocation | null,
      isUnlocked: boolean,
      rect: DOMRect,
      gearSlot?: string,
      patch?: string
    ) => {
      if (ownedLocation?.slot) {
        setHoveredSlotState({ slot: ownedLocation.slot, rect });
        return;
      }
      const itemCategory = mapCollectibleToItemCategory(collectibleCategory);
      const retiredInfo = getRetiredItemInfo(name, {
        category: itemCategory,
        uiCategory: gearSlot,
        itemLevel,
      });
      const syntheticItem: FFXIVItem = {
        id: itemId || resolvedMeta?.id || 0,
        name,
        icon: resolvedMeta?.icon || '',
        itemLevel: itemLevel || 1,
        rarity: 'rare',
        category: itemCategory,
        description: subtitle,
        stackSize: 1,
        canBeHQ: false,
        ...(retiredInfo
          ? { unobtainable: true, retiredPatch: retiredInfo.retiredPatch }
          : {}),
        utility: {
          marketBoard: { isTradable: false },
          verdict: 'collectible',
          verdictLabel: collectibleCategory || 'Duty Drop',
          verdictReason: subtitle,
          sourceOrigin: subtitle,
          expansion,
          patchVersion: patch || getDefaultPatchForExpansion(expansion),
          ...(retiredInfo
            ? { unobtainable: true, retiredPatch: retiredInfo.retiredPatch }
            : {}),
        },
      };
      const syntheticSlot: InventorySlot = {
        id: `compendium-hover-${syntheticItem.id}-${name}`,
        location: 'inventory_1',
        armorySlot: gearSlot ? gearSlot.toLowerCase() : undefined,
        itemId: syntheticItem.id,
        item: syntheticItem,
        quantity: isUnlocked ? 1 : 0,
        isHQ: false,
        purposeNote: isUnlocked ? `Unlocked on character · ${subtitle}` : subtitle,
        lastUpdated: new Date().toISOString(),
      };
      setHoveredSlotState({ slot: syntheticSlot, rect });
    },
    []
  );

  const handleLeaveDrop = useCallback(() => {
    setHoveredSlotState(null);
  }, []);

  const scannedExTotems = useMemo(
    () => scanExTrialTotems(inventory, syncedUnlocks),
    [inventory, syncedUnlocks]
  );

  const displayedExTotems = useMemo(() => {
    if (selectedCategory !== 'All' && selectedCategory !== 'Mounts') return [];
    let list = [...scannedExTotems];
    if (selectedExpansion !== 'All') {
      list = list.filter((t) => t.expansion === selectedExpansion);
    } else if (!showAllExTrials && !searchQuery.trim()) {
      list = list.filter((t) => !t.isMountObtained || t.ownedCount > 0);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.totemName.toLowerCase().includes(q) ||
          t.trialName.toLowerCase().includes(q) ||
          t.mountName.toLowerCase().includes(q) ||
          t.expansion.toLowerCase().includes(q) ||
          t.vendorNpc.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => {
      // Surface active unowned trials with totems first, then unowned, then unlocked mounts at the bottom
      const aScore = a.isMountObtained ? 2 : a.ownedCount > 0 ? 0 : 1;
      const bScore = b.isMountObtained ? 2 : b.ownedCount > 0 ? 0 : 1;
      if (aScore !== bScore) return aScore - bScore;
      const expDiff = EXPANSION_ORDER.indexOf(a.expansion) - EXPANSION_ORDER.indexOf(b.expansion);
      if (expDiff !== 0) return expDiff;
      return b.ownedCount - a.ownedCount;
    });
  }, [scannedExTotems, selectedCategory, selectedExpansion, showAllExTrials, searchQuery]);

  const exRadarSummary = useMemo(() => {
    const unlockedCount = scannedExTotems.filter((t) => t.isMountObtained).length;
    const totalTotems = scannedExTotems.reduce((sum, t) => sum + t.ownedCount, 0);
    const leftoverCount = scannedExTotems.filter((t) => t.isMountObtained && t.ownedCount > 0).length;
    return {
      unlockedCount,
      totalTrials: scannedExTotems.length,
      totalTotems,
      leftoverCount,
    };
  }, [scannedExTotems]);

  const handleInspectExTotem = useCallback(
    (totem: ScannedExTrialTotem) => {
      const realSlot =
        totem.sampleSlot ||
        inventory.find(
          (s) =>
            s.itemId === totem.itemId ||
            s.item?.name?.trim().toLowerCase() === totem.totemName.trim().toLowerCase()
        ) ||
        null;

      const totemItem: FFXIVItem = realSlot?.item
        ? {
            ...realSlot.item,
            icon: totem.icon || realSlot.item.icon,
          }
        : {
            id: totem.itemId,
            name: totem.totemName,
            icon: totem.icon,
            itemLevel: 1,
            rarity: 'rare',
            category: 'Raid Totem & Token',
            description: `Exchange ${totem.totemsNeededForMount} ${totem.totemName} at ${totem.vendorNpc} in ${totem.vendorLocation} for the ${totem.mountName} mount.`,
            stackSize: 999,
            canBeHQ: false,
            utility: {
              expansion: totem.expansion,
              patchVersion: totem.patch,
              verdict: 'raid_exchange',
              verdictLabel: `${totem.trialName} Pity Totem`,
              verdictReason: `Exchange 99 at ${totem.vendorNpc} (${totem.vendorLocation}) for ${totem.mountName}.`,
              sourceOrigin: `${totem.trialName} (${totem.patch})`,
              isUntradable: true,
              marketBoard: { isTradable: false, marketEstimateGil: 0, vendorSellPrice: 0 },
              tradeIns: [
                {
                  shopName: totem.trialName,
                  npc: totem.vendorNpc,
                  location: totem.vendorLocation,
                  costsCount: totem.totemsNeededForMount,
                  costCurrency: totem.totemName,
                  rewardItem: totem.mountName,
                  category: 'Mount',
                },
              ],
            },
          };

      onSelectItem(totemItem, realSlot);
    },
    [inventory, onSelectItem]
  );

  const activeDutyProgress = activeDuty ? dutyProgressMap.get(activeDuty.id) : undefined;
  const trackedDropsPct =
    catalogTotals.totalTracked > 0
      ? Math.round((catalogTotals.totalCollected / catalogTotals.totalTracked) * 100)
      : 0;
  const dutiesCompletePct =
    catalogTotals.totalDuties > 0
      ? Math.round((catalogTotals.completedDuties / catalogTotals.totalDuties) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Unified Header Container */}
      <PageHeader
        eyebrow="Instance & Drop Compendium"
        title="Duty Loot & Collectibles"
        accent="emerald"
        isDarkMode={isDarkMode}
        stats={[
          {
            label: 'Tracked Drops',
            value: `${catalogTotals.totalCollected.toLocaleString()} / ${catalogTotals.totalTracked.toLocaleString()}`,
            subValue: `(${trackedDropsPct}%)`,
          },
          {
            label: 'Duties Complete',
            value: `${catalogTotals.completedDuties} / ${catalogTotals.totalDuties}`,
            subValue: `(${dutiesCompletePct}%)`,
          },
        ]}
        rightExtra={
          <div
            className={`inline-flex items-center h-9 p-0.5 rounded-xl border text-xs font-semibold shrink-0 ${
              isDarkMode
                ? 'bg-[#101C28] border-[rgba(148,197,233,0.22)]'
                : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setSubTab('by_duty');
                setSelectedDutyId('');
              }}
              className={`h-full px-3 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                subTab === 'by_duty'
                  ? isDarkMode
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                    : 'bg-white text-emerald-700 border-emerald-300 shadow-sm'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              By Duty
            </button>
            <button
              type="button"
              onClick={() => setSubTab('by_category')}
              className={`h-full px-3 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                subTab === 'by_category'
                  ? isDarkMode
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                    : 'bg-white text-emerald-700 border-emerald-300 shadow-sm'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Collectibles
            </button>
          </div>
        }
      >
        {/* Filter Bar (shown for By Duty & Collectibles tabs) */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                subTab === 'by_duty'
                  ? 'Filter duties or drop names...'
                  : 'Filter collectibles...'
              }
              className={`w-full h-9 pl-9 pr-3 text-xs rounded-xl border outline-none transition-colors ${
                isDarkMode
                  ? 'bg-[#070A12] border-slate-800 text-slate-100 placeholder-slate-500 focus:border-emerald-400/70 focus:ring-1 focus:ring-emerald-400/25'
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-500'
              }`}
            />
          </div>

          {/* Expansion Select */}
          <ThemedSelect
            ariaLabel="Filter by Expansion"
            accentColor="teal"
            isDarkMode={isDarkMode}
            triggerClassName="h-9 font-semibold"
            value={selectedExpansion}
            onChange={(val) => setSelectedExpansion(val as 'All' | CompendiumExpansion)}
            options={[
              { value: 'All', label: 'All Expansions' },
              ...EXPANSION_ORDER.map((exp) => ({ value: exp, label: exp })),
            ]}
          />

          {/* Duty Type or Collectible Category Filter */}
          {subTab === 'by_duty' ? (
            <ThemedSelect
              ariaLabel="Filter by Duty Type"
              accentColor="teal"
              isDarkMode={isDarkMode}
              triggerClassName="h-9 font-semibold"
              value={selectedDutyType}
              onChange={(val) => setSelectedDutyType(val as 'All' | CompendiumDutyType)}
              options={[
                { value: 'All', label: 'All Duty Types' },
                ...DUTY_TYPE_ORDER.map((dt) => ({
                  value: dt,
                  label: DUTY_TYPE_LABELS[dt],
                })),
              ]}
            />
          ) : (
            <ThemedSelect
              ariaLabel="Filter by Collectible Category"
              accentColor="teal"
              isDarkMode={isDarkMode}
              triggerClassName="h-9 font-semibold"
              value={selectedCategory}
              onChange={(val) =>
                setSelectedCategory(val as 'All' | CompendiumCollectibleCategory)
              }
              options={[
                { value: 'All', label: 'All Categories' },
                ...COLLECTIBLE_CATEGORIES.map((cat) => ({ value: cat, label: cat })),
              ]}
            />
          )}

          <div className="ml-auto flex items-center gap-2 flex-wrap">
            {subTab === 'by_duty' && groupedDuties.length > 0 && (() => {
              const areAllExpanded = groupedDuties.every(({ expansion }) =>
                Boolean(expandedExpansions[expansion])
              );
              return (
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...expandedExpansions };
                    groupedDuties.forEach(({ expansion }) => {
                      next[expansion] = !areAllExpanded;
                    });
                    setExpandedExpansions(next);
                  }}
                  className={`h-9 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#070A12] text-slate-300 hover:text-emerald-200 border-slate-800 hover:border-emerald-500/45'
                      : 'bg-white text-slate-700 hover:text-slate-900 border-slate-300'
                  }`}
                >
                  <ChevronsUpDown className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{areAllExpanded ? 'Collapse All' : 'Expand All'}</span>
                </button>
              );
            })()}
            <ViewDensitySwitcher
              isDarkMode={isDarkMode}
              accent="emerald"
              modes={['grid', 'detailed']}
              value={cardGridMode}
              onChange={(mode) => setCardGridMode(mode === 'grid' ? 'grid' : 'detailed')}
            />
          </div>
        </div>
      </PageHeader>

      {/* SUB-TAB 1: BY DUTY (3-Column Grid Always Visible + Inline col-span-full Expansion Drawer) */}
      {subTab === 'by_duty' && (
        <div className="space-y-5">
          {groupedDuties.length === 0 ? (
            <div className="rounded-2xl border border-slate-800/90 bg-[#0B101B]/95 py-16 px-4 text-center space-y-1.5">
              <p className={`text-sm font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-700'}`}>
                No matching duties
              </p>
              <p className="text-xs text-slate-400">
                Adjust your expansion, duty type, or search filter.
              </p>
            </div>
          ) : (
            groupedDuties.map(({
              expansion,
              groups,
              totalDutiesInExp,
              expCollectedDrops,
              expTotalDrops,
              expPct,
              isExpComplete,
            }) => {
              const isExpanded = Boolean(expandedExpansions[expansion]);

              return (
                <section
                  key={expansion}
                  className={`rounded-2xl border overflow-hidden transition-colors ${
                    isDarkMode
                      ? isExpComplete
                        ? 'bg-[#0B101B] border-emerald-500/35'
                        : isExpanded
                        ? 'bg-[#0B101B] border-emerald-500/40'
                        : 'bg-[#0B101B]/95 border-slate-800/90 hover:border-emerald-500/35'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedExpansions((prev) => ({
                        ...prev,
                        [expansion]: !prev[expansion],
                      }))
                    }
                    className={`w-full px-5 py-4 flex flex-col gap-3 text-left transition-colors cursor-pointer ${
                      isDarkMode
                        ? `hover:bg-[#0E1422] ${isExpanded ? 'border-b border-slate-800/80' : ''}`
                        : `hover:bg-slate-50 ${isExpanded ? 'border-b border-slate-200' : ''}`
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <div className="space-y-1.5 min-w-0">
                        <div className="text-xs font-medium text-slate-400 flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[10.5px] font-semibold uppercase tracking-wider text-emerald-300">
                            {EXPANSION_PATCH_RANGE[expansion]}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>
                            {totalDutiesInExp} {totalDutiesInExp === 1 ? 'Duty' : 'Duties'}
                          </span>
                        </div>
                        <h2 className={`text-base sm:text-lg font-bold leading-snug ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          {expansion}
                        </h2>
                      </div>

                      <div className="flex items-center gap-3 min-w-0">
                        {expTotalDrops > 0 && (
                          <span className="text-xs font-mono tabular-nums text-slate-300">
                            <span className={isExpComplete ? 'text-emerald-300 font-bold' : isDarkMode ? 'text-slate-100 font-bold' : 'text-slate-900 font-bold'}>
                              {expCollectedDrops.toLocaleString()} / {expTotalDrops.toLocaleString()} Drops
                            </span>
                            <span className="mx-1.5 text-slate-600">·</span>
                            <span className={isExpComplete ? 'text-emerald-400 font-bold' : isDarkMode ? 'text-emerald-300 font-bold' : 'text-emerald-700 font-bold'}>
                              {expPct}%
                            </span>
                          </span>
                        )}
                        {isExpanded ? (
                          <ChevronDown className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`} />
                        ) : (
                          <ChevronRight className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                        )}
                      </div>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-[#070A12] border border-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isExpComplete
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-teal-500 to-emerald-400'
                        }`}
                        style={{ width: `${expPct}%` }}
                      />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="p-5 space-y-5">
                      {groups.map(({ dutyType, duties }) => {
                  const DutyIcon = getDutyTypeIcon(dutyType);
                  const activeIndexInGroup = activeDuty
                    ? duties.findIndex((d) => d.id === activeDuty.id)
                    : -1;
                  const drawerInsertAfterIndex =
                    activeIndexInGroup >= 0
                      ? Math.min(
                          duties.length - 1,
                          Math.floor(activeIndexInGroup / gridColumns) * gridColumns +
                            gridColumns -
                            1
                        )
                      : -1;

                  return (
                    <div key={`${expansion}-${dutyType}`} className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                        <DutyIcon className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="uppercase tracking-[0.08em] text-[11px]">{DUTY_TYPE_LABELS[dutyType]}</span>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          ({duties.length})
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {duties.map((duty, idx) => {
                          const prog = dutyProgressMap.get(duty.id) || {
                            collected: 0,
                            total: 0,
                            percent: 0,
                            isCompleted: false,
                          };
                          const collectibleCount = duty.summaryKeys.filter(
                            (k) => k.kind === 'rare'
                          ).length;
                          const isSelected = activeDuty?.id === duty.id;
                          return (
                            <React.Fragment key={duty.id}>
                              <button
                                type="button"
                                aria-expanded={isSelected}
                                onClick={() =>
                                  setSelectedDutyId((prev) => (prev === duty.id ? '' : duty.id))
                                }
                                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer group ${
                                  isSelected
                                    ? 'bg-[#0E1422] border-emerald-400/70 ring-1 ring-emerald-400/25'
                                    : prog.isCompleted
                                    ? 'bg-emerald-950/15 border-emerald-500/35 hover:border-emerald-400/60'
                                    : 'bg-[#070A12]/90 border-slate-800 hover:border-emerald-500/40 hover:bg-[#0E1422]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span
                                    className={`text-xs font-semibold line-clamp-2 leading-snug ${
                                      isSelected
                                        ? 'text-emerald-300'
                                        : 'text-slate-100 group-hover:text-emerald-300'
                                    }`}
                                  >
                                    {duty.name}
                                  </span>
                                  {isSelected ? (
                                    <ChevronDown className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5 transition-transform" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-300 shrink-0 mt-0.5 transition-colors" />
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                                  <span className="text-[10.5px] font-mono text-slate-400 break-words min-w-0">
                                    Lv {duty.level} · Patch {duty.patch}
                                    {duty.itemLevel ? ` · ilvl ${duty.itemLevel}` : ''}
                                    {collectibleCount > 0 && (
                                      <span className="text-teal-300/90">
                                        {' '}
                                        · {collectibleCount}{' '}
                                        {collectibleCount === 1 ? 'collectible' : 'collectibles'}
                                      </span>
                                    )}
                                  </span>
                                  <span
                                    className={`text-[11px] font-mono tabular-nums font-bold shrink-0 ${
                                      prog.total > 0 && prog.isCompleted
                                        ? 'text-emerald-300'
                                        : prog.total === 0 && !loadedLootTables[duty.id]
                                        ? 'text-slate-500'
                                        : 'text-emerald-300'
                                    }`}
                                  >
                                    {prog.total === 0 && !loadedLootTables[duty.id]
                                      ? 'Syncing...'
                                      : `${prog.collected} / ${prog.total}`}
                                  </span>
                                </div>

                                <div className="w-full h-1.5 rounded-full bg-[#06080d] border border-slate-800/80 overflow-hidden mt-2">
                                  <div
                                    className={`h-full rounded-full ${
                                      prog.total > 0 && prog.isCompleted
                                        ? 'bg-emerald-400'
                                        : 'bg-teal-400'
                                    }`}
                                    style={{ width: `${prog.percent}%` }}
                                  />
                                </div>
                              </button>

                              {/* Inline Full-Width Drawer immediately below the clicked card's row */}
                              {activeDuty && idx === drawerInsertAfterIndex && (
                                <div className="col-span-full rounded-xl border border-slate-700/90 bg-[#070A12]/95 overflow-hidden">
                                  {/* Full-Width Clickable Collapse Header Banner & Completion Bar */}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDutyId('')}
                                    aria-expanded="true"
                                    aria-label={`Collapse ${activeDuty.name} details`}
                                    title={`Click to collapse ${activeDuty.name}`}
                                    className="w-full text-left px-5 py-4 bg-[#0E1422]/85 border-b border-slate-800 space-y-3 cursor-pointer hover:bg-slate-900/75 transition-colors group focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400/50"
                                  >
                                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                                      <div className="space-y-1.5 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap text-xs">
                                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[10.5px] font-semibold uppercase tracking-wider text-emerald-300">
                                            {activeDuty.expansion}
                                          </span>
                                          <span className="text-slate-600" aria-hidden="true">·</span>
                                          <span className="text-slate-300 font-mono">
                                            {DUTY_TYPE_LABELS[activeDuty.dutyType]} · Lv{' '}
                                            {activeDuty.level} · Patch {activeDuty.patch}
                                            {activeDuty.itemLevel
                                              ? ` · ilvl ${activeDuty.itemLevel}`
                                              : ''}
                                          </span>
                                        </div>
                                        <h2 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                                          {activeDuty.name}
                                        </h2>
                                        {activeDuty.unlockNote && (
                                          <p className="text-xs text-slate-400 flex items-center gap-1.5">
                                            <MapPin className="w-3.5 h-3.5 text-emerald-400/85 shrink-0" />
                                            <span>{activeDuty.unlockNote}</span>
                                          </p>
                                        )}
                                      </div>

                                      {activeDutyProgress && (
                                        <div className="shrink-0 sm:text-right">
                                          <div className="text-[10px] uppercase tracking-[0.12em] text-slate-400 font-bold">
                                            Duty Completion
                                          </div>
                                          <div className="text-base font-mono tabular-nums font-bold text-slate-100">
                                            {activeDutyProgress.collected} /{' '}
                                            {activeDutyProgress.total}{' '}
                                            <span className="text-xs font-semibold text-emerald-300">
                                              ({activeDutyProgress.percent}%)
                                            </span>
                                          </div>
                                        </div>
                                      )}
                                    </div>

                                    {activeDutyProgress && (
                                      <div className="w-full h-1.5 rounded-full bg-[#070A12] border border-slate-800 overflow-hidden">
                                        <div
                                          className={`h-full rounded-full ${
                                            activeDutyProgress.isCompleted
                                              ? 'bg-emerald-400'
                                              : 'bg-gradient-to-r from-teal-500 to-emerald-400'
                                          }`}
                                          style={{ width: `${activeDutyProgress.percent}%` }}
                                        />
                                      </div>
                                    )}

                                    <div className="flex justify-center pt-0.5">
                                      <ChevronUp className="w-4 h-4 text-slate-400 group-hover:text-emerald-300 transition-colors" />
                                    </div>
                                  </button>

                                  <div className="p-5">
                                    {isLoadingDutyLoot && !activeDutyLoot ? (
                                      <div className="py-12 flex items-center justify-center gap-2.5 text-xs text-slate-400">
                                        <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                                        <span>Loading duty loot table...</span>
                                      </div>
                                    ) : !activeDutyLoot ? (
                                      <div className="py-10 text-center text-xs text-slate-500">
                                        No drop table loaded yet.
                                      </div>
                                    ) : (
                                    <div className="space-y-6">
                                      {/* SECTION 1: DUTY COLLECTIBLES & RARE DROPS (hidden completely whenever duty has 0 visible collectibles) */}
                                      {visibleRareDrops.length > 0 && (
                                        <div className="space-y-3">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                              <Gem className="w-4 h-4 text-amber-300" />
                                              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                                                Collectibles &amp; Rare Drops
                                              </h3>
                                            </div>
                                            <span className="text-xs font-mono tabular-nums text-slate-400">
                                              {visibleRareDrops.length}{' '}
                                              {visibleRareDrops.length === 1 ? 'collectible' : 'collectibles'}
                                            </span>
                                          </div>

                                          <div
                                            className={
                                              cardGridMode === 'grid'
                                                ? 'grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5'
                                                : 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-2.5'
                                            }
                                          >
                                            {visibleRareDrops.map((drop) => {
                                              const ownedLoc = findOwnedLocation(
                                                ownedItemLookup,
                                                drop.itemId,
                                                drop.name
                                              );
                                              const lowerName = drop.name.trim().toLowerCase();
                                              const resolvedMeta = resolvedIcons[lowerName];
                                              const isAutoUnlocked = isCollectibleUnlockedInSet(
                                                unlockedSet,
                                                drop.name,
                                                drop.itemId || resolvedMeta?.id
                                              );
                                              return (
                                                <CompendiumDropRow
                                                  key={drop.id}
                                                  name={drop.name}
                                                  itemId={drop.itemId}
                                                  directIcon={drop.icon}
                                                  subtitle={`${drop.dropSource}${drop.dropRateNote ? ` · ${drop.dropRateNote}` : ''}`}
                                                  badgeText={drop.category}
                                                  badgeClassName="bg-amber-500/15 text-amber-200 border-amber-500/35"
                                                  collectibleCategory={drop.category}
                                                  expansion={activeDuty.expansion}
                                                  patch={drop.patch || activeDuty.patch}
                                                  unobtainable={drop.unobtainable}
                                                  retiredPatch={drop.retiredPatch}
                                                  isConsumable={true}
                                                  ownedLocation={ownedLoc}
                                                  isUnlocked={isAutoUnlocked}
                                                  resolvedMeta={resolvedMeta}
                                                  isBatchResolving={resolvingBatchNames.has(lowerName)}
                                                  viewDensity={cardGridMode}
                                                  onInspect={handleInspectDrop}
                                                  onHoverDrop={handleHoverDrop}
                                                  onLeaveDrop={handleLeaveDrop}
                                                />
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}

                                      {/* SECTION 2: GEAR DROPS CARD GRID */}
                                      {activeDutyLoot.gearDrops.length > 0 && (
                                        <div
                                          className={`space-y-3 ${
                                            visibleRareDrops.length > 0
                                              ? 'pt-4 border-t border-slate-800'
                                              : ''
                                          }`}
                                        >
                                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                                            <div className="flex items-center gap-2">
                                              <Shield className="w-4 h-4 text-emerald-400" />
                                              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                                                Gear Drops
                                              </h3>
                                              <span className="text-xs font-mono tabular-nums text-slate-400">
                                                ({visibleGearDrops.length})
                                              </span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() => setSelectedRoleFilter('All')}
                                                className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                                  selectedRoleFilter === 'All'
                                                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                                                    : 'bg-[#0B101B] text-slate-400 border-slate-800 hover:text-slate-100'
                                                }`}
                                              >
                                                All Roles
                                              </button>
                                              {COMPENDIUM_ROLES.map((role) => (
                                                <button
                                                  key={role}
                                                  type="button"
                                                  onClick={() => setSelectedRoleFilter(role)}
                                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                                    selectedRoleFilter === role
                                                      ? ROLE_ACCENT_CLASS[role]
                                                      : 'bg-[#0B101B] text-slate-400 border-slate-800 hover:text-slate-100'
                                                  }`}
                                                >
                                                  {role}
                                                </button>
                                              ))}
                                            </div>
                                          </div>

                                          {visibleGearDrops.length === 0 ? (
                                            <div className="px-4 py-5 rounded-xl border border-slate-800 bg-[#0B101B]/70 text-xs text-slate-400">
                                              All matching role gear drops are already owned or
                                              filtered out.
                                            </div>
                                          ) : (
                                            <div
                                              className={
                                                cardGridMode === 'grid'
                                                  ? 'grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5'
                                                  : 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-2.5'
                                              }
                                            >
                                              {visibleGearDrops.map((gear) => {
                                                const ownedLoc = findOwnedLocation(
                                                  ownedItemLookup,
                                                  gear.itemId,
                                                  gear.name,
                                                  gear.cofferMatch
                                                );
                                                const lowerName = gear.name.trim().toLowerCase();
                                                const resolvedMeta = resolvedIcons[lowerName];
                                                return (
                                                  <CompendiumDropRow
                                                    key={gear.id}
                                                    name={gear.name}
                                                    itemId={gear.itemId}
                                                    directIcon={gear.icon}
                                                    subtitle={`${gear.slot} · ${deriveCleanGearSetLabel(
                                                      gear.name,
                                                      gear.role,
                                                      gear.dropSource,
                                                      activeDuty.name
                                                    )}`}
                                                    badgeText={gear.role}
                                                    badgeClassName={ROLE_ACCENT_CLASS[gear.role]}
                                                    itemLevel={gear.itemLevel}
                                                    gearSlot={gear.slot}
                                                    expansion={activeDuty.expansion}
                                                    patch={activeDuty.patch}
                                                    unobtainable={gear.unobtainable}
                                                    retiredPatch={gear.retiredPatch}
                                                    isConsumable={false}
                                                    ownedLocation={ownedLoc}
                                                    isUnlocked={false}
                                                    resolvedMeta={resolvedMeta}
                                                    isBatchResolving={resolvingBatchNames.has(lowerName)}
                                                    viewDensity={cardGridMode}
                                                    onInspect={handleInspectDrop}
                                                    onHoverDrop={handleHoverDrop}
                                                    onLeaveDrop={handleLeaveDrop}
                                                  />
                                                );
                                              })}
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {visibleRareDrops.length === 0 &&
                                        activeDutyLoot.gearDrops.length === 0 && (
                                          <div className="px-4 py-8 rounded-xl border border-slate-800/70 bg-[#0B101B]/60 text-center text-xs text-slate-500">
                                            {activeDutyLoot.rareDrops.length > 0
                                              ? 'All drops for this duty are already collected or filtered out.'
                                              : 'No equippable gear or collectible drops for this duty.'}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                      );
                    })}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}

      {/* SUB-TAB 2: COLLECTIBLES */}
      {subTab === 'by_category' && (
        <div className="space-y-5">
          {/* EXTREME TRIAL MOUNT PITY RADAR (Moved from Relic Planner, shown for All or Mounts) */}
          {(selectedCategory === 'All' || selectedCategory === 'Mounts') &&
            (displayedExTotems.length > 0 || (selectedExpansion === 'All' && !searchQuery.trim())) && (
              <section
                className={`rounded-2xl border overflow-hidden transition-colors ${
                  isDarkMode
                    ? isExRadarExpanded
                      ? 'bg-[#0B101B] border-emerald-500/40'
                      : 'bg-[#0B101B]/95 border-slate-800/90 hover:border-emerald-500/35'
                    : 'bg-white border-slate-200'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExRadarExpanded}
                  onClick={() => setIsExRadarExpanded((v) => !v)}
                  className={`w-full px-5 py-4 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                    isDarkMode
                      ? `hover:bg-[#0E1422] ${isExRadarExpanded ? 'border-b border-slate-800/80' : ''}`
                      : `hover:bg-slate-50 ${isExRadarExpanded ? 'border-b border-slate-200' : ''}`
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-xl bg-[#070A12] border border-slate-800 text-emerald-400 shrink-0">
                      <Footprints className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-white">
                          Extreme Trial Mount Pity Radar
                        </h2>
                        <span className="text-xs font-mono tabular-nums text-emerald-300 font-semibold">
                          {exRadarSummary.unlockedCount} / {exRadarSummary.totalTrials} Unlocked
                        </span>
                        {exRadarSummary.leftoverCount > 0 && (
                          <span className="text-[11px] font-mono tabular-nums text-emerald-300">
                            · {exRadarSummary.leftoverCount} leftover stack{exRadarSummary.leftoverCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        Auto-detected mounts from Dalamud sync &amp; whistles in storage alongside X / 99 totem progress.
                      </p>
                    </div>
                  </div>

                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isExRadarExpanded ? 'rotate-180 text-emerald-300' : 'text-slate-400'
                    }`}
                  />
                </button>

                {isExRadarExpanded && (
                  <div className="p-5 space-y-4">
                    {selectedExpansion === 'All' && !searchQuery.trim() && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-slate-400">
                          {showAllExTrials
                            ? `Showing all ${scannedExTotems.length} Extreme Trials`
                            : `Focused mode · ${displayedExTotems.length} active or unfinished trial${displayedExTotems.length === 1 ? '' : 's'}`}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowAllExTrials((v) => !v);
                          }}
                          className={`h-8 inline-flex items-center px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            showAllExTrials
                              ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                              : 'bg-[#070A12] text-slate-300 hover:text-white border-slate-800 hover:border-emerald-500/35'
                          }`}
                        >
                          {showAllExTrials
                            ? 'Hide Completed (0 Totems)'
                            : `Show All ${scannedExTotems.length} EX Trials`}
                        </button>
                      </div>
                    )}

                    {displayedExTotems.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-500">
                        {selectedExpansion === 'All' && !searchQuery.trim() && !showAllExTrials
                          ? `All ${scannedExTotems.length} Extreme Trial mounts are unlocked with 0 leftover totems in storage. Click "Show All ${scannedExTotems.length} EX Trials" to view completed trials.`
                          : 'No Extreme Trials match your active expansion or search filter.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {displayedExTotems.map((totem) => {
                          const pct = Math.min(
                            100,
                            Math.round((totem.ownedCount / totem.totemsNeededForMount) * 100)
                          );
                          const isReadyForMount =
                            !totem.isMountObtained && totem.ownedCount >= totem.totemsNeededForMount;

                          return (
                            <div
                              key={totem.id}
                              className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors ${
                                totem.isMountObtained
                                  ? 'bg-emerald-950/15 border-emerald-500/35'
                                  : isReadyForMount
                                  ? 'bg-teal-950/15 border-teal-500/45'
                                  : totem.ownedCount > 0
                                  ? 'bg-[#0E1422] border-slate-700'
                                  : 'bg-[#070A12]/90 border-slate-800'
                              }`}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleInspectExTotem(totem)}
                                  className="flex items-start gap-2.5 min-w-[160px] flex-1 text-left cursor-pointer group"
                                  title={`Click to inspect ${totem.totemName}`}
                                >
                                  <FFXIVItemIcon
                                    icon={totem.icon}
                                    name={totem.totemName}
                                    itemId={totem.itemId}
                                    category="Raid Totem & Token"
                                    sizeClassName="w-9 h-9"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[10.5px] flex flex-wrap items-center gap-1.5 text-slate-400">
                                      <span
                                        className={
                                          totem.isMountObtained
                                            ? 'text-emerald-400 font-semibold'
                                            : 'text-teal-300 font-semibold'
                                        }
                                      >
                                        {totem.expansion}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>{totem.patch}</span>
                                    </div>
                                    <div className="text-xs font-bold break-words text-slate-100 group-hover:underline">
                                      {totem.mountName}
                                    </div>
                                    <div className="text-[11px] break-words text-slate-400">
                                      {totem.trialName}
                                    </div>
                                  </div>
                                </button>

                                <div className="text-right font-mono tabular-nums min-w-0 max-w-full">
                                  <div
                                    className={`text-sm font-bold ${
                                      totem.isMountObtained
                                        ? 'text-emerald-400'
                                        : totem.ownedCount >= totem.totemsNeededForMount
                                        ? 'text-teal-300'
                                        : totem.ownedCount > 0
                                        ? 'text-amber-300'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {totem.ownedCount} / {totem.totemsNeededForMount}
                                  </div>
                                  <div className="text-[10px] text-slate-500 break-words">
                                    {totem.totemName}
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-900">
                                  <div
                                    className={`h-full transition-all duration-200 ${
                                      totem.isMountObtained
                                        ? 'bg-emerald-500'
                                        : totem.ownedCount >= totem.totemsNeededForMount
                                        ? 'bg-teal-400'
                                        : 'bg-teal-500'
                                    }`}
                                    style={{ width: `${totem.isMountObtained ? 100 : pct}%` }}
                                  />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                                  <div className="flex flex-wrap items-center gap-1 min-w-0">
                                    {totem.locations.length === 0 ? (
                                      <span className="text-slate-500">
                                        0 in storage · {totem.vendorNpc}
                                      </span>
                                    ) : (
                                      totem.locations.map((loc, idx) => (
                                        <span
                                          key={idx}
                                          className={`px-1.5 py-0.5 rounded font-medium border ${getLocationBadgeStyle(
                                            loc.location,
                                            !!loc.isRetainer,
                                            true
                                          )}`}
                                        >
                                          {loc.label}:{' '}
                                          <strong className="font-mono tabular-nums">
                                            {loc.quantity}x
                                          </strong>
                                        </span>
                                      ))
                                    )}
                                  </div>

                                  {totem.isMountObtained && (
                                    <span
                                      title={
                                        totem.mountUnlockSource === 'whistle_in_bag'
                                          ? 'Mount whistle detected in your storage'
                                          : 'Mount unlocked on character (auto-synced via Dalamud)'
                                      }
                                      className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold border flex items-center gap-1 whitespace-nowrap shrink-0 bg-emerald-600/25 border-emerald-400/60 text-emerald-200"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Mount Unlocked</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

          <section className="rounded-2xl border border-slate-800/90 bg-[#0B101B]/95 p-5 space-y-5">
            {/* Collectibles Summary Header + Progress (category filtering handled by main filter bar dropdown) */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                {(() => {
                  const ActiveCatIcon =
                    selectedCategory === 'All' ? Gem : getCategoryIcon(selectedCategory);
                  return (
                    <div className="p-2 rounded-xl bg-[#070A12] border border-slate-800 text-emerald-400 shrink-0">
                      <ActiveCatIcon className="w-4 h-4" />
                    </div>
                  );
                })()}
                <div>
                  <h2 className="text-base font-bold text-white">
                    {selectedCategory === 'All' ? 'All Account Collectibles' : selectedCategory}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Account-wide Mounts, Minions, Orchestrion Rolls, Triple Triad Cards &amp; Fashion Accessories.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-[0.12em] text-slate-400 font-bold">
                    Collectibles Progress
                  </div>
                  <div className="text-sm font-mono tabular-nums font-bold text-slate-100">
                    {categoryStats.collected} / {categoryStats.total}{' '}
                    <span className="text-xs text-emerald-300 font-semibold">
                      ({categoryStats.percent}%)
                    </span>
                  </div>
                </div>
                <div className="w-28 h-2 rounded-full bg-[#070A12] border border-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{ width: `${categoryStats.percent}%` }}
                  />
                </div>
              </div>
            </div>

            {isLoadingCategories && !categoryCollectibles ? (
              <div className="py-16 flex items-center justify-center gap-2.5 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Loading collectibles catalog...</span>
              </div>
            ) : filteredCategoryItems.length === 0 ? (
              <div className="py-14 text-center space-y-1.5">
                <p className="text-sm font-semibold text-slate-300">No matching collectibles</p>
                <p className="text-xs text-slate-500">
                  Try adjusting your expansion, category, or search filter.
                </p>
              </div>
            ) : (
              <>
                <div
                  className={
                    cardGridMode === 'grid'
                      ? 'grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5'
                      : 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-2.5'
                  }
                >
                  {visibleCategoryItems.map((drop) => {
                    const ownedLoc = findOwnedLocation(ownedItemLookup, drop.itemId, drop.name);
                    const lowerName = drop.name.trim().toLowerCase();
                    const resolvedMeta = resolvedIcons[lowerName];
                    const isAutoUnlocked = isCollectibleUnlockedInSet(
                      unlockedSet,
                      drop.name,
                      drop.itemId || resolvedMeta?.id
                    );
                    return (
                      <CompendiumDropRow
                        key={`cat-${drop.id}`}
                        name={drop.name}
                        itemId={drop.itemId}
                        directIcon={drop.icon}
                        subtitle={`${drop.expansion} · ${drop.dutyName} · ${drop.dropSource}`}
                        badgeText={drop.category}
                        badgeClassName="bg-teal-500/10 text-teal-200 border-teal-500/30"
                        collectibleCategory={drop.category}
                        expansion={drop.expansion}
                        patch={drop.patch || dutyPatchById.get(drop.dutyId)}
                        unobtainable={drop.unobtainable}
                        retiredPatch={drop.retiredPatch}
                        isConsumable={true}
                        ownedLocation={ownedLoc}
                        isUnlocked={isAutoUnlocked}
                        resolvedMeta={resolvedMeta}
                        isBatchResolving={resolvingBatchNames.has(lowerName)}
                        viewDensity={cardGridMode}
                        onInspect={handleInspectDrop}
                        onHoverDrop={handleHoverDrop}
                        onLeaveDrop={handleLeaveDrop}
                      />
                    );
                  })}
                </div>
                {hasMoreCollectibles && (
                  <div className="mt-4 p-3.5 rounded-xl border border-slate-800 bg-[#070A12]/90 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
                    <span>
                      Showing{' '}
                      <strong className="font-mono tabular-nums text-slate-100">
                        {visibleCategoryItems.length.toLocaleString()}
                      </strong>{' '}
                      of{' '}
                      <strong className="font-mono tabular-nums text-slate-100">
                        {filteredCategoryItems.length.toLocaleString()}
                      </strong>{' '}
                      collectibles
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleCollectiblesCount((prev) =>
                            Math.min(prev + COLLECTIBLES_BATCH_SIZE, filteredCategoryItems.length)
                          )
                        }
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 transition-colors cursor-pointer"
                      >
                        Load More (+
                        {Math.min(
                          COLLECTIBLES_BATCH_SIZE,
                          filteredCategoryItems.length - visibleCategoryItems.length
                        )}
                        )
                      </button>
                      {filteredCategoryItems.length - visibleCategoryItems.length >
                        COLLECTIBLES_BATCH_SIZE && (
                        <button
                          type="button"
                          onClick={() => setVisibleCollectiblesCount(filteredCategoryItems.length)}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-800 bg-[#0E1422] text-slate-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
                        >
                          Show All ({filteredCategoryItems.length.toLocaleString()})
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 2: COLLECTIBLES BY CATEGORY (End of CompendiumView tabs) */}
      {hoveredSlotState && (
        <ItemHoverTooltip
          slot={hoveredSlotState.slot}
          anchorRect={hoveredSlotState.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};
