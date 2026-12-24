import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronsDown,
  ChevronsUp,
  Circle,
  Compass,
  Cpu,
  ExternalLink,
  FlaskConical,
  Gem,
  HeartPulse,
  LayoutGrid,
  PackageCheck,
  Rows3,
  Search,
  Shield,
  Swords,
  X,
} from 'lucide-react';
import { FFXIVItem, InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { SyncedQuestState } from '../utils/completionistProgressManager';
import { SyncedCurrencyBalances } from '../utils/currencyTracker';
import { ExpansionName } from '../data/relicSeriesData';
import {
  BOZJA_LOST_ACTIONS,
  BOZJA_LOST_ACTION_CATEGORIES,
  BOZJA_MATERIALS,
  BOZJA_MAX_HONOR_RANK,
  BOZJA_MAX_RESISTANCE_RANK,
  BOZJA_MILESTONES,
  EUREKA_LOGOS_ACTIONS,
  EUREKA_MATERIALS,
  EUREKA_MAX_ELEMENTAL_LEVEL,
  EUREKA_MAX_MAGICITE_SLOTS,
  EUREKA_MILESTONES,
  FIELD_OPERATION_ZONES,
  FieldOperationMaterialDef,
  FieldOperationZoneId,
  LogosActionCategory,
  LostActionCategory,
  LostActionDef,
  OCCULT_MATERIALS,
  OCCULT_MAX_KNOWLEDGE_LEVEL,
  OCCULT_MILESTONES,
  PHANTOM_JOBS,
  buildFieldOpInspectableItem,
  buildInventoryCountById,
  buildInventoryCountByName,
  getBozjanClusterWalletCount,
  getLostActionFragmentCount,
  getLostActionSourceFragments,
  getOwnedQuantityByName,
} from '../utils/fieldOperationsData';
import { fetchXivStatusIconUrlsByExactName } from '../utils/fieldActionIcons';
import { deriveFieldOperationsSyncSummary } from '../utils/fieldOperationsManager';
import { formatSlotLocationLabel, getItemLocations } from '../utils/locationHelper';
import { prewarmItemInspector } from '../utils/itemInspectorPrewarm';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { PageHeader } from './PageHeader';
import { FieldActionIcon } from './FieldActionIcon';
import { FieldActionHoverTooltip } from './FieldActionHoverTooltip';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { ThemedSelect } from './ThemedSelect';
import { InspectedFieldActionTarget } from './FieldActionDetailModal';
import { FieldOperationMapPanel } from './FieldOperationMapPanel';

interface FieldOperationsViewProps {
  inventory: InventorySlot[];
  character?: LodestoneCharacter | null;
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  syncedQuestState?: SyncedQuestState | null;
  syncedCurrencies?: SyncedCurrencyBalances | null;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onInspectAction: (target: InspectedFieldActionTarget) => void;
  onJumpToRelicSeries: (seriesId: string, expansion: ExpansionName) => void;
  isDarkMode?: boolean;
}

const BA_SPECIAL_BODY_ITEMS = [
  { name: "Kirin's Osode of Fending", shortLabel: 'Fending', costLabel: '2× Cryptic Seal' },
  { name: "Kirin's Osode of Maiming", shortLabel: 'Maiming', costLabel: '2× Cryptic Seal' },
  { name: "Kirin's Osode of Striking", shortLabel: 'Striking', costLabel: '2× Cryptic Seal' },
  { name: "Kirin's Osode of Scouting", shortLabel: 'Scouting', costLabel: '2× Cryptic Seal' },
  { name: "Kirin's Osode of Aiming", shortLabel: 'Aiming', costLabel: '2× Cryptic Seal' },
  { name: 'Vermilion Cloak of Casting', shortLabel: 'Casting', costLabel: '3× Damascene Cloth' },
  { name: 'Vermilion Cloak of Healing', shortLabel: 'Healing', costLabel: '3× Damascene Cloth' },
] as const;

const LOST_CATEGORY_OPTIONS: ('All' | LostActionCategory)[] = [
  'All',
  ...BOZJA_LOST_ACTION_CATEGORIES,
];

const LOST_CATEGORY_META: Record<
  LostActionCategory,
  {
    Icon: React.ComponentType<{ className?: string }>;
    iconClass: string;
    badgeClass: string;
  }
> = {
  Offensive: {
    Icon: Swords,
    iconClass: 'text-red-400',
    badgeClass: 'bg-red-500/15 border-red-500/40 text-red-400',
  },
  Defensive: {
    Icon: Shield,
    iconClass: 'text-blue-400',
    badgeClass: 'bg-blue-500/15 border-blue-500/40 text-blue-400',
  },
  Restorative: {
    Icon: HeartPulse,
    iconClass: 'text-emerald-400',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400',
  },
  Beneficial: {
    Icon: ChevronsUp,
    iconClass: 'text-cyan-400',
    badgeClass: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400',
  },
  Tactical: {
    Icon: Compass,
    iconClass: 'text-amber-300',
    badgeClass: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
  },
  Detrimental: {
    Icon: ChevronsDown,
    iconClass: 'text-purple-400',
    badgeClass: 'bg-purple-500/15 border-purple-500/40 text-purple-400',
  },
  'Item-Related': {
    Icon: FlaskConical,
    iconClass: 'text-teal-400',
    badgeClass: 'bg-teal-500/15 border-teal-500/40 text-teal-400',
  },
};

function getFieldOpCardSurfaceClass(owned: boolean, isDarkMode: boolean): string {
  if (owned) {
    return isDarkMode
      ? 'bg-[#08100C] border-lime-500/35 hover:border-lime-400/75 hover:bg-lime-950/25'
      : 'bg-lime-50/50 border-lime-300 hover:border-lime-500';
  }
  return isDarkMode
    ? 'bg-[#070A12] border-slate-800/90 hover:border-lime-500/45 hover:bg-[#0B1117]'
    : 'bg-white border-slate-200 hover:border-lime-400';
}

const LOGOS_CATEGORY_OPTIONS: ('All' | LogosActionCategory)[] = [
  'All',
  'Wisdom',
  'Offensive',
  'Defensive',
  'Restorative',
  'Tactical',
];

type ActionViewMode = 'compact' | 'detailed';
type ActionSortMode = 'owned_desc' | 'rank_asc' | 'alpha_asc' | 'category';
type LostActionSortMode =
  | 'cache_order'
  | 'usable_desc'
  | 'fragments_desc'
  | 'combined_desc'
  | 'rank_asc'
  | 'alpha_asc';
type LostStockFilter = 'all' | 'usable' | 'fragments' | 'ready' | 'discovered' | 'undiscovered';

const LOST_SORT_OPTIONS = [
  { value: 'cache_order', label: 'In-Game Cache Order' },
  { value: 'usable_desc', label: 'Usable Stock (Cache + Holster)' },
  { value: 'fragments_desc', label: 'Unappraised Fragments (High → Low)' },
  { value: 'combined_desc', label: 'All Stock (Cache + Holster + Fragments)' },
  { value: 'rank_asc', label: 'Resistance Rank (Low → High)' },
  { value: 'alpha_asc', label: 'Alphabetical (A → Z)' },
];

const LOST_STOCK_FILTER_OPTIONS = [
  { value: 'all', label: 'All Actions' },
  { value: 'usable', label: 'Usable Stock (Cache + Holster)' },
  { value: 'fragments', label: 'Unappraised Fragments Ready' },
  { value: 'ready', label: 'Any Stock or Fragments' },
  { value: 'discovered', label: 'Discovered Only' },
  { value: 'undiscovered', label: 'Undiscovered Only' },
];

const ACTION_SORT_OPTIONS = [
  { value: 'owned_desc', label: 'Logograms Owned (High → Low)' },
  { value: 'rank_asc', label: 'Elemental Level (Low → High)' },
  { value: 'alpha_asc', label: 'Alphabetical (A → Z)' },
  { value: 'category', label: 'Category' },
];

const LOST_CATEGORY_ORDER: Record<LostActionCategory, number> = {
  Offensive: 0,
  Defensive: 1,
  Restorative: 2,
  Beneficial: 3,
  Tactical: 4,
  Detrimental: 5,
  'Item-Related': 6,
};

const LOGOS_CATEGORY_ORDER: Record<LogosActionCategory, number> = {
  Wisdom: 0,
  Offensive: 1,
  Defensive: 2,
  Restorative: 3,
  Tactical: 4,
};

type BozjaHonorKey = 'valor' | 'fortitude' | 'succor';
type BozjaHonorStatusName = 'Ray of Valor' | 'Ray of Fortitude' | 'Ray of Succor';

const RayEmblemSvg: React.FC<{ honorKey: BozjaHonorKey; className?: string }> = ({
  honorKey,
  className = 'w-7 h-7',
}) => {
  if (honorKey === 'valor') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]`}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="11" fill="#991b1b" stroke="#fca5a5" strokeWidth="1.25" />
        <circle cx="12" cy="12" r="9.25" fill="#dc2626" />
        {/* White diagonal sword (bottom-left hilt to top-right tip) */}
        <path
          d="M17.8 6.2L16.3 9.9L11.4 14.8L9.2 12.6L14.1 7.7L17.8 6.2Z"
          fill="#ffffff"
        />
        <path
          d="M7.6 11.4L12.6 16.4L11.4 17.6L6.4 12.6L7.6 11.4Z"
          fill="#ffffff"
        />
        <path
          d="M9.1 14.9L6.7 17.3L5.8 16.4L8.2 14.0L9.1 14.9Z"
          fill="#ffffff"
        />
        <circle cx="6.2" cy="17.8" r="1.15" fill="#ffffff" />
      </svg>
    );
  }

  if (honorKey === 'fortitude') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]`}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="11" fill="#1e40af" stroke="#93c5fd" strokeWidth="1.25" />
        <circle cx="12" cy="12" r="9.25" fill="#2563eb" />
        {/* White heater shield */}
        <path
          d="M7.2 6.8H16.8V11.3C16.8 14.65 14.7 17.05 12 18.45C9.3 17.05 7.2 14.65 7.2 11.3V6.8Z"
          fill="#ffffff"
        />
        <path
          d="M12 8.2V16.65C13.85 15.6 15.2 13.8 15.2 11.3V8.2H12Z"
          fill="#dbeafe"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]`}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="11" fill="#166534" stroke="#86efac" strokeWidth="1.25" />
      <circle cx="12" cy="12" r="9.25" fill="#16a34a" />
      {/* White 4-way healing cross */}
      <path
        d="M10.25 6.3H13.75V10.25H17.7V13.75H13.75V17.7H10.25V13.75H6.3V10.25H10.25V6.3Z"
        fill="#ffffff"
      />
    </svg>
  );
};

const HonorBuffIcon: React.FC<{
  honorKey: BozjaHonorKey;
  label: string;
  statusName: BozjaHonorStatusName;
  stacks?: number | null;
}> = ({ honorKey, label, statusName, stacks }) => {
  const [urls, setUrls] = useState<string[]>([]);
  const [urlIdx, setUrlIdx] = useState(0);
  const [isResolving, setIsResolving] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setUrls([]);
    setUrlIdx(0);
    setIsResolving(true);
    fetchXivStatusIconUrlsByExactName(statusName, stacks)
      .then((resolved) => {
        if (!cancelled && resolved.length > 0) {
          setUrls(resolved);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsResolving(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [statusName, stacks]);

  const activeStatusUrl = urlIdx < urls.length ? urls[urlIdx] : null;

  if (activeStatusUrl) {
    const stackTooltip =
      typeof stacks === 'number' && stacks > 0 ? `${statusName} (${stacks})` : statusName;
    return (
      <div className="w-11 h-11 flex items-center justify-center shrink-0">
        <img
          src={activeStatusUrl}
          alt={`${stackTooltip} (${label}) official status icon`}
          title={stackTooltip}
          onError={() => setUrlIdx((prev) => prev + 1)}
          className="w-11 h-11 object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]"
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  if (isResolving) {
    return (
      <span
        className="w-11 h-11 rounded-md bg-slate-800/60 shrink-0 animate-pulse"
        aria-hidden="true"
      />
    );
  }

  return <RayEmblemSvg honorKey={honorKey} className="w-11 h-11" />;
};

function getLogosElementalRank(primaryLogograms: string[]): number {
  return primaryLogograms.includes('Obscure Logogram') ? 50 : 35;
}

const normalizeActionKey = (value?: string | null): string =>
  (value || '').trim().toLowerCase().replace(/\s+/g, ' ');

const LOST_ACTION_BY_NORMALIZED_NAME = new Map<string, LostActionDef>();
const LOST_ACTION_BY_MYC_ID = new Map<number, LostActionDef>();
const LOST_ACTION_BY_ACTION_ID = new Map<number, LostActionDef>();
for (const act of BOZJA_LOST_ACTIONS) {
  LOST_ACTION_BY_NORMALIZED_NAME.set(normalizeActionKey(act.name), act);
  if (act.mycItemId) LOST_ACTION_BY_MYC_ID.set(act.mycItemId, act);
  if (act.actionId) LOST_ACTION_BY_ACTION_ID.set(act.actionId, act);
}

function resolveLostActionForHolsterEntry(entry: {
  name?: string;
  mycItemId?: number;
  actionId?: number;
  itemId?: number;
}): LostActionDef | null {
  if (entry.mycItemId && LOST_ACTION_BY_MYC_ID.has(entry.mycItemId)) {
    return LOST_ACTION_BY_MYC_ID.get(entry.mycItemId) || null;
  }
  if (entry.actionId && LOST_ACTION_BY_ACTION_ID.has(entry.actionId)) {
    return LOST_ACTION_BY_ACTION_ID.get(entry.actionId) || null;
  }
  if (entry.itemId && LOST_ACTION_BY_ACTION_ID.has(entry.itemId)) {
    return LOST_ACTION_BY_ACTION_ID.get(entry.itemId) || null;
  }
  const norm = normalizeActionKey(entry.name);
  if (norm && LOST_ACTION_BY_NORMALIZED_NAME.has(norm)) {
    return LOST_ACTION_BY_NORMALIZED_NAME.get(norm) || null;
  }
  return null;
}

// ---------------------------------------------------------------------------
// FIELD OPERATION ARMOR SETS CATALOG & LIVE STORAGE MATCHER
// ---------------------------------------------------------------------------

type FieldOpArmorRoleId =
  | 'fending'
  | 'maiming'
  | 'striking'
  | 'scouting'
  | 'aiming'
  | 'casting'
  | 'healing';

type FieldOpArmorSlotKey = 'head' | 'body' | 'hands' | 'legs' | 'feet';

interface FieldOpArmorCandidate {
  itemId: number;
  name: string;
  iconCode: string;
  itemLevel: number;
  slotBonus?: string;
}

interface FieldOpArmorTierDef {
  id: string;
  zoneId: FieldOperationZoneId;
  expansion: ExpansionName;
  label: string;
  shortLabel: string;
  itemLevelLabel: string;
  bonusBadge: string;
  requirementNote: string;
  currencies: Array<{ name: string; note: string }>;
  roles: Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>>;
}

const ARMOR_ROLE_LIST: Array<{
  id: FieldOpArmorRoleId;
  label: string;
  jobs: string;
}> = [
  { id: 'fending', label: 'Fending', jobs: 'PLD · WAR · DRK · GNB' },
  { id: 'maiming', label: 'Maiming', jobs: 'DRG · RPR' },
  { id: 'striking', label: 'Striking', jobs: 'MNK · SAM' },
  { id: 'scouting', label: 'Scouting', jobs: 'NIN · VPR' },
  { id: 'aiming', label: 'Aiming', jobs: 'BRD · MCH · DNC' },
  { id: 'casting', label: 'Casting', jobs: 'BLM · SMN · RDM · PCT' },
  { id: 'healing', label: 'Healing', jobs: 'WHM · SCH · AST · SGE' },
];

const ARMOR_SLOT_META: Array<{ key: FieldOpArmorSlotKey; label: string }> = [
  { key: 'head', label: 'Head' },
  { key: 'body', label: 'Body' },
  { key: 'hands', label: 'Hands' },
  { key: 'legs', label: 'Legs' },
  { key: 'feet', label: 'Feet' },
];

const CONTIGUOUS_ROLE_ORDER: FieldOpArmorRoleId[] = [
  'fending',
  'maiming',
  'striking',
  'aiming',
  'scouting',
  'healing',
  'casting',
];

function xivIconUrl(iconCode: string): string {
  if (!iconCode) return '';
  return `https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F${encodeURIComponent(iconCode)}_hr1.tex&format=png`;
}

type RawRoleBlockSpec = [
  FieldOpArmorRoleId,
  readonly [string, string, string, string, string],
  readonly [string, string, string, string, string],
];

const OCCULT_ARCANAUT_BLOCKS: readonly [
  FieldOpArmorRoleId,
  number,
  readonly [string, string, string, string, string],
  readonly [string, string, string, string, string],
][] = [
  [
    'fending',
    47758,
    ['Pelt of Fending', 'Vest of Fending', 'Armlets of Fending', 'Loincloth of Fending', 'Feet of Fending'],
    ['056000/056815', '057000/057207', '056000/056322', '057000/057732', '057000/057824'],
  ],
  [
    'maiming',
    47773,
    ['Pelt of Maiming', 'Vest of Maiming', 'Armlets of Maiming', 'Loincloth of Maiming', 'Feet of Maiming'],
    ['056000/056816', '057000/057208', '056000/056323', '057000/057733', '057000/057825'],
  ],
  [
    'striking',
    47788,
    ['Bicorne of Striking', 'Justaucorps of Striking', 'Gloves of Striking', 'Slops of Striking', 'Boots of Striking'],
    ['056000/056819', '057000/057211', '056000/056326', '057000/057736', '057000/057828'],
  ],
  [
    'aiming',
    47803,
    ['Bicorne of Aiming', 'Justaucorps of Aiming', 'Gloves of Aiming', 'Slops of Aiming', 'Boots of Aiming'],
    ['056000/056820', '057000/057212', '056000/056327', '057000/057737', '057000/057829'],
  ],
  [
    'scouting',
    47818,
    ['Bicorne of Scouting', 'Justaucorps of Scouting', 'Gloves of Scouting', 'Slops of Scouting', 'Boots of Scouting'],
    ['056000/056821', '057000/057213', '056000/056328', '057000/057738', '057000/057830'],
  ],
  [
    'healing',
    47833,
    ['Sugarloaf Hat of Healing', 'Robe of Healing', 'Wristgloves of Healing', 'Skirt of Healing', 'Boots of Healing'],
    ['056000/056817', '057000/057209', '056000/056324', '057000/057734', '057000/057826'],
  ],
  [
    'casting',
    47848,
    ['Sugarloaf Hat of Casting', 'Robe of Casting', 'Wristgloves of Casting', 'Skirt of Casting', 'Boots of Casting'],
    ['056000/056818', '057000/057210', '056000/056325', '057000/057735', '057000/057827'],
  ],
];

function buildOccultArcanautRoles(
  offset: 0 | 5 | 10,
  suffix: '' | ' +1' | ' +2',
  specialAttrPerPiece: number
): Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>> {
  const result = {} as Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>>;
  for (const [roleId, baseId, pieceNames, icons] of OCCULT_ARCANAUT_BLOCKS) {
    result[roleId] = {
      head: [
        {
          itemId: baseId + offset,
          name: `Arcanaut's ${pieceNames[0]}${suffix}`,
          iconCode: icons[0],
          itemLevel: 745,
          slotBonus: `+${specialAttrPerPiece} Special`,
        },
      ],
      body: [
        {
          itemId: baseId + offset + 1,
          name: `Arcanaut's ${pieceNames[1]}${suffix}`,
          iconCode: icons[1],
          itemLevel: 745,
          slotBonus: `+${specialAttrPerPiece} Special`,
        },
      ],
      hands: [
        {
          itemId: baseId + offset + 2,
          name: `Arcanaut's ${pieceNames[2]}${suffix}`,
          iconCode: icons[2],
          itemLevel: 745,
          slotBonus: `+${specialAttrPerPiece} Special`,
        },
      ],
      legs: [
        {
          itemId: baseId + offset + 3,
          name: `Arcanaut's ${pieceNames[3]}${suffix}`,
          iconCode: icons[3],
          itemLevel: 745,
          slotBonus: `+${specialAttrPerPiece} Special`,
        },
      ],
      feet: [
        {
          itemId: baseId + offset + 4,
          name: `Arcanaut's ${pieceNames[4]}${suffix}`,
          iconCode: icons[4],
          itemLevel: 745,
          slotBonus: `+${specialAttrPerPiece} Special`,
        },
      ],
    };
  }
  return result;
}

const BOZJAN_BLOCKS: readonly RawRoleBlockSpec[] = [
  ['fending', ['Hood of Fending', 'Coat of Fending', 'Gloves of Fending', 'Breeches of Fending', 'Boots of Fending'], ['041000/041800', '043000/043524', '044000/044794', '047000/047707', '049000/049252']],
  ['maiming', ['Cap of Maiming', 'Coat of Maiming', 'Gloves of Maiming', 'Breeches of Maiming', 'Boots of Maiming'], ['041000/041504', '043000/043525', '044000/044796', '047000/047709', '049000/049254']],
  ['striking', ['Goggles of Striking', 'Gilet of Striking', 'Armguards of Striking', 'Poleyns of Striking', 'Boots of Striking'], ['041000/041801', '043000/043526', '044000/044797', '047000/047710', '049000/049255']],
  ['aiming', ['Hood of Aiming', 'Gilet of Aiming', 'Armguards of Aiming', 'Poleyns of Aiming', 'Boots of Aiming'], ['041000/041802', '043000/043527', '044000/044798', '047000/047711', '049000/049256']],
  ['scouting', ['Goggles of Scouting', 'Gilet of Scouting', 'Wristwraps of Scouting', 'Poleyns of Scouting', 'Boots of Scouting'], ['040000/040985', '043000/043528', '044000/044799', '047000/047712', '049000/049257']],
  ['healing', ['Cap of Healing', 'Coat of Healing', 'Halfgloves of Healing', 'Trousers of Healing', 'Boots of Healing'], ['041000/041503', '043000/043921', '044000/044795', '047000/047708', '049000/049253']],
  ['casting', ['Cap of Casting', 'Coat of Casting', 'Halfgloves of Casting', 'Trousers of Casting', 'Boots of Casting'], ['041000/041502', '043000/043920', '044000/044793', '047000/047706', '049000/049251']],
];

const LAWS_ORDER_BLOCKS: readonly RawRoleBlockSpec[] = [
  ['fending', ['Helm of Fending', 'Mail of Fending', 'Gauntlets of Fending', 'Cuisses of Fending', 'Sollerets of Fending'], ['040000/040374', '048000/048211', '048000/048832', '047000/047753', '047000/047244']],
  ['maiming', ['Helm of Maiming', 'Mail of Maiming', 'Gauntlets of Maiming', 'Cuisses of Maiming', 'Sollerets of Maiming'], ['040000/040376', '048000/048213', '048000/048834', '047000/047755', '047000/047246']],
  ['striking', ['Elmo of Striking', 'Corselet of Striking', 'Gauntlets of Striking', 'Brayettes of Striking', 'Sabatons of Striking'], ['040000/040377', '048000/048214', '048000/048835', '047000/047756', '047000/047247']],
  ['aiming', ['Elmo of Aiming', 'Corselet of Aiming', 'Gauntlets of Aiming', 'Brayettes of Aiming', 'Sabatons of Aiming'], ['040000/040378', '048000/048215', '048000/048836', '047000/047757', '047000/047248']],
  ['scouting', ['Elmo of Scouting', 'Corselet of Scouting', 'Gauntlets of Scouting', 'Brayettes of Scouting', 'Sabatons of Scouting'], ['040000/040379', '048000/048216', '048000/048837', '047000/047758', '047000/047249']],
  ['healing', ['Helm of Healing', 'Corselet of Healing', 'Gloves of Healing', 'Hose of Healing', 'Greaves of Healing'], ['040000/040375', '048000/048212', '048000/048833', '047000/047754', '047000/047245']],
  ['casting', ['Helm of Casting', 'Corselet of Casting', 'Gloves of Casting', 'Hose of Casting', 'Greaves of Casting'], ['040000/040373', '048000/048210', '048000/048831', '047000/047752', '047000/047243']],
];

const BLADES_BLOCKS: readonly RawRoleBlockSpec[] = [
  ['fending', ['Circlet of Fending', 'Harness of Fending', 'Gauntlets of Fending', 'Cuisses of Fending', 'Shoes of Fending'], ['041000/041810', '042000/042723', '044000/044837', '047000/047787', '049000/049310']],
  ['maiming', ['Circlet of Maiming', 'Harness of Maiming', 'Gauntlets of Maiming', 'Cuisses of Maiming', 'Shoes of Maiming'], ['041000/041812', '042000/042725', '044000/044839', '047000/047789', '049000/049312']],
  ['striking', ['Headband of Striking', 'Jerkin of Striking', 'Wristguards of Striking', 'Hose of Striking', 'Longboots of Striking'], ['041000/041813', '042000/042726', '044000/044840', '047000/047790', '049000/049313']],
  ['aiming', ['Headband of Aiming', 'Jerkin of Aiming', 'Wristguards of Aiming', 'Hose of Aiming', 'Longboots of Aiming'], ['041000/041814', '042000/042727', '044000/044841', '047000/047791', '049000/049314']],
  ['scouting', ['Headband of Scouting', 'Jerkin of Scouting', 'Wristguards of Scouting', 'Hose of Scouting', 'Longboots of Scouting'], ['041000/041815', '042000/042728', '044000/044842', '047000/047792', '049000/049315']],
  ['healing', ['Circlet of Healing', 'Acton of Healing', 'Gloves of Healing', 'Tights of Healing', 'Thighboots of Healing'], ['041000/041811', '042000/042724', '044000/044838', '047000/047788', '049000/049311']],
  ['casting', ['Circlet of Casting', 'Acton of Casting', 'Gloves of Casting', 'Tights of Casting', 'Thighboots of Casting'], ['041000/041809', '042000/042722', '044000/044836', '047000/047786', '049000/049309']],
];

function buildContiguousArmorRoles(
  blocks: readonly RawRoleBlockSpec[],
  prefix: string,
  startItemId: number,
  itemLevel: number,
  slotBonuses?: readonly [string, string, string, string, string]
): Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>> {
  const result = {} as Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>>;
  blocks.forEach(([roleId, names, icons], roleIdx) => {
    const roleBase = startItemId + roleIdx * 5;
    result[roleId] = {
      head: [{ itemId: roleBase + 0, name: `${prefix}${names[0]}`, iconCode: icons[0], itemLevel, slotBonus: slotBonuses?.[0] }],
      body: [{ itemId: roleBase + 1, name: `${prefix}${names[1]}`, iconCode: icons[1], itemLevel, slotBonus: slotBonuses?.[1] }],
      hands: [{ itemId: roleBase + 2, name: `${prefix}${names[2]}`, iconCode: icons[2], itemLevel, slotBonus: slotBonuses?.[2] }],
      legs: [{ itemId: roleBase + 3, name: `${prefix}${names[3]}`, iconCode: icons[3], itemLevel, slotBonus: slotBonuses?.[3] }],
      feet: [{ itemId: roleBase + 4, name: `${prefix}${names[4]}`, iconCode: icons[4], itemLevel, slotBonus: slotBonuses?.[4] }],
    };
  });
  return result;
}

function mergeArmorCandidateRoles(
  primary: Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>>,
  secondary: Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>>
): Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>> {
  const merged = {} as Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>>;
  for (const roleId of CONTIGUOUS_ROLE_ORDER) {
    merged[roleId] = {
      head: [...primary[roleId].head, ...secondary[roleId].head],
      body: [...primary[roleId].body, ...secondary[roleId].body],
      hands: [...primary[roleId].hands, ...secondary[roleId].hands],
      legs: [...primary[roleId].legs, ...secondary[roleId].legs],
      feet: [...primary[roleId].feet, ...secondary[roleId].feet],
    };
  }
  return merged;
}

const EUREKA_ELEMENTAL_BLOCKS: readonly RawRoleBlockSpec[] = [
  ['fending', ['of Fending', 'of Fending', 'of Fending', 'of Fending', 'of Fending'], ['040000/040318', '043000/043421', '048000/048740', '047000/047454', '047000/047163']],
  ['maiming', ['of Maiming', 'of Maiming', 'of Maiming', 'of Maiming', 'of Maiming'], ['040000/040319', '043000/043422', '048000/048741', '047000/047456', '047000/047164']],
  ['striking', ['of Striking', 'of Striking', 'of Striking', 'of Striking', 'of Striking'], ['041000/041417', '043000/043832', '044000/044644', '047000/047457', '047000/047165']],
  ['aiming', ['of Aiming', 'of Aiming', 'of Aiming', 'of Aiming', 'of Aiming'], ['041000/041418', '043000/043833', '044000/044645', '047000/047458', '047000/047166']],
  ['scouting', ['of Scouting', 'of Scouting', 'of Scouting', 'of Scouting', 'of Scouting'], ['040000/040807', '043000/043834', '044000/044646', '047000/047459', '047000/047167']],
  ['healing', ['of Healing', 'of Healing', 'of Healing', 'of Healing', 'of Healing'], ['040000/040806', '042000/042613', '044000/044643', '047000/047455', '049000/049181']],
  ['casting', ['of Casting', 'of Casting', 'of Casting', 'of Casting', 'of Casting'], ['040000/040805', '042000/042612', '044000/044642', '047000/047453', '049000/049180']],
];

const EUREKA_SLOT_BASES: Record<FieldOpArmorRoleId, readonly [string, string, string, string, string]> = {
  fending: ['Helm', 'Armor', 'Gauntlets', 'Trousers', 'Shoes'],
  maiming: ['Helm', 'Armor', 'Gauntlets', 'Trousers', 'Shoes'],
  striking: ['Hat', 'Jacket', 'Gloves', 'Breeches', 'Boots'],
  aiming: ['Hat', 'Jacket', 'Gloves', 'Breeches', 'Boots'],
  scouting: ['Circlet', 'Jacket', 'Gloves', 'Breeches', 'Boots'],
  healing: ['Circlet', 'Coat', 'Gloves', 'Bottoms', 'Shoes'],
  casting: ['Circlet', 'Coat', 'Gloves', 'Bottoms', 'Shoes'],
};

function buildElementalArmorRoles(
  startItemId: number,
  itemLevel: number,
  suffix: '' | ' +1' | ' +2',
  slotBonuses?: readonly [string, string, string, string, string]
): Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>> {
  const result = {} as Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>>;
  EUREKA_ELEMENTAL_BLOCKS.forEach(([roleId, ofRole, icons], roleIdx) => {
    const roleBase = startItemId + roleIdx * 5;
    const bases = EUREKA_SLOT_BASES[roleId];
    result[roleId] = {
      head: [{ itemId: roleBase + 0, name: `Elemental ${bases[0]} ${ofRole[0]}${suffix}`, iconCode: icons[0], itemLevel, slotBonus: slotBonuses?.[0] }],
      body: [{ itemId: roleBase + 1, name: `Elemental ${bases[1]} ${ofRole[1]}${suffix}`, iconCode: icons[1], itemLevel, slotBonus: slotBonuses?.[1] }],
      hands: [{ itemId: roleBase + 2, name: `Elemental ${bases[2]} ${ofRole[2]}${suffix}`, iconCode: icons[2], itemLevel, slotBonus: slotBonuses?.[2] }],
      legs: [{ itemId: roleBase + 3, name: `Elemental ${bases[3]} ${ofRole[3]}${suffix}`, iconCode: icons[3], itemLevel, slotBonus: slotBonuses?.[3] }],
      feet: [{ itemId: roleBase + 4, name: `Elemental ${bases[4]} ${ofRole[4]}${suffix}`, iconCode: icons[4], itemLevel, slotBonus: slotBonuses?.[4] }],
    };
  });
  return result;
}

function buildAnemosJobSet(
  baseId: number,
  setPrefix: string,
  pieces: readonly [string, string, string, string, string],
  icons: readonly [string, string, string, string, string]
): Record<FieldOpArmorSlotKey, FieldOpArmorCandidate> {
  return {
    head: { itemId: baseId + 0, name: `${setPrefix} ${pieces[0]}`, iconCode: icons[0], itemLevel: 350 },
    body: { itemId: baseId + 1, name: `${setPrefix} ${pieces[1]}`, iconCode: icons[1], itemLevel: 350 },
    hands: { itemId: baseId + 2, name: `${setPrefix} ${pieces[2]}`, iconCode: icons[2], itemLevel: 350 },
    legs: { itemId: baseId + 3, name: `${setPrefix} ${pieces[3]}`, iconCode: icons[3], itemLevel: 350 },
    feet: { itemId: baseId + 4, name: `${setPrefix} ${pieces[4]}`, iconCode: icons[4], itemLevel: 350 },
  };
}

function combineAnemosSets(
  sets: Array<Record<FieldOpArmorSlotKey, FieldOpArmorCandidate>>
): Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]> {
  return {
    head: sets.map((s) => s.head),
    body: sets.map((s) => s.body),
    hands: sets.map((s) => s.hands),
    legs: sets.map((s) => s.legs),
    feet: sets.map((s) => s.feet),
  };
}

const ANEMOS_ROLES: Record<FieldOpArmorRoleId, Record<FieldOpArmorSlotKey, FieldOpArmorCandidate[]>> = {
  fending: combineAnemosSets([
    buildAnemosJobSet(22231, 'Anemos Chivalrous', ['Circlet', 'Surcoat', 'Gauntlets', 'Cuisses', 'Sollerets'], ['040000/040741', '048000/048133', '048000/048594', '045000/045897', '047000/047091']),
    buildAnemosJobSet(22241, 'Anemos Brutal', ['Visor', 'Lorica', 'Gauntlets', 'Breeches', 'Sollerets'], ['040000/040262', '048000/048135', '048000/048596', '045000/045908', '047000/047093']),
    buildAnemosJobSet(22281, 'Anemos Abyss', ['Burgeonet', 'Cuirass', 'Gauntlets', 'Flanchard', 'Sollerets'], ['040000/040261', '048000/048134', '048000/048595', '045000/045899', '047000/047092']),
  ]),
  maiming: combineAnemosSets([
    buildAnemosJobSet(22246, 'Anemos Trueblood', ['Armet', 'Mail', 'Gauntlets', 'Brais', 'Greaves'], ['040000/040263', '048000/048136', '048000/048597', '045000/045911', '047000/047095']),
  ]),
  striking: combineAnemosSets([
    buildAnemosJobSet(22236, "Anemos Pacifist's", ['Circlet', 'Vest', 'Armguards', 'Gaskins', 'Boots'], ['040000/040742', '043000/043327', '044000/044518', '045000/045898', '046000/046689']),
    buildAnemosJobSet(22296, 'Anemos Myochin', ['Jingasa', 'Haori', 'Tekko', 'Hakama', 'Geta'], ['040000/040743', '043000/043329', '044000/044525', '045000/045904', '049000/049847']),
  ]),
  scouting: combineAnemosSets([
    buildAnemosJobSet(22276, 'Anemos Kage-kakushi', ['Somen', 'Chainmail', 'Tekko', 'Hakama', 'Kyahan'], ['040000/040503', '043000/043330', '044000/044519', '045000/045909', '047000/047094']),
  ]),
  aiming: combineAnemosSets([
    buildAnemosJobSet(22251, "Anemos Storyteller's", ['Chapeau', 'Coat', 'Gloves', 'Bottoms', 'Boots'], ['041000/041354', '043000/043772', '044000/044520', '045000/045902', '046000/046695']),
    buildAnemosJobSet(22286, "Anemos Gunner's", ['Goggles', 'Coat', 'Gloves', 'Trousers', 'Thighboots'], ['040000/040967', '043000/043328', '044000/044524', '045000/045901', '046000/046694']),
  ]),
  casting: combineAnemosSets([
    buildAnemosJobSet(22261, 'Anemos Seventh Hell', ['Petasos', 'Coat', 'Gloves', 'Breeches', 'Thighboots'], ['041000/041355', '043000/043773', '044000/044522', '045000/045903', '046000/046692']),
    buildAnemosJobSet(22266, "Anemos Channeler's", ['Horn', 'Vest', 'Armlets', 'Halfslops', 'Boots'], ['040000/040744', '043000/043774', '048000/048268', '045000/045905', '046000/046693']),
    buildAnemosJobSet(22301, "Anemos Duelist's", ['Chapeau', 'Tabard', 'Gloves', 'Breeches', 'Thighboots'], ['041000/041356', '043000/043775', '044000/044526', '045000/045906', '046000/046696']),
  ]),
  healing: combineAnemosSets([
    buildAnemosJobSet(22256, 'Anemos Seventh Heaven', ['Circlet', 'Top', 'Fingerless Gloves', 'Bottoms', 'Thighboots'], ['040000/040745', '043000/043777', '044000/044521', '045000/045910', '046000/046691']),
    buildAnemosJobSet(22271, "Anemos Orator's", ['Mortarboard', 'Coat', 'Cuffs', 'Bottoms', 'Shoes'], ['041000/041353', '043000/043771', '044000/044523', '045000/045900', '046000/046690']),
    buildAnemosJobSet(22291, 'Anemos Constellation', ['Turban', 'Top', 'Armlets', 'Gaskins', 'Sandals'], ['041000/041674', '043000/043776', '048000/048269', '045000/045907', '046000/046697']),
  ]),
};

const FIELD_OP_ARMOR_TIERS: Record<FieldOperationZoneId, FieldOpArmorTierDef[]> = {
  occult_crescent: [
    {
      id: 'oc_arcanaut_base',
      zoneId: 'occult_crescent',
      expansion: 'Dawntrail',
      label: "Arcanaut's Armor (Base)",
      shortLabel: "Arcanaut's Base",
      itemLevelLabel: 'i745',
      bonusBadge: '+5 Special Attribute',
      requirementNote: 'Purchased in Phantom Village with Enlightenment Silver Pieces (4,000/pc · 20,000/set).',
      currencies: [{ name: 'Enlightenment Silver Piece', note: '20,000 / full set' }],
      roles: buildOccultArcanautRoles(0, '', 1),
    },
    {
      id: 'oc_arcanaut_plus1',
      zoneId: 'occult_crescent',
      expansion: 'Dawntrail',
      label: "Arcanaut's Armor +1",
      shortLabel: "Arcanaut's +1",
      itemLevelLabel: 'i745',
      bonusBadge: '+10 Special Attribute',
      requirementNote: 'Upgrade Base pieces with 3 Aetherspun Silver & 1 Aetherial Fixative (Enlightenment Gold Pieces) per piece.',
      currencies: [
        { name: 'Aetherspun Silver', note: '15 / full set' },
        { name: 'Aetherial Fixative', note: '5 / full set' },
        { name: 'Enlightenment Gold Piece', note: 'Exchanges Fixatives' },
      ],
      roles: buildOccultArcanautRoles(5, ' +1', 2),
    },
    {
      id: 'oc_arcanaut_plus2',
      zoneId: 'occult_crescent',
      expansion: 'Dawntrail',
      label: "Arcanaut's Armor +2",
      shortLabel: "Arcanaut's +2",
      itemLevelLabel: 'i745',
      bonusBadge: '+15 Special Attribute',
      requirementNote: 'Upgrade +1 pieces with 3 Aetherspun Gold & 1 X-Fixative (Sanguinite from The Forked Tower: Blood) per piece.',
      currencies: [
        { name: 'Aetherspun Gold', note: '15 / full set' },
        { name: 'X-Fixative', note: '5 / full set' },
        { name: 'Sanguinite', note: 'Forked Tower: Blood' },
      ],
      roles: buildOccultArcanautRoles(10, ' +2', 3),
    },
  ],
  bozja_zadnor: [
    {
      id: 'bz_bozjan',
      zoneId: 'bozja_zadnor',
      expansion: 'Shadowbringers',
      label: 'Bozjan / Augmented Bozjan Armor',
      shortLabel: 'Bozjan (i495)',
      itemLevelLabel: 'i495',
      bonusBadge: '+8 Haste (Augmented)',
      requirementNote: 'Purchased with Bozjan Silver Coins (Castrum Lacus Litore) & augmented with Bozjan Gold Coins (+1 H/Ha/F · +2 B/L Haste).',
      currencies: [
        { name: 'Bozjan Silver Coin', note: 'Base Armor' },
        { name: 'Bozjan Gold Coin', note: 'Augmented (+8 Haste)' },
      ],
      roles: mergeArmorCandidateRoles(
        buildContiguousArmorRoles(BOZJAN_BLOCKS, 'Augmented Bozjan ', 31358, 495, ['+1 Haste', '+2 Haste', '+1 Haste', '+2 Haste', '+1 Haste']),
        buildContiguousArmorRoles(BOZJAN_BLOCKS, 'Bozjan ', 30715, 495)
      ),
    },
    {
      id: 'bz_laws_order',
      zoneId: 'bozja_zadnor',
      expansion: 'Shadowbringers',
      label: "Law's Order Armor",
      shortLabel: "Law's Order (i510)",
      itemLevelLabel: 'i510',
      bonusBadge: 'Delubrum Reginae',
      requirementNote: 'Exchanged at Gangos for 12 Bozjan Gold Coins per 5-piece set (2 H/Ha/F · 3 B/L, or 1,200 Bozjan Silver Coins).',
      currencies: [
        { name: 'Bozjan Gold Coin', note: '12 / full set' },
        { name: 'Bozjan Silver Coin', note: '100 = 1 Gold' },
      ],
      roles: buildContiguousArmorRoles(LAWS_ORDER_BLOCKS, "Law's Order ", 32723, 510),
    },
    {
      id: 'bz_aug_laws_blades',
      zoneId: 'bozja_zadnor',
      expansion: 'Shadowbringers',
      label: "Augmented Law's Order / Blade's Armor",
      shortLabel: "Aug. Law's / Blade's",
      itemLevelLabel: 'i510–525',
      bonusBadge: '+12 Haste (Bozjan BiS)',
      requirementNote: "Delubrum Reginae (Savage) augments Law's Order; The Dalriada exchanges Bozjan Mythril & Platinum Coins for Blade's (+2 H/Ha/F · +3 B/L Haste).",
      currencies: [
        { name: 'Bozjan Platinum Coin', note: "Aug. Blade's (Dalriada)" },
        { name: 'Bozjan Mythril Coin', note: "Blade's (Dalriada)" },
        { name: 'Bozjan Gold Coin', note: 'DR (Savage) Path' },
      ],
      roles: mergeArmorCandidateRoles(
        buildContiguousArmorRoles(LAWS_ORDER_BLOCKS, "Augmented Law's Order ", 32758, 510, ['+2 Haste', '+3 Haste', '+2 Haste', '+3 Haste', '+2 Haste']),
        buildContiguousArmorRoles(BLADES_BLOCKS, "Blade's ", 33613, 525, ['+2 Haste', '+3 Haste', '+2 Haste', '+3 Haste', '+2 Haste'])
      ),
    },
  ],
  eureka: [
    {
      id: 'eu_anemos',
      zoneId: 'eureka',
      expansion: 'Stormblood',
      label: 'Anemos Artifact Armor',
      shortLabel: 'Anemos (i350)',
      itemLevelLabel: 'i350',
      bonusBadge: '15 Jobs · 7 Roles',
      requirementNote: 'Upgraded from Job AF3 gear via Gerolt in Eureka Anemos using Protean Crystals (traded from Anemos Crystals).',
      currencies: [
        { name: 'Protean Crystal', note: 'AF3 → Anemos' },
        { name: 'Anemos Crystal', note: 'Trades for Protean' },
      ],
      roles: ANEMOS_ROLES,
    },
    {
      id: 'eu_elemental',
      zoneId: 'eureka',
      expansion: 'Stormblood',
      label: 'Elemental Armor',
      shortLabel: 'Elemental (i380)',
      itemLevelLabel: 'i380',
      bonusBadge: '50 Logos Actions',
      requirementNote: 'Unlocked after registering 50 Logos Actions; costs 40 Pyros Crystals per piece (200 per full 5-piece set).',
      currencies: [{ name: 'Pyros Crystal', note: '200 / full set' }],
      roles: buildElementalArmorRoles(24087, 380, ''),
    },
    {
      id: 'eu_elemental_1',
      zoneId: 'eureka',
      expansion: 'Stormblood',
      label: 'Elemental Armor +1',
      shortLabel: 'Elemental +1 (i390)',
      itemLevelLabel: 'i390',
      bonusBadge: '56 Logos Actions',
      requirementNote: 'Unlocked after registering all 56 Logos Actions; costs 190 Hydatos Crystals per set (30 H/Ha/F · 50 B/L).',
      currencies: [{ name: 'Hydatos Crystal', note: '190 / full set' }],
      roles: buildElementalArmorRoles(24723, 390, ' +1'),
    },
    {
      id: 'eu_elemental_2',
      zoneId: 'eureka',
      expansion: 'Stormblood',
      label: 'Elemental Armor +2 (Physeos)',
      shortLabel: 'Elemental +2 (i390)',
      itemLevelLabel: 'i390',
      bonusBadge: '+523 Elemental Bonus',
      requirementNote: 'Costs 133 Eureka Fragments from The Baldesion Arsenal per set (21 H/Ha/F · 35 B/L) for +87 / +131 Elemental Bonus.',
      currencies: [{ name: 'Eureka Fragment', note: '133 / full set (BA)' }],
      roles: buildElementalArmorRoles(24758, 390, ' +2', ['+87 Elem', '+131 Elem', '+87 Elem', '+131 Elem', '+87 Elem']),
    },
  ],
};

function buildArmorInspectableItem(
  candidate: FieldOpArmorCandidate,
  tier: FieldOpArmorTierDef,
  matchedSlot?: InventorySlot | null,
  equippedLocationLabel?: string
): { item: FFXIVItem; slot: InventorySlot } {
  if (matchedSlot) {
    return { item: matchedSlot.item, slot: matchedSlot };
  }
  const item: FFXIVItem = {
    id: candidate.itemId,
    name: candidate.name,
    icon: xivIconUrl(candidate.iconCode),
    itemLevel: candidate.itemLevel,
    rarity: 'rare',
    category: 'Gear & Glamour',
    description: `${tier.label} (${tier.itemLevelLabel}). ${tier.requirementNote}`,
    stackSize: 1,
    canBeHQ: false,
    utility: {
      expansion: tier.expansion,
      verdict: 'bis_gear',
      verdictLabel: tier.bonusBadge,
      verdictReason: tier.requirementNote,
      sourceOrigin: tier.requirementNote,
      isGlamourEligible: true,
      isUntradable: true,
      marketBoard: {
        isTradable: false,
        marketEstimateGil: 0,
        vendorSellPrice: 0,
      },
    },
  };
  const slot: InventorySlot = {
    id: `fieldop-armor-${candidate.itemId}`,
    itemId: candidate.itemId,
    item,
    quantity: equippedLocationLabel ? 1 : 0,
    isHQ: false,
    location: equippedLocationLabel ? 'equipped' : 'armory_chest',
    containerLabel: equippedLocationLabel,
    lastUpdated: new Date().toISOString(),
  };
  return { item, slot };
}

export const FieldOperationsView: React.FC<FieldOperationsViewProps> = ({
  inventory,
  character,
  syncedUnlocks,
  syncedQuestState,
  syncedCurrencies,
  onSelectItem,
  onInspectAction,
  onJumpToRelicSeries,
  isDarkMode = true,
}) => {
  // All three zone accordions start CLOSED by default
  const [expandedZones, setExpandedZones] = useState<Record<FieldOperationZoneId, boolean>>({
    occult_crescent: false,
    bozja_zadnor: false,
    eureka: false,
  });

  // Read-only Search, Layout Mode & Sub-filters
  const [searchQuery, setSearchQuery] = useState('');
  const [actionViewMode, setActionViewMode] = useState<ActionViewMode>('compact');
  const [lostCategoryFilter, setLostCategoryFilter] = useState<'All' | LostActionCategory>('All');
  const [lostStockFilter, setLostStockFilter] = useState<LostStockFilter>('all');
  const [lostSortMode, setLostSortMode] = useState<LostActionSortMode>('cache_order');
  const [logosCategoryFilter, setLogosCategoryFilter] = useState<'All' | LogosActionCategory>('All');
  const [logosOwnedOnly, setLogosOwnedOnly] = useState(false);
  const [logosSortMode, setLogosSortMode] = useState<ActionSortMode>('owned_desc');
  const [bozjaMaterialTab, setBozjaMaterialTab] = useState<'all' | 'currency' | 'relic' | 'fragment'>('all');
  const [eurekaMaterialTab, setEurekaMaterialTab] = useState<'all' | 'crystal' | 'lockbox' | 'logogram'>('all');

  const [expandedArmorTrackers, setExpandedArmorTrackers] = useState<Record<FieldOperationZoneId, boolean>>({
    occult_crescent: true,
    bozja_zadnor: true,
    eureka: true,
  });
  const [armorTierFilterByZone, setArmorTierFilterByZone] = useState<Record<FieldOperationZoneId, string>>({
    occult_crescent: 'all',
    bozja_zadnor: 'all',
    eureka: 'all',
  });
  const [armorRoleFilterByZone, setArmorRoleFilterByZone] = useState<Record<FieldOperationZoneId, 'all' | FieldOpArmorRoleId>>({
    occult_crescent: 'all',
    bozja_zadnor: 'all',
    eureka: 'all',
  });

  const [hoveredSlotState, setHoveredSlotState] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  const [hoveredActionState, setHoveredActionState] = useState<{
    target: InspectedFieldActionTarget;
    rect: DOMRect;
    ownedMaterialCount: number;
    materialLabel: string;
    cacheCount?: number;
    holsterCount?: number;
    isDiscovered?: boolean;
    cacheObserved?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!hoveredSlotState && !hoveredActionState) return;
    const clear = () => {
      setHoveredSlotState(null);
      setHoveredActionState(null);
    };
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [hoveredSlotState, hoveredActionState]);

  const countsByName = useMemo(() => buildInventoryCountByName(inventory), [inventory]);
  const countsById = useMemo(() => buildInventoryCountById(inventory), [inventory]);

  const armorStorageLookup = useMemo(() => {
    const byId = new Map<number, InventorySlot[]>();
    const byName = new Map<string, InventorySlot[]>();
    for (const slot of inventory) {
      if (!slot || (Number(slot.quantity) || 0) <= 0) continue;
      const rawId = slot.itemId || slot.item?.id || 0;
      const baseId = rawId > 0 ? rawId % 1000000 : 0;
      if (baseId > 0) {
        const list = byId.get(baseId) || [];
        list.push(slot);
        byId.set(baseId, list);
      }
      const keyName = slot.item?.name?.trim().toLowerCase();
      if (keyName) {
        const list = byName.get(keyName) || [];
        list.push(slot);
        byName.set(keyName, list);
      }
    }
    const equippedIds = new Set<number>();
    const equippedNames = new Set<string>();
    if (character?.equippedGear) {
      for (const gear of Object.values(character.equippedGear)) {
        if (!gear) continue;
        const eqId = Number(gear.itemId || gear.id || 0);
        if (Number.isFinite(eqId) && eqId > 0) equippedIds.add(eqId % 1000000);
        const eqName = gear.name?.trim().toLowerCase();
        if (eqName) equippedNames.add(eqName);
      }
    }
    return { byId, byName, equippedIds, equippedNames };
  }, [inventory, character?.equippedGear]);

  const fieldMaterialByName = useMemo(() => {
    const map = new Map<string, FieldOperationMaterialDef>();
    for (const mat of [...OCCULT_MATERIALS, ...BOZJA_MATERIALS, ...EUREKA_MATERIALS]) {
      map.set(mat.name.trim().toLowerCase(), mat);
    }
    return map;
  }, []);

  const syncSummary = useMemo(
    () =>
      deriveFieldOperationsSyncSummary({
        inventory,
        character,
        syncedUnlocks,
        syncedQuestState,
      }),
    [inventory, character, syncedUnlocks, syncedQuestState]
  );

  const getWalletCurrencyOwned = (matName: string, itemId?: number): number => {
    const keyLower = matName.trim().toLowerCase();
    if (keyLower === 'bozjan cluster' || itemId === 31135) {
      return getBozjanClusterWalletCount(syncedCurrencies);
    }
    return 0;
  };

  const { resolvedHolsterEntries, discoveredLostIdSet } = useMemo(() => {
    const aggregated = new Map<
      string,
      { key: string; name: string; quantity: number; matchedAction: LostActionDef | null }
    >();
    const discoveredSet = new Set<string>(syncSummary.bozjaDiscoveredLostIds || []);

    for (const entry of syncSummary.bozjaLostFindsHolster || []) {
      const qty = Math.floor(Number(entry?.quantity) || 0);
      if (qty <= 0) continue;
      const matchedAction = resolveLostActionForHolsterEntry(entry);
      const displayName = matchedAction?.name || entry.name?.trim() || 'Lost Action';
      const nameLower = normalizeActionKey(displayName);
      if (matchedAction) {
        discoveredSet.add(matchedAction.id);
      }
      const aggKey = matchedAction ? `id:${matchedAction.id}` : `name:${nameLower}`;
      const existing = aggregated.get(aggKey);
      if (existing) {
        existing.quantity += qty;
      } else {
        aggregated.set(aggKey, {
          key: aggKey,
          name: displayName,
          quantity: qty,
          matchedAction,
        });
      }
    }

    const entries = Array.from(aggregated.values()).sort(
      (a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name)
    );
    return {
      resolvedHolsterEntries: entries,
      discoveredLostIdSet: discoveredSet,
    };
  }, [syncSummary.bozjaLostFindsHolster, syncSummary.bozjaDiscoveredLostIds]);

  const getLostActionCacheCount = (act: LostActionDef): number =>
    syncSummary.bozjaCacheCountByLostId[act.id] || 0;

  const getLostActionHolsterCount = (act: LostActionDef): number =>
    syncSummary.bozjaHolsterCountByLostId[act.id] || 0;

  const isLostActionDiscovered = (act: LostActionDef): boolean =>
    discoveredLostIdSet.has(act.id) ||
    getLostActionCacheCount(act) > 0 ||
    getLostActionHolsterCount(act) > 0;

  const {
    lostDiscoveredCount,
    lostCacheStockedCount,
    lostFragReadyCount,
  } = useMemo(() => {
    let discovered = 0;
    let cacheStocked = 0;
    let fragReady = 0;
    for (const act of BOZJA_LOST_ACTIONS) {
      const cacheQty = syncSummary.bozjaCacheCountByLostId[act.id] || 0;
      const holsterQty = syncSummary.bozjaHolsterCountByLostId[act.id] || 0;
      const fragQty = getLostActionFragmentCount(act, countsByName, countsById);
      if (discoveredLostIdSet.has(act.id) || cacheQty > 0 || holsterQty > 0) discovered += 1;
      if (cacheQty > 0) cacheStocked += 1;
      if (fragQty > 0) fragReady += 1;
    }
    return {
      lostDiscoveredCount: discovered,
      lostCacheStockedCount: cacheStocked,
      lostFragReadyCount: fragReady,
    };
  }, [
    countsByName,
    countsById,
    syncSummary.bozjaCacheCountByLostId,
    syncSummary.bozjaHolsterCountByLostId,
    discoveredLostIdSet,
  ]);

  const logosReadyCount = useMemo(
    () =>
      EUREKA_LOGOS_ACTIONS.filter((act) =>
        act.primaryLogograms.some((name) => getOwnedQuantityByName(countsByName, name) > 0)
      ).length,
    [countsByName]
  );

  const baPrepSummary = useMemo(() => {
    const bodyPieces = BA_SPECIAL_BODY_ITEMS.map((entry) => {
      const key = entry.name.toLowerCase();
      const slots = armorStorageLookup.byName.get(key) || [];
      const isEquipped = armorStorageLookup.equippedNames.has(key);
      const isOwned = slots.length > 0 || isEquipped;
      return {
        ...entry,
        isOwned,
        isEquipped,
        slot: slots[0] || null,
      };
    });
    const ownedBodyCount = bodyPieces.filter((p) => p.isOwned).length;
    const bodyReady = ownedBodyCount > 0;

    const eurekanPotionSlots = armorStorageLookup.byName.get('eurekan potion') || [];
    const eurekanPotionCount = getOwnedQuantityByName(countsByName, 'Eurekan Potion');
    const potionReady = eurekanPotionCount > 0;

    const protectiveLogogramCount = getOwnedQuantityByName(countsByName, 'Protective Logogram');
    const fundamentalLogogramCount = getOwnedQuantityByName(countsByName, 'Fundamental Logogram');
    const spiritAction = EUREKA_LOGOS_ACTIONS.find((a) => a.id === 'logos_20') || null;
    const spiritReady = protectiveLogogramCount > 0;

    const readyCount = [bodyReady, potionReady, spiritReady].filter(Boolean).length;

    return {
      bodyPieces,
      ownedBodyCount,
      bodyReady,
      eurekanPotionSlot: eurekanPotionSlots[0] || null,
      eurekanPotionCount,
      potionReady,
      protectiveLogogramCount,
      fundamentalLogogramCount,
      spiritAction,
      spiritReady,
      readyCount,
    };
  }, [armorStorageLookup, countsByName]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Filtered & Sorted Lost Actions
  const filteredLostActions = useMemo(() => {
    const list = BOZJA_LOST_ACTIONS.filter((act) => {
      if (lostCategoryFilter !== 'All' && act.category !== lostCategoryFilter) return false;
      const ownedFrags = getLostActionFragmentCount(act, countsByName, countsById);
      const ownedCache = getLostActionCacheCount(act);
      const ownedHolster = getLostActionHolsterCount(act);
      const usableStock = ownedCache + ownedHolster;
      const discovered = isLostActionDiscovered(act);

      if (lostStockFilter === 'usable' && usableStock <= 0) return false;
      if (lostStockFilter === 'fragments' && ownedFrags <= 0) return false;
      if (lostStockFilter === 'ready' && usableStock <= 0 && ownedFrags <= 0) return false;
      if (lostStockFilter === 'discovered' && !discovered) return false;
      if (lostStockFilter === 'undiscovered' && discovered) return false;

      if (!normalizedQuery) return true;
      return (
        act.name.toLowerCase().includes(normalizedQuery) ||
        getLostActionSourceFragments(act).some((src) =>
          src.name.toLowerCase().includes(normalizedQuery)
        ) ||
        act.effect.toLowerCase().includes(normalizedQuery) ||
        act.subType.toLowerCase().includes(normalizedQuery)
      );
    });

    return [...list].sort((a, b) => {
      const fragA = getLostActionFragmentCount(a, countsByName, countsById);
      const fragB = getLostActionFragmentCount(b, countsByName, countsById);
      const cacheA = getLostActionCacheCount(a);
      const cacheB = getLostActionCacheCount(b);
      const holA = getLostActionHolsterCount(a);
      const holB = getLostActionHolsterCount(b);
      const usableA = cacheA + holA;
      const usableB = cacheB + holB;
      const combinedA = usableA + fragA;
      const combinedB = usableB + fragB;

      if (lostSortMode === 'cache_order') {
        const catDiff = LOST_CATEGORY_ORDER[a.category] - LOST_CATEGORY_ORDER[b.category];
        if (catDiff !== 0) return catDiff;
        const orderA = a.mycItemId ?? 999;
        const orderB = b.mycItemId ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return a.name.localeCompare(b.name);
      }
      if (lostSortMode === 'usable_desc') {
        if (usableB !== usableA) return usableB - usableA;
        if (fragB !== fragA) return fragB - fragA;
        if (a.rankRequired !== b.rankRequired) return a.rankRequired - b.rankRequired;
        return a.name.localeCompare(b.name);
      }
      if (lostSortMode === 'fragments_desc') {
        if (fragB !== fragA) return fragB - fragA;
        if (usableB !== usableA) return usableB - usableA;
        if (a.rankRequired !== b.rankRequired) return a.rankRequired - b.rankRequired;
        return a.name.localeCompare(b.name);
      }
      if (lostSortMode === 'combined_desc') {
        if (combinedB !== combinedA) return combinedB - combinedA;
        if (usableB !== usableA) return usableB - usableA;
        if (a.rankRequired !== b.rankRequired) return a.rankRequired - b.rankRequired;
        return a.name.localeCompare(b.name);
      }
      if (lostSortMode === 'rank_asc') {
        if (a.rankRequired !== b.rankRequired) return a.rankRequired - b.rankRequired;
        return a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
  }, [
    lostCategoryFilter,
    lostStockFilter,
    lostSortMode,
    normalizedQuery,
    countsByName,
    countsById,
    syncSummary.bozjaCacheCountByLostId,
    syncSummary.bozjaHolsterCountByLostId,
    discoveredLostIdSet,
  ]);

  const lostCategoryTotals = useMemo(() => {
    const totals = {} as Record<
      LostActionCategory,
      { total: number; owned: number; discovered: number }
    >;
    for (const cat of BOZJA_LOST_ACTION_CATEGORIES) {
      totals[cat] = { total: 0, owned: 0, discovered: 0 };
    }
    for (const act of BOZJA_LOST_ACTIONS) {
      const bucket = totals[act.category];
      bucket.total += 1;
      const cacheQty = syncSummary.bozjaCacheCountByLostId[act.id] || 0;
      const holsterQty = syncSummary.bozjaHolsterCountByLostId[act.id] || 0;
      if (cacheQty > 0) bucket.owned += 1;
      if (discoveredLostIdSet.has(act.id) || cacheQty > 0 || holsterQty > 0) {
        bucket.discovered += 1;
      }
    }
    return totals;
  }, [
    syncSummary.bozjaCacheCountByLostId,
    syncSummary.bozjaHolsterCountByLostId,
    discoveredLostIdSet,
  ]);

  const groupedLostSections = useMemo(() => {
    const categoriesToShow =
      lostCategoryFilter === 'All' ? BOZJA_LOST_ACTION_CATEGORIES : [lostCategoryFilter];
    return categoriesToShow
      .map((category) => ({
        category,
        actions: filteredLostActions.filter((act) => act.category === category),
        stats: lostCategoryTotals[category],
      }))
      .filter((section) => section.actions.length > 0);
  }, [lostCategoryFilter, filteredLostActions, lostCategoryTotals]);

  // Filtered & Sorted Logos Actions (driven strictly by live Logogram inventory)
  const filteredLogosActions = useMemo(() => {
    const list = EUREKA_LOGOS_ACTIONS.filter((act) => {
      if (logosCategoryFilter !== 'All' && act.category !== logosCategoryFilter) return false;
      const ownedLogoCount = act.primaryLogograms.reduce(
        (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
        0
      );
      if (logosOwnedOnly && ownedLogoCount <= 0) return false;
      if (!normalizedQuery) return true;
      return (
        act.name.toLowerCase().includes(normalizedQuery) ||
        act.effect.toLowerCase().includes(normalizedQuery) ||
        act.primaryLogograms.some((l) => l.toLowerCase().includes(normalizedQuery)) ||
        act.recipes.some((r) => r.mnemes.some((m) => m.toLowerCase().includes(normalizedQuery)))
      );
    });

    return [...list].sort((a, b) => {
      const ownedA = a.primaryLogograms.reduce(
        (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
        0
      );
      const ownedB = b.primaryLogograms.reduce(
        (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
        0
      );
      if (logosSortMode === 'owned_desc') {
        if (ownedB !== ownedA) return ownedB - ownedA;
        return a.number - b.number;
      }
      if (logosSortMode === 'rank_asc') {
        const rankA = getLogosElementalRank(a.primaryLogograms);
        const rankB = getLogosElementalRank(b.primaryLogograms);
        if (rankA !== rankB) return rankA - rankB;
        return a.number - b.number;
      }
      if (logosSortMode === 'category') {
        const catDiff = LOGOS_CATEGORY_ORDER[a.category] - LOGOS_CATEGORY_ORDER[b.category];
        if (catDiff !== 0) return catDiff;
        if (ownedB !== ownedA) return ownedB - ownedA;
        return a.number - b.number;
      }
      return a.name.localeCompare(b.name);
    });
  }, [logosCategoryFilter, logosOwnedOnly, logosSortMode, normalizedQuery, countsByName]);

  const filteredOccultMaterials = useMemo(() => {
    if (!normalizedQuery) return OCCULT_MATERIALS;
    return OCCULT_MATERIALS.filter(
      (m) =>
        m.name.toLowerCase().includes(normalizedQuery) ||
        m.purpose.toLowerCase().includes(normalizedQuery) ||
        m.groupLabel.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredBozjaMaterials = useMemo(() => {
    return BOZJA_MATERIALS.filter((m) => {
      if (bozjaMaterialTab !== 'all' && m.group !== bozjaMaterialTab) return false;
      if (!normalizedQuery) return true;
      return (
        m.name.toLowerCase().includes(normalizedQuery) ||
        m.purpose.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [bozjaMaterialTab, normalizedQuery]);

  const filteredEurekaMaterials = useMemo(() => {
    return EUREKA_MATERIALS.filter((m) => {
      if (eurekaMaterialTab !== 'all' && m.group !== eurekaMaterialTab) return false;
      if (!normalizedQuery) return true;
      return (
        m.name.toLowerCase().includes(normalizedQuery) ||
        m.purpose.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [eurekaMaterialTab, normalizedQuery]);

  const filteredPhantomJobs = useMemo(() => {
    if (!normalizedQuery) return PHANTOM_JOBS;
    return PHANTOM_JOBS.filter(
      (j) =>
        j.name.toLowerCase().includes(normalizedQuery) ||
        j.roleTag.toLowerCase().includes(normalizedQuery) ||
        j.signatureActions.some((a) => a.toLowerCase().includes(normalizedQuery))
    );
  }, [normalizedQuery]);

  // Auto-expand matching zones & armor trackers only when searchQuery is non-empty
  useEffect(() => {
    if (!normalizedQuery) return;
    const matchesZoneArmor = (zoneId: FieldOperationZoneId): boolean => {
      if ('armor sets fending maiming striking scouting aiming casting healing'.includes(normalizedQuery)) {
        return true;
      }
      return FIELD_OP_ARMOR_TIERS[zoneId].some((tier) => {
        if (
          tier.label.toLowerCase().includes(normalizedQuery) ||
          tier.bonusBadge.toLowerCase().includes(normalizedQuery) ||
          tier.currencies.some((c) => c.name.toLowerCase().includes(normalizedQuery))
        ) {
          return true;
        }
        return ARMOR_ROLE_LIST.some((r) =>
          ARMOR_SLOT_META.some((s) =>
            tier.roles[r.id][s.key].some((c) => c.name.toLowerCase().includes(normalizedQuery))
          )
        );
      });
    };

    const ocArmorMatch = matchesZoneArmor('occult_crescent');
    const bzArmorMatch = matchesZoneArmor('bozja_zadnor');
    const euArmorMatch = matchesZoneArmor('eureka');

    setExpandedZones({
      occult_crescent:
        filteredPhantomJobs.length > 0 ||
        filteredOccultMaterials.length > 0 ||
        ocArmorMatch ||
        'occult crescent south horn forked tower'.includes(normalizedQuery),
      bozja_zadnor:
        filteredLostActions.length > 0 ||
        filteredBozjaMaterials.length > 0 ||
        bzArmorMatch ||
        'bozja zadnor resistance delubrum dalriada castrum'.includes(normalizedQuery),
      eureka:
        filteredLogosActions.length > 0 ||
        filteredEurekaMaterials.length > 0 ||
        euArmorMatch ||
        'eureka anemos pagos pyros hydatos baldesion logos'.includes(normalizedQuery),
    });

    if (ocArmorMatch || bzArmorMatch || euArmorMatch) {
      setExpandedArmorTrackers((prev) => ({
        occult_crescent: ocArmorMatch ? true : prev.occult_crescent,
        bozja_zadnor: bzArmorMatch ? true : prev.bozja_zadnor,
        eureka: euArmorMatch ? true : prev.eureka,
      }));
    }
  }, [
    normalizedQuery,
    filteredPhantomJobs.length,
    filteredOccultMaterials.length,
    filteredLostActions.length,
    filteredBozjaMaterials.length,
    filteredLogosActions.length,
    filteredEurekaMaterials.length,
  ]);

  const anyExpanded = Object.values(expandedZones).some(Boolean);

  const toggleAllZones = () => {
    const nextState = !anyExpanded;
    setExpandedZones({
      occult_crescent: nextState,
      bozja_zadnor: nextState,
      eureka: nextState,
    });
  };

  const renderMaterialCard = (mat: FieldOperationMaterialDef) => {
    const bagOwned = getOwnedQuantityByName(countsByName, mat.name);
    const { item, slot } = buildFieldOpInspectableItem(mat, inventory);
    const walletOwned = getWalletCurrencyOwned(mat.name, item.id);
    const owned = Math.max(bagOwned, walletOwned);
    const effectiveSlot: InventorySlot =
      walletOwned > 0 && slot.quantity === 0 ? { ...slot, quantity: walletOwned } : slot;
    const locs = getItemLocations(inventory, item.id || -1, mat.name);
    const primaryLoc =
      locs.length > 0
        ? formatSlotLocationLabel(locs[0])
        : walletOwned > 0
        ? 'Currency Wallet'
        : 'Not in storage';
    const extraLocs = locs.length > 1 ? ` +${locs.length - 1}` : '';

    return (
      <div
        key={mat.id}
        role="button"
        tabIndex={0}
        onMouseEnter={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setHoveredSlotState({ slot: effectiveSlot, rect });
          prewarmItemInspector(item);
        }}
        onMouseLeave={() => setHoveredSlotState(null)}
        onClick={() => {
          setHoveredSlotState(null);
          onSelectItem(item, effectiveSlot);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setHoveredSlotState(null);
            onSelectItem(item, effectiveSlot);
          }
        }}
        className={`group rounded-xl border p-3 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${getFieldOpCardSurfaceClass(
          owned > 0,
          isDarkMode
        )}`}
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <FFXIVItemIcon
              icon={item.icon}
              name={item.name}
              itemId={item.id || undefined}
              category={item.category}
              sizeClassName="w-9 h-9"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-100 group-hover:text-lime-200 truncate flex items-center gap-1">
                <span className="truncate">{mat.name}</span>
                <ExternalLink className="w-3 h-3 opacity-40 group-hover:opacity-100 shrink-0" />
              </div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                {mat.groupLabel} · {primaryLoc}
                {extraLocs}
              </div>
            </div>
          </div>

          <div className="shrink-0 text-right font-mono tabular-nums">
            <div
              className={`text-sm font-bold ${
                owned > 0 ? 'text-lime-400' : 'text-slate-500'
              }`}
            >
              ×{owned.toLocaleString()}
            </div>
            <div className="text-[10px] text-slate-500">Owned</div>
          </div>
        </div>
      </div>
    );
  };

  const resolveArmorPieceStatus = (candidates: FieldOpArmorCandidate[]) => {
    for (const cand of candidates) {
      const idMatches = armorStorageLookup.byId.get(cand.itemId % 1000000);
      if (idMatches && idMatches.length > 0) {
        return {
          owned: true,
          candidate: cand,
          matchedSlot: idMatches[0],
          locationLabel: formatSlotLocationLabel(idMatches[0]),
        };
      }
      const nameMatches = armorStorageLookup.byName.get(cand.name.trim().toLowerCase());
      if (nameMatches && nameMatches.length > 0) {
        return {
          owned: true,
          candidate: cand,
          matchedSlot: nameMatches[0],
          locationLabel: formatSlotLocationLabel(nameMatches[0]),
        };
      }
      if (
        armorStorageLookup.equippedIds.has(cand.itemId % 1000000) ||
        armorStorageLookup.equippedNames.has(cand.name.trim().toLowerCase())
      ) {
        return {
          owned: true,
          candidate: cand,
          matchedSlot: null,
          locationLabel: 'Equipped',
        };
      }
    }
    return {
      owned: false,
      candidate: candidates[0],
      matchedSlot: null,
      locationLabel: 'Not in storage',
    };
  };

  const renderArmorSetsSection = (zoneId: FieldOperationZoneId) => {
    const tiers = FIELD_OP_ARMOR_TIERS[zoneId];
    const isArmorOpen = expandedArmorTrackers[zoneId];
    const activeTierFilter = armorTierFilterByZone[zoneId] || 'all';
    const activeRoleFilter = armorRoleFilterByZone[zoneId] || 'all';

    let zoneOwnedPieces = 0;
    let zoneTotalPieces = 0;
    let zoneCompletedRoleSets = 0;

    for (const tier of tiers) {
      for (const roleMeta of ARMOR_ROLE_LIST) {
        let roleOwned = 0;
        for (const slotMeta of ARMOR_SLOT_META) {
          zoneTotalPieces += 1;
          const status = resolveArmorPieceStatus(tier.roles[roleMeta.id][slotMeta.key]);
          if (status.owned) {
            roleOwned += 1;
            zoneOwnedPieces += 1;
          }
        }
        if (roleOwned === 5) zoneCompletedRoleSets += 1;
      }
    }

    const visibleTiers = tiers.filter((t) => activeTierFilter === 'all' || t.id === activeTierFilter);
    const visibleRoles = ARMOR_ROLE_LIST.filter(
      (r) => activeRoleFilter === 'all' || r.id === activeRoleFilter
    );

    const zoneSubtitleMap: Record<FieldOperationZoneId, string> = {
      occult_crescent: "Arcanaut's Exploratory Sets · Special Attribute & Forked Tower Upgrades",
      bozja_zadnor: "Bozjan, Law's Order & Blade's Sets · Haste & Delubrum Reginae / Dalriada",
      eureka: 'Anemos AF3 & Elemental (+1/+2 Physeos) · Logos & Baldesion Arsenal',
    };

    const expansionTag = tiers[0]?.expansion || 'Dawntrail';

    return (
      <div
        id={`field-armor-sets-${zoneId}`}
        className="rounded-xl border border-amber-500/35 bg-gradient-to-b from-[#181c28] to-[#12151e] overflow-hidden"
      >
        {/* Collapsible Header */}
        <button
          type="button"
          aria-expanded={isArmorOpen}
          onClick={() =>
            setExpandedArmorTrackers((prev) => ({
              ...prev,
              [zoneId]: !prev[zoneId],
            }))
          }
          className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-amber-500/[0.04] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0d1018] border border-amber-500/40 flex items-center justify-center text-[#e5c158] shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-[#faf0d7]">
                  Field Operation Armor Sets
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-amber-500/15 border border-amber-500/35 text-[#e5c158]">
                  {expansionTag}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{zoneSubtitleMap[zoneId]}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-2 font-mono tabular-nums text-xs">
              <span
                className={`px-2.5 py-1 rounded-md border font-semibold ${
                  zoneOwnedPieces > 0
                    ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-300'
                    : 'bg-[#0d1018] border-slate-700/80 text-slate-300'
                }`}
              >
                {zoneOwnedPieces}/{zoneTotalPieces} Pieces
              </span>
              {zoneCompletedRoleSets > 0 && (
                <span className="px-2.5 py-1 rounded-md border bg-amber-500/15 border-amber-500/40 text-[#e5c158] font-semibold">
                  {zoneCompletedRoleSets} Full {zoneCompletedRoleSets === 1 ? 'Set' : 'Sets'}
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#e5c158] transition-transform duration-200 ${
                isArmorOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        {isArmorOpen && (
          <div className="px-4 pb-4 pt-3 border-t border-amber-500/20 space-y-4">
            {/* Tier & Role Filter Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              {/* Tier Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setArmorTierFilterByZone((prev) => ({ ...prev, [zoneId]: 'all' }))
                  }
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    activeTierFilter === 'all'
                      ? 'bg-amber-500/20 border-amber-400/60 text-[#faf0d7]'
                      : 'bg-[#0d1018] border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-amber-500/35'
                  }`}
                >
                  All Tiers ({tiers.length})
                </button>
                {tiers.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() =>
                      setArmorTierFilterByZone((prev) => ({ ...prev, [zoneId]: tier.id }))
                    }
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      activeTierFilter === tier.id
                        ? 'bg-amber-500/20 border-amber-400/60 text-[#faf0d7]'
                        : 'bg-[#0d1018] border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-amber-500/35'
                    }`}
                  >
                    {tier.shortLabel}
                  </button>
                ))}
              </div>

              {/* Role Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setArmorRoleFilterByZone((prev) => ({ ...prev, [zoneId]: 'all' }))
                  }
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    activeRoleFilter === 'all'
                      ? 'bg-amber-500/20 border-amber-400/60 text-[#faf0d7]'
                      : 'bg-[#0d1018] border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-amber-500/35'
                  }`}
                >
                  All Roles
                </button>
                {ARMOR_ROLE_LIST.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() =>
                      setArmorRoleFilterByZone((prev) => ({ ...prev, [zoneId]: role.id }))
                    }
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      activeRoleFilter === role.id
                        ? 'bg-amber-500/20 border-amber-400/60 text-[#faf0d7]'
                        : 'bg-[#0d1018] border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-amber-500/35'
                    }`}
                  >
                    {role.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tier Sections */}
            <div className="space-y-5">
              {visibleTiers.map((tier) => {
                let tierOwnedCount = 0;
                let tierFullSets = 0;
                const tierTotalCount = visibleRoles.length * 5;

                const roleEvaluations = visibleRoles.map((roleMeta) => {
                  const slotStatuses = ARMOR_SLOT_META.map((slotMeta) => {
                    const status = resolveArmorPieceStatus(tier.roles[roleMeta.id][slotMeta.key]);
                    if (status.owned) tierOwnedCount += 1;
                    return { slotMeta, status };
                  });
                  const ownedCount = slotStatuses.filter((s) => s.status.owned).length;
                  if (ownedCount === 5) tierFullSets += 1;
                  return { roleMeta, slotStatuses, ownedCount };
                });

                return (
                  <div key={tier.id} className="space-y-3">
                    {/* Tier Header Strip */}
                    <div className="rounded-xl border border-amber-500/30 bg-[#0d1018]/90 px-3.5 py-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#faf0d7]">{tier.label}</span>
                          <span className="px-2 py-0.5 rounded bg-[#181c28] border border-amber-500/35 text-[11px] font-mono tabular-nums font-semibold text-[#e5c158]">
                            {tier.itemLevelLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-[11px] font-semibold text-amber-200">
                            {tier.bonusBadge}
                          </span>
                        </div>
                        <div className="text-xs font-mono tabular-nums font-semibold text-slate-300">
                          <span className={tierOwnedCount > 0 ? 'text-emerald-300' : 'text-slate-400'}>
                            {tierOwnedCount}/{tierTotalCount}
                          </span>{' '}
                          Pieces
                          {activeRoleFilter === 'all' && (
                            <span className="text-slate-500"> · {tierFullSets}/7 Sets</span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">{tier.requirementNote}</p>

                      {/* Clickable Required Currencies & Materials */}
                      <div className="flex flex-wrap items-center gap-2">
                        {tier.currencies.map((curr) => {
                          const matDef = fieldMaterialByName.get(curr.name.trim().toLowerCase());
                          const ownedQty = matDef
                            ? Math.max(
                                getOwnedQuantityByName(countsByName, matDef.name, countsById),
                                getWalletCurrencyOwned(matDef.name)
                              )
                            : getOwnedQuantityByName(countsByName, curr.name, countsById);
                          const inspectPayload = matDef
                            ? buildFieldOpInspectableItem(matDef, inventory)
                            : null;

                          return (
                            <button
                              key={curr.name}
                              type="button"
                              onMouseEnter={(e) => {
                                if (!inspectPayload) return;
                                setHoveredSlotState({
                                  slot: inspectPayload.slot,
                                  rect: e.currentTarget.getBoundingClientRect(),
                                });
                                prewarmItemInspector(inspectPayload.item);
                              }}
                              onMouseLeave={() => setHoveredSlotState(null)}
                              onClick={() => {
                                if (!inspectPayload) return;
                                setHoveredSlotState(null);
                                onSelectItem(inspectPayload.item, inspectPayload.slot);
                              }}
                              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-amber-500/30 bg-[#141824] hover:border-amber-400/65 hover:bg-[#1a1f2e] transition-colors cursor-pointer text-left"
                            >
                              {inspectPayload && (
                                <div className="w-5 h-5 rounded overflow-hidden border border-amber-500/35 shrink-0">
                                  <FFXIVItemIcon
                                    flush
                                    roundedClassName="rounded-none"
                                    icon={inspectPayload.item.icon}
                                    name={inspectPayload.item.name}
                                    itemId={inspectPayload.item.id || undefined}
                                    category={inspectPayload.item.category}
                                    sizeClassName="w-full h-full"
                                  />
                                </div>
                              )}
                              <span className="text-xs font-semibold text-[#faf0d7]">
                                {curr.name}
                              </span>
                              <span className="text-[11px] text-slate-400">({curr.note})</span>
                              <span
                                className={`font-mono tabular-nums text-xs font-bold ${
                                  ownedQty > 0 ? 'text-emerald-300' : 'text-slate-500'
                                }`}
                              >
                                ×{ownedQty.toLocaleString()}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 7-Role Card Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {roleEvaluations.map(({ roleMeta, slotStatuses, ownedCount }) => {
                        const isComplete = ownedCount === 5;
                        const isPartial = ownedCount > 0 && ownedCount < 5;

                        return (
                          <div
                            key={`${tier.id}-${roleMeta.id}`}
                            className={`rounded-xl border p-3.5 bg-gradient-to-b from-[#181c28] to-[#12151e] transition-colors space-y-3 ${
                              isComplete
                                ? 'border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.08)]'
                                : isPartial
                                ? 'border-amber-500/45'
                                : 'border-amber-500/25 hover:border-amber-500/45'
                            }`}
                          >
                            {/* Role Card Header */}
                            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-800/80">
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-[#faf0d7]">
                                  {roleMeta.label}
                                </div>
                                <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                                  {roleMeta.jobs}
                                </div>
                              </div>
                              <span
                                className={`px-2 py-0.5 rounded-md border text-xs font-mono tabular-nums font-bold shrink-0 ${
                                  isComplete
                                    ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                                    : isPartial
                                    ? 'bg-amber-500/15 border-amber-500/40 text-[#e5c158]'
                                    : 'bg-[#0d1018] border-slate-700/80 text-slate-400'
                                }`}
                              >
                                {isComplete ? '5/5 Complete' : `${ownedCount}/5`}
                              </span>
                            </div>

                            {/* 5 Armor Piece Rows */}
                            <div className="space-y-1.5">
                              {slotStatuses.map(({ slotMeta, status }) => {
                                const { item, slot } = buildArmorInspectableItem(
                                  status.candidate,
                                  tier,
                                  status.matchedSlot,
                                  status.owned && !status.matchedSlot ? status.locationLabel : undefined
                                );

                                return (
                                  <button
                                    key={`${tier.id}-${roleMeta.id}-${slotMeta.key}`}
                                    type="button"
                                    onMouseEnter={(e) => {
                                      setHoveredSlotState({
                                        slot,
                                        rect: e.currentTarget.getBoundingClientRect(),
                                      });
                                      prewarmItemInspector(item);
                                    }}
                                    onMouseLeave={() => setHoveredSlotState(null)}
                                    onClick={() => {
                                      setHoveredSlotState(null);
                                      onSelectItem(item, slot);
                                    }}
                                    className={`w-full rounded-lg border px-2.5 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer group ${
                                      status.owned
                                        ? 'bg-emerald-500/[0.06] border-emerald-500/35 hover:border-emerald-400/70'
                                        : 'bg-[#0d1018]/80 border-slate-800/90 hover:border-amber-500/45 hover:bg-[#131724]'
                                    }`}
                                  >
                                    <div
                                      className={`w-9 h-9 rounded-md overflow-hidden border shrink-0 ${
                                        status.owned
                                          ? 'border-emerald-400/55'
                                          : 'border-amber-500/35 group-hover:border-amber-400/60'
                                      }`}
                                    >
                                      <FFXIVItemIcon
                                        flush
                                        roundedClassName="rounded-none"
                                        icon={item.icon}
                                        name={item.name}
                                        itemId={item.id || undefined}
                                        category={item.category}
                                        sizeClassName="w-full h-full"
                                      />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                      <div
                                        className={`text-xs font-semibold leading-snug whitespace-normal break-words ${
                                          status.owned
                                            ? 'text-[#faf0d7] group-hover:text-emerald-200'
                                            : 'text-slate-200 group-hover:text-[#faf0d7]'
                                        }`}
                                      >
                                        {status.candidate.name}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] mt-0.5">
                                        <span className="text-slate-400">
                                          {slotMeta.label} · i{status.candidate.itemLevel}
                                        </span>
                                        {status.candidate.slotBonus && (
                                          <span className="text-[#e5c158] font-medium">
                                            · {status.candidate.slotBonus}
                                          </span>
                                        )}
                                        {status.owned && (
                                          <span className="text-emerald-300 font-medium">
                                            · {status.locationLabel}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <div className="shrink-0">
                                      {status.owned ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                      ) : (
                                        <Circle className="w-4 h-4 text-slate-600 group-hover:text-amber-400/70" />
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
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
    );
  };

  return (
    <div id="field-operations-view" className="space-y-5">
      {/* Unified Header & Control Container */}
      <PageHeader
        eyebrow="Exploratory Forays · Occult Crescent · Bozja · Eureka"
        title="Field Operations"
        accent="lime"
        isDarkMode={true}
      >
        {/* Search & Expand/Collapse Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="field-ops-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Phantom Jobs, Lost Actions, Logos recipes, Logograms, Fragments, Crystals..."
              className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-[#070A12] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-lime-400/70 focus:ring-1 focus:ring-lime-400/30 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear Field Operations search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            id="field-ops-expand-toggle"
            type="button"
            onClick={toggleAllZones}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-lime-500/35 bg-lime-950/30 hover:bg-lime-950/55 text-lime-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{anyExpanded ? 'Collapse All Zones' : 'Expand All Zones'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                anyExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </PageHeader>

      {/* Three Collapsible Zone Accordion Bars (Newest-to-Oldest, Closed by Default) */}
      <div className="space-y-4">
        {FIELD_OPERATION_ZONES.map((zone) => {
          const isOpen = expandedZones[zone.id];

          return (
            <section
              key={zone.id}
              id={`field-zone-${zone.id}`}
              className={`rounded-2xl border overflow-hidden transition-colors ${
                isOpen
                  ? 'bg-[#0B101B] border-lime-500/45 shadow-[0_6px_28px_rgba(0,0,0,0.45)]'
                  : 'bg-[#0A0E1A] border-slate-800 hover:border-lime-500/40'
              }`}
            >
              {/* Accordion Header Row */}
              <div
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                onClick={() =>
                  setExpandedZones((prev) => ({
                    ...prev,
                    [zone.id]: !prev[zone.id],
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedZones((prev) => ({
                      ...prev,
                      [zone.id]: !prev[zone.id],
                    }));
                  }
                }}
                className={`w-full text-left p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 cursor-pointer transition-colors hover:bg-slate-900/45 ${
                  isOpen ? 'border-b border-slate-800/90' : ''
                }`}
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="font-readable flex flex-wrap items-center gap-2 text-[13px] text-slate-300">
                    <span className="font-sans text-xs font-semibold text-lime-400">
                      {zone.expansion}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Patch {zone.patchRange}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-400">{zone.hubLocation}</span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="font-sans text-lg font-bold tracking-[0.02em] text-white">
                      {zone.title}
                    </h2>
                    <span className="font-readable text-[13px] text-slate-300">
                      {zone.subtitle}
                    </span>
                  </div>
                </div>

                {/* Open Relic Planner Button + Chevron */}
                <div className="flex items-center justify-end gap-3.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToRelicSeries(zone.relicSeriesId, zone.expansion);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-purple-500/45 bg-purple-950/35 hover:bg-purple-900/45 text-purple-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title={`Jump to ${zone.relicSeriesTitle} in Relic Weapon & Tool Planner`}
                  >
                    <Award className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                    <span>Open Relic Planner</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-lime-400' : 'text-slate-400'
                    }`}
                  />
                </div>
              </div>

              {/* Expanded Zone Body */}
              {isOpen && (
                <div className="p-5 space-y-6 bg-[#070A12]">
                  {/* ========================================================== */}
                  {/* ZONE 1: OCCULT CRESCENT (DAWNTRAIL 7.25+)                 */}
                  {/* ========================================================== */}
                  {zone.id === 'occult_crescent' && (
                    <>
                      {/* Knowledge Level & Milestones Row (Strictly Read-Only) */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Read-Only Knowledge Level Summary */}
                        <div className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold text-white">Knowledge Level</h3>
                              <p className="text-xs text-slate-400">
                                South Horn cap (Lv. {OCCULT_MAX_KNOWLEDGE_LEVEL}) · Forked Tower: Blood prerequisite
                              </p>
                            </div>
                            <span
                              className={`text-xs font-bold font-mono tabular-nums shrink-0 ${
                                syncSummary.occultKnowledgeCapVerified
                                  ? 'text-lime-400'
                                  : syncSummary.occultKnowledgeLevel !== null
                                  ? 'text-cyan-300'
                                  : 'text-slate-300'
                              }`}
                            >
                              {syncSummary.occultKnowledgeLevel !== null
                                ? `Lv. ${syncSummary.occultKnowledgeLevel} / ${OCCULT_MAX_KNOWLEDGE_LEVEL}${syncSummary.occultKnowledgeCapVerified ? ' · Max' : ''}`
                                : `Cap Lv. ${OCCULT_MAX_KNOWLEDGE_LEVEL}`}
                            </span>
                          </div>

                          <div className="w-full h-2 rounded-full overflow-hidden bg-slate-900">
                            <div
                              className="h-full bg-gradient-to-r from-lime-500 to-emerald-400 transition-all duration-200"
                              style={{
                                width: `${
                                  syncSummary.occultKnowledgeLevel !== null
                                    ? Math.min(100, Math.round((syncSummary.occultKnowledgeLevel / OCCULT_MAX_KNOWLEDGE_LEVEL) * 100))
                                    : syncSummary.occultKnowledgeCapVerified
                                    ? 100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>

                          <div className="pt-2 border-t border-slate-800/80 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400">Demiatmas in Storage</span>
                              <span className="font-mono tabular-nums font-bold text-lime-300">
                                {syncSummary.demiatmaOwnedTotal} / 18 ({syncSummary.demiatmaReadyTypes}/6 Types Ready)
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400">Arcanaut&apos;s +2 Pieces</span>
                              <span className="font-mono tabular-nums font-semibold text-slate-200">
                                {syncSummary.arcanautPlus2PiecesCount} Owned
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* South Horn & Forked Tower Milestones */}
                        <div className="lg:col-span-7 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-white">
                              South Horn &amp; Forked Tower: Blood Milestones
                            </h3>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400">
                              {syncSummary.occultClearedCount} / {OCCULT_MILESTONES.length} Cleared
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {OCCULT_MILESTONES.map((ms) => {
                              const status = syncSummary.occultMilestones[ms.id];
                              const done = Boolean(status?.cleared);
                              return (
                                <div
                                  key={ms.id}
                                  className={`rounded-xl border p-2.5 text-left flex items-start gap-2.5 ${
                                    done
                                      ? 'bg-lime-950/30 border-lime-500/45 text-lime-100'
                                      : 'bg-[#070A12] border-slate-800 text-slate-400 opacity-75'
                                  }`}
                                >
                                  {done ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold truncate">{ms.title}</div>
                                    <div className={`text-[11px] truncate ${done ? 'text-slate-300' : 'text-slate-500'}`}>
                                      {ms.subtitle}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Phantom Jobs Mastery Compact Grid (Strictly Read-Only) */}
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-white">
                              Phantom Jobs Mastery ({PHANTOM_JOBS.length - 1} Jobs + Phantom Freelancer)
                            </h3>
                            <p className="text-xs text-slate-400">
                              Hover or click any Phantom Job for unlock source &amp; signature actions · Lv. 6 grants a Phantom Mastery stack
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2.5">
                          {filteredPhantomJobs.map((job) => {
                            const target: InspectedFieldActionTarget = {
                              kind: 'phantom',
                              action: job,
                            };
                            return (
                              <button
                                key={job.id}
                                type="button"
                                onMouseEnter={(e) => {
                                  setHoveredActionState({
                                    target,
                                    rect: e.currentTarget.getBoundingClientRect(),
                                    ownedMaterialCount: 0,
                                    materialLabel: '',
                                  });
                                }}
                                onMouseLeave={() => setHoveredActionState(null)}
                                onClick={() => {
                                  setHoveredActionState(null);
                                  onInspectAction(target);
                                }}
                                className={`group rounded-xl border p-2.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${getFieldOpCardSurfaceClass(
                                  false,
                                  isDarkMode
                                )}`}
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="text-[10.5px] font-medium text-lime-400 truncate">
                                    {job.roleTag}
                                  </div>
                                  <h4 className="text-xs font-bold text-white group-hover:text-lime-200 leading-snug truncate">
                                    {job.name}
                                  </h4>
                                </div>

                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded bg-[#070A12] border border-slate-800 text-[10px] font-mono tabular-nums font-bold text-slate-300">
                                    Max Lv. {job.maxLevel}
                                  </span>
                                  <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-lime-300 shrink-0" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Occult Crescent Interactive Zone Map & Spawn Coordinates */}
                      <FieldOperationMapPanel
                        zoneId="occult_crescent"
                        inventory={inventory}
                        countsByName={countsByName}
                        onSelectItem={onSelectItem}
                        isDarkMode={isDarkMode}
                      />

                      {/* Occult Crescent Field Operation Armor Sets */}
                      {renderArmorSetsSection('occult_crescent')}

                      {/* Occult Crescent Live Currencies, Coffers & Relic Materials */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <PackageCheck className="w-4 h-4 text-lime-400" />
                            <span>Occult Crescent Currencies, Coffers &amp; Relic Materials (Live Bags &amp; Retainers)</span>
                          </h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                          {filteredOccultMaterials.map(renderMaterialCard)}
                        </div>
                      </div>
                    </>
                  )}

                  {/* ========================================================== */}
                  {/* ZONE 2: BOZJA & ZADNOR (SHADOWBRINGERS 5.35–5.55)          */}
                  {/* ========================================================== */}
                  {zone.id === 'bozja_zadnor' && (
                    <>
                      {/* Resistance Rank, Honors & Raid Milestones (Strictly Read-Only) */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Read-Only Resistance Rank + Honors */}
                        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-4">
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-bold text-white">Resistance Rank</h3>
                                <p className="text-xs text-slate-400">
                                  Rank 10 unlocks Castrum · Rank {BOZJA_MAX_RESISTANCE_RANK} unlocks Resistance Honors
                                </p>
                              </div>
                              <span
                                className={`text-xs font-bold font-mono tabular-nums shrink-0 ${
                                  syncSummary.bozjaRank25Verified
                                    ? 'text-lime-400'
                                    : syncSummary.bozjaResistanceRank !== null
                                    ? 'text-cyan-300'
                                    : 'text-slate-400'
                                }`}
                              >
                                {syncSummary.bozjaResistanceRank !== null
                                  ? `Rank ${syncSummary.bozjaResistanceRank} / ${BOZJA_MAX_RESISTANCE_RANK}${syncSummary.bozjaRank25Verified ? ' · Max Rank' : ''}`
                                  : `Rank — / ${BOZJA_MAX_RESISTANCE_RANK}`}
                              </span>
                            </div>

                            <div className="w-full h-2 rounded-full overflow-hidden bg-slate-900">
                              <div
                                className="h-full bg-gradient-to-r from-lime-500 to-emerald-400 transition-all duration-200"
                                style={{
                                  width: `${
                                    syncSummary.bozjaResistanceRank !== null
                                      ? Math.min(100, Math.round((syncSummary.bozjaResistanceRank / BOZJA_MAX_RESISTANCE_RANK) * 100))
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>

                            {(syncSummary.bozjaMettle !== null ||
                              syncSummary.bozjaLostFindsCacheTotalCount !== null ||
                              syncSummary.bozjaLostFindsHolsterCount !== null) && (
                              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-slate-300 pt-0.5">
                                {syncSummary.bozjaMettle !== null && (
                                  <span>
                                    Mettle: <strong className="text-lime-300">{syncSummary.bozjaMettle.toLocaleString()}</strong>
                                    {syncSummary.bozjaNextRankMettle !== null && syncSummary.bozjaNextRankMettle > 0 && (
                                      <span className="text-slate-400">
                                        {' '}/ {syncSummary.bozjaNextRankMettle.toLocaleString()} next
                                      </span>
                                    )}
                                  </span>
                                )}
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 ml-auto">
                                  {syncSummary.bozjaLostFindsCacheTotalCount !== null && (
                                    <span>
                                      Lost Finds Cache:{' '}
                                      <strong className="text-cyan-300">
                                        {syncSummary.bozjaLostFindsCacheTotalCount.toLocaleString()}
                                      </strong>
                                    </span>
                                  )}
                                  {syncSummary.bozjaLostFindsHolsterCount !== null && (
                                    <span>
                                      Lost Finds Holster:{' '}
                                      <strong className="text-emerald-300">
                                        {syncSummary.bozjaLostFindsHolsterCount.toLocaleString()}
                                      </strong>
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {resolvedHolsterEntries.length > 0 && (
                              <div className="pt-2 border-t border-slate-800/70 space-y-2">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-semibold text-slate-300">
                                    Stocked in Lost Finds Holster
                                  </span>
                                  <span className="font-mono tabular-nums text-cyan-300">
                                    {resolvedHolsterEntries.length} Action{resolvedHolsterEntries.length !== 1 ? 's' : ''}
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
                                  {resolvedHolsterEntries.map((entry) => {
                                    const matched = entry.matchedAction;
                                    const inner = (
                                      <>
                                        <div className="flex items-center gap-2 min-w-0">
                                          <FieldActionIcon
                                            actionId={matched?.id || 'lost_protect'}
                                            name={entry.name}
                                            category={matched?.category || 'Item-Related'}
                                            sizeClassName="w-6 h-6"
                                            showCornerBadge={false}
                                          />
                                          <span className="text-[11px] font-semibold text-slate-100 truncate">
                                            {entry.name}
                                          </span>
                                        </div>
                                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-[10.5px] font-mono tabular-nums font-bold text-cyan-300 shrink-0">
                                          ×{entry.quantity}
                                        </span>
                                      </>
                                    );

                                    if (matched) {
                                      const fragOwned = getLostActionFragmentCount(
                                        matched,
                                        countsByName,
                                        countsById
                                      );
                                      const sources = getLostActionSourceFragments(matched);
                                      const materialLabel =
                                        sources.length > 1
                                          ? `Forgotten Fragment of ${sources
                                              .map((s) => s.name.replace(/^Forgotten Fragment of /, ''))
                                              .join(' / ')}`
                                          : matched.fragmentName;
                                      const target: InspectedFieldActionTarget = {
                                        kind: 'lost',
                                        action: matched,
                                      };
                                      return (
                                        <button
                                          key={entry.key}
                                          type="button"
                                          onMouseEnter={(e) => {
                                            setHoveredActionState({
                                              target,
                                              rect: e.currentTarget.getBoundingClientRect(),
                                              ownedMaterialCount: fragOwned,
                                              materialLabel,
                                              cacheCount: getLostActionCacheCount(matched),
                                              holsterCount: getLostActionHolsterCount(matched),
                                              isDiscovered: isLostActionDiscovered(matched),
                                              cacheObserved: syncSummary.bozjaLostFindsCacheObserved,
                                            });
                                          }}
                                          onMouseLeave={() => setHoveredActionState(null)}
                                          onClick={() => {
                                            setHoveredActionState(null);
                                            onInspectAction(target);
                                          }}
                                          className={`rounded-lg border px-2 py-1.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer min-w-0 ${getFieldOpCardSurfaceClass(
                                            true,
                                            isDarkMode
                                          )}`}
                                        >
                                          {inner}
                                        </button>
                                      );
                                    }

                                    return (
                                      <div
                                        key={entry.key}
                                        className={`rounded-lg border px-2 py-1.5 flex items-center justify-between gap-2 min-w-0 ${getFieldOpCardSurfaceClass(
                                          true,
                                          isDarkMode
                                        )}`}
                                      >
                                        {inner}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Read-Only Resistance Honors / Rays */}
                          <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-200">
                                Resistance Honors / Rays
                              </span>
                              <span className="font-mono tabular-nums text-slate-400">
                                {syncSummary.bozjaValorRank !== null &&
                                syncSummary.bozjaFortitudeRank !== null &&
                                syncSummary.bozjaSuccorRank !== null
                                  ? `${syncSummary.bozjaValorRank + syncSummary.bozjaFortitudeRank + syncSummary.bozjaSuccorRank} / ${BOZJA_MAX_HONOR_RANK * 3} Stacks`
                                  : `— / ${BOZJA_MAX_HONOR_RANK * 3} Stacks`}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {(
                                [
                                  ['valor', 'Valor', 'Ray of Valor', '+Damage', syncSummary.bozjaValorRank],
                                  ['fortitude', 'Fortitude', 'Ray of Fortitude', '+Max HP', syncSummary.bozjaFortitudeRank],
                                  ['succor', 'Succor', 'Ray of Succor', '+Healing', syncSummary.bozjaSuccorRank],
                                ] as const
                              ).map(([key, label, statusName, sub, rankVal]) => (
                                <div
                                  key={key}
                                  className="rounded-lg border border-slate-800 bg-[#070A12] px-2.5 py-2 flex items-center gap-2.5 min-w-0"
                                >
                                  <HonorBuffIcon
                                    honorKey={key}
                                    label={label}
                                    statusName={statusName}
                                    stacks={rankVal}
                                  />
                                  <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="text-xs font-semibold text-white truncate">
                                        {label}
                                      </span>
                                      <span
                                        className={`text-[11px] font-mono tabular-nums font-bold shrink-0 ${
                                          rankVal !== null && rankVal > 0 ? 'text-lime-300' : 'text-slate-400'
                                        }`}
                                      >
                                        {rankVal !== null ? `${rankVal}/${BOZJA_MAX_HONOR_RANK}` : `— / ${BOZJA_MAX_HONOR_RANK}`}
                                      </span>
                                    </div>
                                    <div className="text-[10.5px] text-slate-400 truncate leading-tight">{sub}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Bozja & Zadnor Raid Milestones */}
                        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-white">
                              Bozja &amp; Zadnor Raid Clears
                            </h3>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400">
                              {syncSummary.bozjaClearedCount} / {BOZJA_MILESTONES.length} Cleared
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {BOZJA_MILESTONES.map((ms) => {
                              const status = syncSummary.bozjaMilestones[ms.id];
                              const done = Boolean(status?.cleared);
                              return (
                                <div
                                  key={ms.id}
                                  className={`rounded-xl border p-3 text-left flex items-start gap-2.5 ${
                                    done
                                      ? 'bg-lime-950/30 border-lime-500/45 text-lime-100'
                                      : 'bg-[#070A12] border-slate-800 text-slate-400 opacity-75'
                                  }`}
                                >
                                  {done ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold">{ms.title}</div>
                                    <div className={`text-[11px] mt-0.5 ${done ? 'text-slate-300' : 'text-slate-500'}`}>
                                      {ms.subtitle}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Bozja & Zadnor Interactive Zone Maps & Spawn Coordinates */}
                      <FieldOperationMapPanel
                        zoneId="bozja_zadnor"
                        inventory={inventory}
                        countsByName={countsByName}
                        syncedCurrencies={syncedCurrencies}
                        onSelectItem={onSelectItem}
                        isDarkMode={isDarkMode}
                      />

                      {/* Lost Actions Codex (Icons + Compact Grid / Detailed Cards + Sort & Filter) */}
                      <div className="space-y-3">
                        <div className="flex flex-col gap-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div>
                              <h3 className="text-sm font-bold text-white flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <Swords className="w-4 h-4 text-lime-400 shrink-0" />
                                <span>
                                  Lost Actions Codex · {lostDiscoveredCount} / {BOZJA_LOST_ACTIONS.length} Discovered
                                </span>
                              </h3>
                              <p className="text-xs text-slate-400">
                                <span className="font-mono tabular-nums text-cyan-300">
                                  {lostCacheStockedCount}
                                </span>{' '}
                                stocked in Cache ·{' '}
                                <span className="font-mono tabular-nums text-lime-300">
                                  {lostFragReadyCount}
                                </span>{' '}
                                with unappraised fragments
                                {!syncSummary.bozjaLostFindsCacheObserved &&
                                  ' · Open your Lost Finds Cache in Gangos, Bozja, or Zadnor once to sync Cache stock'}
                              </p>
                            </div>

                            {/* Compact Grid / Detailed Cards Toggle */}
                            <div
                              role="group"
                              aria-label="Lost Actions layout mode"
                              className="inline-flex items-center h-9 p-0.5 rounded-xl border text-[11px] font-semibold shrink-0 bg-[#07090E] border-slate-800/90 self-start sm:self-auto"
                            >
                              <button
                                type="button"
                                aria-pressed={actionViewMode === 'compact'}
                                onClick={() => setActionViewMode('compact')}
                                className={`inline-flex items-center gap-1.5 h-full px-2.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                                  actionViewMode === 'compact'
                                    ? 'bg-lime-500/20 text-lime-200 border-lime-400/50 shadow-[0_0_8px_rgba(132,204,22,0.2)]'
                                    : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                                <span>Compact Grid</span>
                              </button>
                              <button
                                type="button"
                                aria-pressed={actionViewMode === 'detailed'}
                                onClick={() => setActionViewMode('detailed')}
                                className={`inline-flex items-center gap-1.5 h-full px-2.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                                  actionViewMode === 'detailed'
                                    ? 'bg-lime-500/20 text-lime-200 border-lime-400/50 shadow-[0_0_8px_rgba(132,204,22,0.2)]'
                                    : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <Rows3 className="w-3.5 h-3.5 shrink-0" />
                                <span>Detailed Cards</span>
                              </button>
                            </div>
                          </div>

                          {/* Category Filters + Availability Filter + Sort Dropdown */}
                          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {LOST_CATEGORY_OPTIONS.map((cat) => {
                                const isActive = lostCategoryFilter === cat;
                                const catMeta = cat === 'All' ? null : LOST_CATEGORY_META[cat];
                                const CatIcon = catMeta?.Icon;
                                const catCount =
                                  cat === 'All'
                                    ? BOZJA_LOST_ACTIONS.length
                                    : lostCategoryTotals[cat].total;
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setLostCategoryFilter(cat)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                      isActive
                                        ? 'bg-lime-500/20 border-lime-400/60 text-lime-300'
                                        : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                    }`}
                                  >
                                    {CatIcon && (
                                      <CatIcon
                                        className={`w-3.5 h-3.5 shrink-0 ${catMeta.iconClass}`}
                                      />
                                    )}
                                    <span>{cat}</span>
                                    <span
                                      className={`text-[10px] font-mono tabular-nums ${
                                        isActive ? 'text-lime-200/80' : 'text-slate-500'
                                      }`}
                                    >
                                      {catCount}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                              <ThemedSelect
                                ariaLabel="Filter Lost Actions by Stock or Discovery"
                                accentColor="lime"
                                value={lostStockFilter}
                                onChange={(val) => setLostStockFilter(val as LostStockFilter)}
                                options={LOST_STOCK_FILTER_OPTIONS}
                                className="w-full sm:w-60"
                              />
                              <ThemedSelect
                                ariaLabel="Sort Lost Actions"
                                accentColor="lime"
                                value={lostSortMode}
                                onChange={(val) => setLostSortMode(val as LostActionSortMode)}
                                options={LOST_SORT_OPTIONS}
                                className="w-full sm:w-72"
                              />
                            </div>
                          </div>
                        </div>

                        {groupedLostSections.length === 0 ? (
                          <div className="rounded-xl border border-slate-800/90 bg-[#0B101B] p-6 text-center text-xs text-slate-400">
                            No Lost Actions match the active filter.
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {groupedLostSections.map(({ category, actions: sectionActions, stats }) => {
                              const catMeta = LOST_CATEGORY_META[category];
                              const CatIcon = catMeta.Icon;

                              const renderLostActionCard = (act: LostActionDef) => {
                                const fragCount = getLostActionFragmentCount(
                                  act,
                                  countsByName,
                                  countsById
                                );
                                const sourceFragments = getLostActionSourceFragments(act);
                                const materialLabel =
                                  sourceFragments.length > 1
                                    ? `Forgotten Fragment of ${sourceFragments
                                        .map((s) => s.name.replace(/^Forgotten Fragment of /, ''))
                                        .join(' / ')}`
                                    : act.fragmentName;
                                const cacheCount = getLostActionCacheCount(act);
                                const holsterCount = getLostActionHolsterCount(act);
                                const isDiscovered = isLostActionDiscovered(act);
                                const target: InspectedFieldActionTarget = { kind: 'lost', action: act };

                                if (actionViewMode === 'compact') {
                                  return (
                                    <button
                                      key={act.id}
                                      type="button"
                                      onMouseEnter={(e) => {
                                        setHoveredActionState({
                                          target,
                                          rect: e.currentTarget.getBoundingClientRect(),
                                          ownedMaterialCount: fragCount,
                                          materialLabel,
                                          cacheCount,
                                          holsterCount,
                                          isDiscovered,
                                          cacheObserved: syncSummary.bozjaLostFindsCacheObserved,
                                        });
                                      }}
                                      onMouseLeave={() => setHoveredActionState(null)}
                                      onClick={() => {
                                        setHoveredActionState(null);
                                        onInspectAction(target);
                                      }}
                                      className={`group min-w-0 overflow-hidden rounded-xl border p-2.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${getFieldOpCardSurfaceClass(
                                        cacheCount > 0,
                                        isDarkMode
                                      )}`}
                                    >
                                      <div className="flex items-start gap-2 min-w-0">
                                        <FieldActionIcon
                                          actionId={act.id}
                                          name={act.name}
                                          category={act.category}
                                          cornerMaterialName={act.fragmentName}
                                          cornerOwned={cacheCount > 0}
                                          sizeClassName="w-9 h-9"
                                          cornerSizeClassName="w-3.5 h-3.5"
                                        />
                                        <div className="min-w-0 flex-1 space-y-0.5">
                                          <div className="text-[10px] font-mono tabular-nums text-slate-400 font-semibold">
                                            R{act.rankRequired}+
                                          </div>
                                          <h4 className="text-xs font-bold text-white group-hover:text-lime-200 line-clamp-2 leading-snug">
                                            {act.name}
                                          </h4>
                                        </div>
                                      </div>

                                      <div className="pt-1.5 border-t border-slate-800/75 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                                        <span className="text-[10.5px] font-sans text-slate-400 truncate">
                                          {act.subType}
                                        </span>
                                        <span
                                          title={`${cacheCount.toLocaleString()} / 200 stocked in Lost Finds Cache`}
                                          className="whitespace-nowrap shrink-0"
                                        >
                                          <span
                                            className={
                                              cacheCount > 0
                                                ? 'font-bold text-amber-300'
                                                : 'text-slate-500'
                                            }
                                          >
                                            {cacheCount.toLocaleString()}
                                          </span>{' '}
                                          <span className="text-[10px] text-slate-500">/ 200</span>
                                        </span>
                                      </div>
                                    </button>
                                  );
                                }

                                return (
                                  <button
                                    key={act.id}
                                    type="button"
                                    onMouseEnter={(e) => {
                                      setHoveredActionState({
                                        target,
                                        rect: e.currentTarget.getBoundingClientRect(),
                                        ownedMaterialCount: fragCount,
                                        materialLabel,
                                        cacheCount,
                                        holsterCount,
                                        isDiscovered,
                                        cacheObserved: syncSummary.bozjaLostFindsCacheObserved,
                                      });
                                    }}
                                    onMouseLeave={() => setHoveredActionState(null)}
                                    onClick={() => {
                                      setHoveredActionState(null);
                                      onInspectAction(target);
                                    }}
                                    className={`group min-w-0 overflow-hidden rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${getFieldOpCardSurfaceClass(
                                      cacheCount > 0,
                                      isDarkMode
                                    )}`}
                                  >
                                    <div className="space-y-2">
                                      <div className="flex items-start justify-between gap-2.5">
                                        <div className="flex items-start gap-2.5 min-w-0">
                                          <FieldActionIcon
                                            actionId={act.id}
                                            name={act.name}
                                            category={act.category}
                                            cornerMaterialName={act.fragmentName}
                                            cornerOwned={cacheCount > 0}
                                            sizeClassName="w-10 h-10"
                                            cornerSizeClassName="w-4 h-4"
                                          />
                                          <div className="min-w-0">
                                            <div className="text-[11px] text-lime-400 font-medium">
                                              {act.category} · {act.subType} · Rank {act.rankRequired}+
                                            </div>
                                            <h4 className="text-sm font-bold text-white group-hover:text-lime-200 truncate">
                                              {act.name}
                                            </h4>
                                          </div>
                                        </div>
                                        <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-lime-300 shrink-0 mt-0.5" />
                                      </div>

                                      <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                                        {act.effect}
                                      </p>
                                    </div>

                                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-3 text-[11px]">
                                      <span
                                        title={materialLabel}
                                        className="text-slate-400 truncate"
                                      >
                                        Source: {materialLabel}
                                      </span>
                                      <span
                                        title={`${cacheCount.toLocaleString()} / 200 stocked in Lost Finds Cache`}
                                        className="font-mono tabular-nums whitespace-nowrap shrink-0"
                                      >
                                        <span
                                          className={
                                            cacheCount > 0
                                              ? 'font-bold text-amber-300'
                                              : 'text-slate-500'
                                          }
                                        >
                                          {cacheCount.toLocaleString()}
                                        </span>{' '}
                                        <span className="text-[10px] text-slate-500">/ 200</span>
                                      </span>
                                    </div>
                                  </button>
                                );
                              };

                              return (
                                <section key={category} className="space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${catMeta.badgeClass}`}
                                      >
                                        <CatIcon className="w-3.5 h-3.5" />
                                      </span>
                                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                                        {category}
                                      </h4>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono tabular-nums text-slate-400">
                                      <span>
                                        <span
                                          className={
                                            stats.owned > 0
                                              ? 'font-semibold text-lime-300'
                                              : 'text-slate-300'
                                          }
                                        >
                                          {stats.owned}
                                        </span>{' '}
                                        / {stats.total}{' '}
                                        <span className="font-sans text-slate-500">Owned</span>
                                      </span>
                                      <span className="text-slate-700">·</span>
                                      <span>
                                        <span className="text-slate-200">{stats.discovered}</span> /{' '}
                                        {stats.total}{' '}
                                        <span className="font-sans text-slate-500">Discovered</span>
                                      </span>
                                      {sectionActions.length !== stats.total && (
                                        <>
                                          <span className="text-slate-700">·</span>
                                          <span className="font-sans text-slate-500">
                                            Showing {sectionActions.length}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  {actionViewMode === 'compact' ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2 overflow-hidden">
                                      {sectionActions.map(renderLostActionCard)}
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 overflow-hidden">
                                      {sectionActions.map(renderLostActionCard)}
                                    </div>
                                  )}
                                </section>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Bozja & Zadnor Field Operation Armor Sets */}
                      {renderArmorSetsSection('bozja_zadnor')}

                      {/* Bozja Currencies, Relic Memories & Forgotten Fragments */}
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <PackageCheck className="w-4 h-4 text-lime-400" />
                            <span>
                              Bozjan Currencies, Resistance Relic Memories &amp; Fragments (Live Bags &amp; Retainers)
                            </span>
                          </h3>
                          <ThemedSelect
                            ariaLabel="Filter Bozja Materials"
                            accentColor="lime"
                            value={bozjaMaterialTab}
                            onChange={(val) =>
                              setBozjaMaterialTab(
                                val as 'all' | 'currency' | 'relic' | 'fragment'
                              )
                            }
                            options={[
                              { value: 'all', label: 'All Bozja Items' },
                              { value: 'currency', label: 'Clusters & Coins' },
                              { value: 'relic', label: 'Resistance Relic Memories' },
                              { value: 'fragment', label: 'Forgotten Fragments' },
                            ]}
                            className="w-full sm:w-56"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                          {filteredBozjaMaterials.map(renderMaterialCard)}
                        </div>
                      </div>
                    </>
                  )}

                  {/* ========================================================== */}
                  {/* ZONE 3: EUREKA (STORMBLOOD 4.25–4.55)                     */}
                  {/* ========================================================== */}
                  {zone.id === 'eureka' && (
                    <>
                      {/* Elemental Level, Magicite Board & Milestones (Strictly Read-Only) */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-4">
                          {/* Read-Only Elemental Level */}
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-bold text-white">Elemental Level</h3>
                                <p className="text-xs text-slate-400">
                                  Anemos (1–20) · Pagos (20–35) · Pyros (35–50) · Hydatos (50–60)
                                </p>
                              </div>
                              <span
                                className={`text-xs font-bold font-mono tabular-nums shrink-0 ${
                                  syncSummary.eurekaLevel60Verified
                                    ? 'text-lime-400'
                                    : syncSummary.eurekaElementalLevel !== null
                                    ? 'text-cyan-300'
                                    : 'text-slate-300'
                                }`}
                              >
                                {syncSummary.eurekaElementalLevel !== null
                                  ? `Lv. ${syncSummary.eurekaElementalLevel} / ${EUREKA_MAX_ELEMENTAL_LEVEL}${syncSummary.eurekaLevel60Verified ? ' · Max' : ''}`
                                  : `Cap Lv. ${EUREKA_MAX_ELEMENTAL_LEVEL}`}
                              </span>
                            </div>

                            <div className="w-full h-2 rounded-full overflow-hidden bg-slate-900">
                              <div
                                className="h-full bg-gradient-to-r from-lime-500 to-emerald-400 transition-all duration-200"
                                style={{
                                  width: `${
                                    syncSummary.eurekaElementalLevel !== null
                                      ? Math.min(100, Math.round((syncSummary.eurekaElementalLevel / EUREKA_MAX_ELEMENTAL_LEVEL) * 100))
                                      : syncSummary.eurekaLevel60Verified
                                      ? 100
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>

                            {syncSummary.eurekaElementalExp !== null && syncSummary.eurekaElementalExp > 0 && (
                              <div className="text-[11px] font-mono tabular-nums text-slate-400">
                                Elemental EXP: <strong className="text-cyan-300">{syncSummary.eurekaElementalExp.toLocaleString()}</strong>
                              </div>
                            )}
                          </div>

                          {/* Read-Only Magicite Board + Logos Manipulator */}
                          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-200">Magicite Board</span>
                                <span className="font-mono tabular-nums text-slate-400">
                                  Max {EUREKA_MAX_MAGICITE_SLOTS} Slots
                                </span>
                              </div>
                              <div className="grid grid-cols-7 gap-1">
                                {[1, 2, 3, 4, 5, 6, 7].map((slotNum) => {
                                  const isBaseSlot = slotNum <= 3;
                                  const verifiedUnlocked =
                                    syncSummary.eurekaLevel60Verified || isBaseSlot;
                                  return (
                                    <div
                                      key={slotNum}
                                      className={`py-1.5 rounded-lg border text-xs font-mono font-bold text-center ${
                                        verifiedUnlocked
                                          ? 'bg-lime-500/15 border-lime-500/45 text-lime-300'
                                          : 'bg-[#070A12] border-slate-800 text-slate-500'
                                      }`}
                                      title={
                                        isBaseSlot
                                          ? `Magicite Slot ${slotNum} (Base)`
                                          : `Magicite Slot ${slotNum} (Optional Upgrade)`
                                      }
                                    >
                                      {slotNum}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-200">
                                  Logos Manipulator
                                </span>
                                <span className="font-mono tabular-nums text-slate-400">
                                  {syncSummary.eurekaLogosUnlockedCount !== null
                                    ? `${syncSummary.eurekaLogosUnlockedCount} / 56 Unlocked`
                                    : '56 Actions'}
                                </span>
                              </div>
                              <div
                                className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                                  syncSummary.eurekaLogosManipulatorVerified
                                    ? 'bg-lime-500/15 border-lime-500/45 text-lime-300'
                                    : 'bg-[#070A12] border-slate-800 text-slate-400'
                                }`}
                              >
                                {syncSummary.eurekaLogosManipulatorVerified ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5 text-lime-400" />
                                    <span>
                                      {syncSummary.eurekaLogosUnlockedCount !== null
                                        ? `${syncSummary.eurekaLogosUnlockedCount} / 56 Logos Unlocked`
                                        : 'Logos Manipulator Unlocked'}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Cpu className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Pyros &amp; Hydatos System</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Eureka Milestones */}
                        <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-white">
                              Eureka &amp; Baldesion Arsenal Progression
                            </h3>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400">
                              {syncSummary.eurekaClearedCount} / {EUREKA_MILESTONES.length} Cleared
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {EUREKA_MILESTONES.map((ms) => {
                              const status = syncSummary.eurekaMilestones[ms.id];
                              const done = Boolean(status?.cleared);
                              return (
                                <div
                                  key={ms.id}
                                  className={`rounded-xl border p-3 text-left flex items-start gap-2.5 ${
                                    done
                                      ? 'bg-lime-950/30 border-lime-500/45 text-lime-100'
                                      : 'bg-[#070A12] border-slate-800 text-slate-400 opacity-75'
                                  }`}
                                >
                                  {done ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold">{ms.title}</div>
                                    <div className={`text-[11px] mt-0.5 ${done ? 'text-slate-300' : 'text-slate-500'}`}>
                                      {ms.subtitle}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Baldesion Arsenal Prep Checklist (Compact Live Storage & Equipped Check) */}
                        <div className="lg:col-span-12 rounded-xl border border-slate-800/90 bg-[#0B101B] p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Shield className="w-4 h-4 text-lime-400 shrink-0" />
                              <div className="min-w-0">
                                <h3 className="text-sm font-bold text-white leading-tight">
                                  Baldesion Arsenal Prep Checklist
                                </h3>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Live storage &amp; equipped readiness check for The Baldesion Arsenal
                                </p>
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-mono font-semibold tabular-nums shrink-0 ${
                                baPrepSummary.readyCount === 3 ? 'text-lime-400' : 'text-slate-400'
                              }`}
                            >
                              {baPrepSummary.readyCount} / 3 Ready
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            {/* 1. Kirin's Osode / Vermilion Cloak */}
                            <div
                              className={`rounded-xl border p-3 flex flex-col gap-2 ${
                                baPrepSummary.bodyReady
                                  ? 'bg-lime-950/30 border-lime-500/45 text-lime-100'
                                  : 'bg-[#070A12] border-slate-800 text-slate-300'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  {baPrepSummary.bodyReady ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white leading-snug">
                                      Kirin&apos;s Osode / Vermilion Cloak
                                    </div>
                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                      Any elemental bonus body piece
                                    </div>
                                  </div>
                                </div>
                                <span
                                  className={`text-[11px] font-mono font-semibold tabular-nums shrink-0 ${
                                    baPrepSummary.bodyReady ? 'text-lime-300' : 'text-slate-500'
                                  }`}
                                >
                                  {baPrepSummary.ownedBodyCount} / 7
                                </span>
                              </div>

                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {baPrepSummary.bodyPieces.map((piece) => (
                                  <button
                                    key={piece.name}
                                    type="button"
                                    onClick={() => {
                                      const inspectItem: FFXIVItem = piece.slot?.item || {
                                        id: -1,
                                        name: piece.name,
                                        icon: '',
                                        itemLevel: 300,
                                        equipLevel: 70,
                                        rarity: 'rare',
                                        category: 'Gear & Glamour',
                                        description: `${piece.name} — Grants massive Elemental Bonus inside The Forbidden Land, Eureka & The Baldesion Arsenal. Exchanged at the Expedition Artisan (${piece.costLabel}).`,
                                        stackSize: 1,
                                        canBeHQ: false,
                                        utility: {
                                          expansion: 'Stormblood',
                                          patchVersion: '4.55',
                                          sourceOrigin: `Expedition Artisan — ${piece.costLabel}`,
                                          isUntradable: true,
                                          isUnique: true,
                                          verdict: 'bis_gear',
                                          verdictLabel: 'Baldesion Arsenal Gear',
                                          verdictReason: `Grants massive Elemental Bonus inside The Forbidden Land, Eureka & The Baldesion Arsenal (${piece.costLabel}).`,
                                          marketBoard: {
                                            isTradable: false,
                                            marketEstimateGil: 0,
                                            vendorSellPrice: 0,
                                          },
                                        },
                                      };
                                      onSelectItem(inspectItem, piece.slot);
                                    }}
                                    title={`${piece.name} — ${
                                      piece.isEquipped
                                        ? 'Equipped'
                                        : piece.isOwned
                                        ? 'Owned in storage'
                                        : `Not owned (${piece.costLabel})`
                                    }`}
                                    className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer ${
                                      piece.isOwned
                                        ? 'bg-lime-500/20 border-lime-400/50 text-lime-200 hover:bg-lime-500/30'
                                        : 'bg-[#0B101B] border-slate-800 text-slate-500 hover:text-slate-300 hover:border-slate-700'
                                    }`}
                                  >
                                    {piece.shortLabel}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* 2. Eurekan Potions */}
                            <button
                              type="button"
                              onClick={() => {
                                const potionItem: FFXIVItem = baPrepSummary.eurekanPotionSlot?.item || {
                                  id: -1,
                                  name: 'Eurekan Potion',
                                  icon: '',
                                  itemLevel: 1,
                                  rarity: 'common',
                                  category: 'Food & Tincture',
                                  description:
                                    'Restores HP over time inside The Forbidden Land, Eureka. Essential sustain consumable for The Baldesion Arsenal.',
                                  stackSize: 999,
                                  canBeHQ: false,
                                  utility: {
                                    expansion: 'Stormblood',
                                    patchVersion: '4.25',
                                    sourceOrigin: 'Eureka Vendors / Lockboxes / Market Board',
                                    verdict: 'food_buff',
                                    verdictLabel: 'Eureka Sustain',
                                    verdictReason:
                                      'Restores HP over time inside Eureka & The Baldesion Arsenal.',
                                    marketBoard: {
                                      isTradable: true,
                                      marketEstimateGil: 0,
                                      vendorSellPrice: 0,
                                    },
                                  },
                                };
                                onSelectItem(potionItem, baPrepSummary.eurekanPotionSlot);
                              }}
                              className={`rounded-xl border p-3 text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer ${
                                baPrepSummary.potionReady
                                  ? 'bg-lime-950/30 border-lime-500/45 text-lime-100 hover:border-lime-400/70'
                                  : 'bg-[#070A12] border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  {baPrepSummary.potionReady ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white leading-snug">
                                      Eurekan Potions
                                    </div>
                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                      HP regen sustain for BA encounters
                                    </div>
                                  </div>
                                </div>
                                <span
                                  className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                                    baPrepSummary.potionReady ? 'text-lime-300' : 'text-slate-500'
                                  }`}
                                >
                                  {baPrepSummary.eurekanPotionCount.toLocaleString()}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2">
                                <span>
                                  {baPrepSummary.potionReady
                                    ? `${baPrepSummary.eurekanPotionCount.toLocaleString()} in storage`
                                    : 'None in storage'}
                                </span>
                                <span className="text-slate-500">Click to inspect</span>
                              </div>
                            </button>

                            {/* 3. Spirit of the Remembered (Protective Logogram) */}
                            <button
                              type="button"
                              onClick={() => {
                                if (baPrepSummary.spiritAction) {
                                  onInspectAction({
                                    kind: 'logos',
                                    action: baPrepSummary.spiritAction,
                                  });
                                }
                              }}
                              className={`rounded-xl border p-3 text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer ${
                                baPrepSummary.spiritReady
                                  ? 'bg-lime-950/30 border-lime-500/45 text-lime-100 hover:border-lime-400/70'
                                  : 'bg-[#070A12] border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  {baPrepSummary.spiritReady ? (
                                    <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white leading-snug">
                                      Spirit of the Remembered
                                    </div>
                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                      Logos Action · 70% auto-raise on KO
                                    </div>
                                  </div>
                                </div>
                                <span
                                  className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                                    baPrepSummary.spiritReady ? 'text-lime-300' : 'text-slate-500'
                                  }`}
                                >
                                  {baPrepSummary.protectiveLogogramCount.toLocaleString()}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2">
                                <span>
                                  {baPrepSummary.protectiveLogogramCount.toLocaleString()} Protective
                                  {baPrepSummary.fundamentalLogogramCount > 0
                                    ? ` · ${baPrepSummary.fundamentalLogogramCount.toLocaleString()} Fundamental`
                                    : ''}
                                </span>
                                <span className="text-slate-500">Logos #20</span>
                              </div>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Eureka Interactive Zone Maps & Spawn Coordinates */}
                      <FieldOperationMapPanel
                        zoneId="eureka"
                        inventory={inventory}
                        countsByName={countsByName}
                        syncedCurrencies={syncedCurrencies}
                        onSelectItem={onSelectItem}
                        isDarkMode={isDarkMode}
                      />

                      {/* All 56 Logos Actions Codex (Icons + Compact Grid / Detailed Cards + Sort & Filter) */}
                      <div className="space-y-3">
                        <div className="flex flex-col gap-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div>
                              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                <FlaskConical className="w-4 h-4 text-lime-400" />
                                <span>
                                  Logos Actions Codex ({logosReadyCount} / 56 with Logograms in Storage)
                                </span>
                              </h3>
                              <p className="text-xs text-slate-400">
                                All 56 Logos Actions unlock Elemental Armor +2 forging. Hover for full effects or click to view Mneme synthesis recipes &amp; Logograms.
                              </p>
                            </div>

                            {/* Compact Grid / Detailed Cards Toggle */}
                            <div
                              role="group"
                              aria-label="Logos Actions layout mode"
                              className="inline-flex items-center h-9 p-0.5 rounded-xl border text-[11px] font-semibold shrink-0 bg-[#07090E] border-slate-800/90 self-start sm:self-auto"
                            >
                              <button
                                type="button"
                                aria-pressed={actionViewMode === 'compact'}
                                onClick={() => setActionViewMode('compact')}
                                className={`inline-flex items-center gap-1.5 h-full px-2.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                                  actionViewMode === 'compact'
                                    ? 'bg-lime-500/20 text-lime-200 border-lime-400/50 shadow-[0_0_8px_rgba(132,204,22,0.2)]'
                                    : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                                <span>Compact Grid</span>
                              </button>
                              <button
                                type="button"
                                aria-pressed={actionViewMode === 'detailed'}
                                onClick={() => setActionViewMode('detailed')}
                                className={`inline-flex items-center gap-1.5 h-full px-2.5 rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                                  actionViewMode === 'detailed'
                                    ? 'bg-lime-500/20 text-lime-200 border-lime-400/50 shadow-[0_0_8px_rgba(132,204,22,0.2)]'
                                    : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                <Rows3 className="w-3.5 h-3.5 shrink-0" />
                                <span>Detailed Cards</span>
                              </button>
                            </div>
                          </div>

                          {/* Category Pills + Owned Mats Only + Sort Dropdown */}
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {LOGOS_CATEGORY_OPTIONS.map((cat) => (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => setLogosCategoryFilter(cat)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                    logosCategoryFilter === cat
                                      ? 'bg-lime-500/20 border-lime-400/60 text-lime-300'
                                      : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                  }`}
                                >
                                  {cat}
                                </button>
                              ))}

                              <button
                                type="button"
                                aria-pressed={logosOwnedOnly}
                                onClick={() => setLogosOwnedOnly((v) => !v)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                  logosOwnedOnly
                                    ? 'bg-lime-500/20 border-lime-400/60 text-lime-200'
                                    : 'bg-[#0B101B] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                }`}
                              >
                                Owned Mats Only
                              </button>
                            </div>

                            <ThemedSelect
                              ariaLabel="Sort Logos Actions"
                              accentColor="lime"
                              value={logosSortMode}
                              onChange={(val) => setLogosSortMode(val as ActionSortMode)}
                              options={ACTION_SORT_OPTIONS}
                              className="w-full lg:w-72"
                            />
                          </div>
                        </div>

                        {filteredLogosActions.length === 0 ? (
                          <div className="rounded-xl border border-slate-800/90 bg-[#0B101B] p-6 text-center text-xs text-slate-400">
                            No Logos Actions match the active filter.
                          </div>
                        ) : actionViewMode === 'compact' ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
                            {filteredLogosActions.map((act) => {
                              const primaryLogo = act.primaryLogograms[0];
                              const ownedLogoCount = act.primaryLogograms.reduce(
                                (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
                                0
                              );
                              const elRank = getLogosElementalRank(act.primaryLogograms);
                              const target: InspectedFieldActionTarget = { kind: 'logos', action: act };
                              const matLabel =
                                primaryLogo +
                                (act.primaryLogograms.length > 1
                                  ? ` +${act.primaryLogograms.length - 1}`
                                  : '');

                              return (
                                <button
                                  key={act.id}
                                  type="button"
                                  onMouseEnter={(e) => {
                                    setHoveredActionState({
                                      target,
                                      rect: e.currentTarget.getBoundingClientRect(),
                                      ownedMaterialCount: ownedLogoCount,
                                      materialLabel: matLabel,
                                    });
                                  }}
                                  onMouseLeave={() => setHoveredActionState(null)}
                                  onClick={() => {
                                    setHoveredActionState(null);
                                    onInspectAction(target);
                                  }}
                                  className={`group rounded-xl border p-2.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${getFieldOpCardSurfaceClass(
                                    ownedLogoCount > 0,
                                    isDarkMode
                                  )}`}
                                >
                                  <div className="flex items-start gap-2 min-w-0">
                                    <FieldActionIcon
                                      actionId={act.id}
                                      name={act.name}
                                      category={act.category}
                                      cornerMaterialName={primaryLogo}
                                      cornerOwned={ownedLogoCount > 0}
                                      sizeClassName="w-9 h-9"
                                      cornerSizeClassName="w-3.5 h-3.5"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <h4 className="text-xs font-bold text-white group-hover:text-lime-200 line-clamp-2 leading-snug">
                                        {act.name}
                                      </h4>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                                    <span className="px-1.5 py-0.5 rounded bg-[#070A12] border border-slate-800 text-slate-300 font-semibold">
                                      EL {elRank}+
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded border font-bold whitespace-nowrap ${
                                        ownedLogoCount > 0
                                          ? 'bg-lime-500/15 border-lime-500/40 text-lime-300'
                                          : 'bg-[#070A12] border-slate-800/80 text-slate-500'
                                      }`}
                                    >
                                      ×{ownedLogoCount.toLocaleString()} Owned
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                            {filteredLogosActions.map((act) => {
                              const primaryLogo = act.primaryLogograms[0];
                              const ownedLogoCount = act.primaryLogograms.reduce(
                                (sum, name) => sum + getOwnedQuantityByName(countsByName, name),
                                0
                              );
                              const elRank = getLogosElementalRank(act.primaryLogograms);
                              const firstRecipeText = act.recipes[0]?.mnemes.join(' + ') || '';
                              const target: InspectedFieldActionTarget = { kind: 'logos', action: act };
                              const matLabel =
                                primaryLogo +
                                (act.primaryLogograms.length > 1
                                  ? ` +${act.primaryLogograms.length - 1}`
                                  : '');

                              return (
                                <button
                                  key={act.id}
                                  type="button"
                                  onMouseEnter={(e) => {
                                    setHoveredActionState({
                                      target,
                                      rect: e.currentTarget.getBoundingClientRect(),
                                      ownedMaterialCount: ownedLogoCount,
                                      materialLabel: matLabel,
                                    });
                                  }}
                                  onMouseLeave={() => setHoveredActionState(null)}
                                  onClick={() => {
                                    setHoveredActionState(null);
                                    onInspectAction(target);
                                  }}
                                  className={`group rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${getFieldOpCardSurfaceClass(
                                    ownedLogoCount > 0,
                                    isDarkMode
                                  )}`}
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-2.5">
                                      <div className="flex items-start gap-2.5 min-w-0">
                                        <FieldActionIcon
                                          actionId={act.id}
                                          name={act.name}
                                          category={act.category}
                                          cornerMaterialName={primaryLogo}
                                          cornerOwned={ownedLogoCount > 0}
                                          sizeClassName="w-10 h-10"
                                          cornerSizeClassName="w-4 h-4"
                                        />
                                        <div className="min-w-0">
                                          <div className="text-[11px] font-medium text-lime-400 flex items-center gap-1.5">
                                            <span className="font-mono tabular-nums">
                                              #{String(act.number).padStart(2, '0')} · EL {elRank}+
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span>{act.category}</span>
                                          </div>
                                          <h4 className="text-sm font-bold text-white group-hover:text-lime-200 truncate">
                                            {act.name}
                                          </h4>
                                        </div>
                                      </div>
                                      <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-lime-300 shrink-0 mt-0.5" />
                                    </div>

                                    <div className="text-[11.5px] text-slate-300 truncate">
                                      <span className="text-slate-500">Recipe:</span> {firstRecipeText}
                                    </div>
                                  </div>

                                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
                                    <span className="text-slate-400 truncate">
                                      {matLabel}
                                    </span>
                                    <span
                                      className={`font-mono tabular-nums font-bold shrink-0 whitespace-nowrap ${
                                        ownedLogoCount > 0 ? 'text-lime-400' : 'text-slate-500'
                                      }`}
                                    >
                                      ×{ownedLogoCount.toLocaleString()} Owned
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Eureka Field Operation Armor Sets */}
                      {renderArmorSetsSection('eureka')}

                      {/* Eureka Crystals, Lockboxes & Logograms */}
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Gem className="w-4 h-4 text-lime-400" />
                            <span>
                              Eureka Crystals, Lockboxes &amp; Logograms (Live Bags &amp; Retainers)
                            </span>
                          </h3>
                          <ThemedSelect
                            ariaLabel="Filter Eureka Materials"
                            accentColor="lime"
                            value={eurekaMaterialTab}
                            onChange={(val) =>
                              setEurekaMaterialTab(
                                val as 'all' | 'crystal' | 'lockbox' | 'logogram'
                              )
                            }
                            options={[
                              { value: 'all', label: 'All Eureka Items' },
                              { value: 'crystal', label: 'Crystals & Boss Drops' },
                              { value: 'lockbox', label: 'Lockboxes' },
                              { value: 'logogram', label: 'Unidentified Logograms' },
                            ]}
                            className="w-full sm:w-56"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                          {filteredEurekaMaterials.map(renderMaterialCard)}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {hoveredSlotState && (
        <ItemHoverTooltip
          slot={hoveredSlotState.slot}
          anchorRect={hoveredSlotState.rect}
          isDarkMode={isDarkMode}
        />
      )}

      {hoveredActionState && (
        <FieldActionHoverTooltip
          target={hoveredActionState.target}
          anchorRect={hoveredActionState.rect}
          ownedMaterialCount={hoveredActionState.ownedMaterialCount}
          materialLabel={hoveredActionState.materialLabel}
          cacheCount={hoveredActionState.cacheCount}
          holsterCount={hoveredActionState.holsterCount}
          isDiscovered={hoveredActionState.isDiscovered}
          cacheObserved={hoveredActionState.cacheObserved}
        />
      )}
    </div>
  );
};
