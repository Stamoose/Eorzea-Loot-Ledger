import React, { useState, useMemo, useEffect, useRef, useCallback, useId } from 'react';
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
  ArrowUp,
} from 'lucide-react';
import { LodestoneCharacter, GearItem, GearSlotKey, GearUpgradeOption, CharacterGearSet, InventorySlot, FFXIVItem, StorageLocation } from '../types/ffxiv';
import { buildDynamicGearSetFromLodestone, getSlotMaxBiSItemLevel, inferGearItemLevel } from '../data/gearDatabase';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import { formatJobName, resolveJobProfile } from '../utils/jobHelper';
import { resolveMateriaInfo } from '../utils/materiaHelper';
import { cleanRetainerDisplayName, formatSlotLocationLabel, LocationQuantity } from '../utils/locationHelper';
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
      className="absolute inset-0 pointer-events-none z-0 overflow-clip bg-[#0c1118]"
    >
      <div className="sticky top-13 sm:top-14 h-[calc(100vh-3.25rem)] sm:h-[calc(100vh-3.5rem)] w-full overflow-hidden">
        {/* Ambient CSS Radial Nebula Gradients behind the central astrolabe ring */}
        <div className="absolute left-1/2 top-[44%] -translate-x-[58%] -translate-y-1/2 w-[560px] h-[560px] sm:w-[740px] sm:h-[740px] rounded-full blur-3xl opacity-75 bg-[radial-gradient(circle,rgba(6,182,212,0.16)_0%,rgba(6,182,212,0.05)_45%,transparent_72%)]" />
        <div className="absolute left-1/2 top-[46%] -translate-x-[42%] -translate-y-1/2 w-[540px] h-[540px] sm:w-[720px] sm:h-[720px] rounded-full blur-3xl opacity-75 bg-[radial-gradient(circle,rgba(168,85,247,0.15)_0%,rgba(236,72,153,0.09)_42%,transparent_72%)]" />
        <div className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[480px] h-[300px] rounded-full blur-3xl opacity-60 bg-[radial-gradient(ellipse_at_center,rgba(245,158,11,0.07)_0%,rgba(6,182,212,0.04)_50%,transparent_75%)]" />

        {/* Pure Vector Astrolabe, Celestial Grid & Starfield */}
        <svg
          viewBox="0 0 1600 1000"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full pointer-events-none"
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
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_38%,rgba(6,8,13,0.76)_100%)]" />
      </div>
    </div>
  );
});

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
  const stageRef = useRef<HTMLDivElement>(null);
  const portraitFrameRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const slotCardRefs = useRef<Partial<Record<GearSlotKey, HTMLDivElement | null>>>({});
  const connectorFilterId = useId().replace(/:/g, '');
  const [connectorOverlay, setConnectorOverlay] = useState<GearConnectorOverlayState | null>(null);
  const [hoveredTooltip, setHoveredTooltip] = useState<{ slot: InventorySlot; rect: DOMRect } | null>(null);

  const activeGearSet: CharacterGearSet = useMemo(() => {
    return buildDynamicGearSetFromLodestone(character);
  }, [character]);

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

  const isSlotUpgradeOwnedInStorage = useCallback(
    (slotItem?: GearItem | null): boolean => {
      if (!slotItem || !slotItem.upgrades || slotItem.upgrades.length === 0) return false;
      const slotNormName = normalizeLookupItemName(slotItem.name).toLowerCase();
      return slotItem.upgrades.some(
        (u) =>
          u.targetItemLevel > (slotItem.itemLevel || 0) &&
          normalizeLookupItemName(u.targetItemName).toLowerCase() !== slotNormName &&
          getUpgradeStorageLocations(u.targetItemName).length > 0
      );
    },
    [getUpgradeStorageLocations]
  );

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

  // Prioritize upgrades physically owned in storage inside the bottom 3 quick inspector cards
  const displayedQuickUpgrades = useMemo(() => {
    if (!currentItem?.upgrades || currentItem.upgrades.length === 0) return [];
    const slotNormName = normalizeLookupItemName(currentItem.name).toLowerCase();
    const owned: GearUpgradeOption[] = [];
    const other: GearUpgradeOption[] = [];
    for (const u of currentItem.upgrades) {
      if (
        u.targetItemLevel > (currentItem.itemLevel || 0) &&
        normalizeLookupItemName(u.targetItemName).toLowerCase() !== slotNormName &&
        getUpgradeStorageLocations(u.targetItemName).length > 0
      ) {
        owned.push(u);
      } else {
        other.push(u);
      }
    }
    return [...owned, ...other];
  }, [currentItem, getUpgradeStorageLocations]);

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
    const activeNames = (currentItem?.upgrades || [])
      .map((u) => u.targetItemName)
      .filter((n): n is string => Boolean(n && n.trim()));

    const allSlotNames: string[] = [];
    for (const slotItem of Object.values(activeGearSet.slots)) {
      for (const u of slotItem?.upgrades || []) {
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
  }, [currentItem?.id, currentItem?.slot, currentItem?.upgrades, activeGearSet.slots]);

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
  const upgradableSlotCount = useMemo(
    () =>
      Object.values(activeGearSet.slots).filter(
        (slotItem) => Boolean(slotItem && slotItem.upgrades && slotItem.upgrades.length > 0)
      ).length,
    [activeGearSet.slots]
  );

  // Measure real bounding boxes and route horizontal-to-central-spine SVG connectors behind portrait center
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
        const leadDist = gap > 20 ? Math.min(34, Math.max(14, gap * 0.55)) : Math.max(10, (cx - x1) * dir * 0.25);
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
  }, [hasSyncedCharacter, hasEquippedSlots, activeGearSet.slots, isActive, pinnedSlotKey, activeSlotKey, imageLoadFailed]);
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
      className="relative min-h-[calc(100vh-3.5rem)] pb-12 w-full overflow-clip flex flex-col justify-between bg-[#0c1118] text-slate-100 select-none font-sans"
    >
      {/* Pure Vector Cosmic Astrolabe, Orbital Grid, Starfield & CSS Nebula Layer (z-0) */}
      <CosmicAstrolabeBackdrop />

      {/* Full-Stage Ambient Ember & Dual-Tone Cyan-to-Amber Perimeter Canvas (z-[5]) */}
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

          {character.title &&
            character.activeTitleId !== 0 &&
            character.title.trim().toLowerCase() !==
              (character.freeCompany || character.companyTag || '').trim().toLowerCase() && (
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
              {hasEquippedSlots && upgradableSlotCount > 0 && (
                <div className="inline-flex flex-wrap items-center justify-center gap-2">
                  <span
                    title="Gear slots with an amber upward-arrow badge have upgrade paths available—click any slot to inspect them"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/50 border border-amber-500/35 text-amber-200 text-[11px] font-medium shadow-[0_0_10px_rgba(251,191,36,0.12)]"
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-[0_0_6px_rgba(251,191,36,0.85)]">
                      <ArrowUp className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span>Upgrade path available</span>
                  </span>
                  <span
                    title="Gear slots with a glowing green upward-arrow badge have a higher-ilvl upgrade already sitting in your Bags, Armoury Chest, Chocobo Saddlebag, or Retainers"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-[11px] font-medium shadow-[0_0_10px_rgba(52,211,153,0.18)]"
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.95)]">
                      <ArrowUp className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span>Upgrade owned in storage</span>
                  </span>
                </div>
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
        <div
          ref={stageRef}
          className="relative w-full max-w-6xl flex-1 md:min-h-[450px] flex flex-col md:flex-row items-center justify-center gap-4 md:gap-0 my-2"
        >
          {/* SVG Leading Connector Lines (z-10) behind portrait (z-20) and gear columns (z-20), hidden on mobile */}
          {connectorOverlay && connectorOverlay.lines.length > 0 && (
            <svg
              aria-hidden="true"
              className="hidden md:block absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
            >
              <defs>
                <filter id={`${connectorFilterId}-subtle`} x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#f59e0b" floodOpacity="0.45" />
                </filter>
                <filter id={`${connectorFilterId}-active`} x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#f59e0b" floodOpacity="0.95" />
                </filter>
              </defs>
              {[...connectorOverlay.lines]
                .sort((a, b) => {
                  const selected = pinnedSlotKey ?? activeSlotKey;
                  return (a.slotKey === selected ? 1 : 0) - (b.slotKey === selected ? 1 : 0);
                })
                .map((line) => {
                  const isSelected = (pinnedSlotKey ?? activeSlotKey) === line.slotKey;
                  return (
                    <g
                      key={line.slotKey}
                      style={{
                        opacity: isSelected ? 0.85 : 0.25,
                        transition: 'opacity 180ms ease',
                      }}
                      filter={`url(#${connectorFilterId}-${isSelected ? 'active' : 'subtle'})`}
                    >
                      <path
                        d={line.path}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth={isSelected ? 1.5 : 1.1}
                        strokeDasharray={isSelected ? undefined : '4 3'}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Card-side terminal node */}
                      <circle
                        cx={line.x1}
                        cy={line.y1}
                        r={isSelected ? 2.8 : 2.1}
                        fill="#f59e0b"
                      />
                    </g>
                  );
                })}
              {/* Shared central convergence node behind character portrait */}
              <g filter={`url(#${connectorFilterId}-active)`}>
                <circle
                  cx={connectorOverlay.cx}
                  cy={connectorOverlay.cy}
                  r={6}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth={1}
                  strokeOpacity={0.5}
                />
                <circle
                  cx={connectorOverlay.cx}
                  cy={connectorOverlay.cy}
                  r={3.5}
                  fill="#f59e0b"
                />
              </g>
            </svg>
          )}

          {/* Portrait + Pedestal Wrapper */}
          <div className="relative flex items-center justify-center shrink-0">
            {/* Ambient Glowing Pedestal & Atmospheric Floor Platform Aura */}
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[300px] sm:w-[460px] h-32 sm:h-44 pointer-events-none flex items-center justify-center z-0">
              <div className="absolute inset-0 rounded-[100%] bg-gradient-to-t from-cyan-500/40 via-fuchsia-600/30 to-transparent blur-3xl animate-pulse-glow" />
              <div className="w-60 sm:w-[360px] h-20 sm:h-28 rounded-[100%] bg-gradient-to-r from-cyan-400/50 via-purple-400/45 to-pink-500/45 blur-2xl animate-pulse shadow-[0_0_50px_rgba(236,72,153,0.4)]" />
              <div className="w-40 sm:w-60 h-8 sm:h-12 rounded-[100%] bg-cyan-300/30 blur-lg" />
            </div>

            {/* Hero Character Visual / Authentic Lodestone Portrait with Rounded Glass Mask & Front Border */}
            <div className="relative z-20 h-[310px] sm:h-[380px] md:h-[410px] aspect-[640/873] flex items-center justify-center group">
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
          <div
            ref={leftColRef}
            className="flex flex-col gap-2 sm:gap-2.5 z-20 w-full md:w-[31%] lg:w-[33%] xl:max-w-[360px] items-stretch md:items-start md:absolute md:left-2 md:top-1/2 md:-translate-y-1/2"
          >
            
            {(['main_hand', 'off_hand', 'head', 'body', 'hands', 'legs', 'feet'] as GearSlotKey[]).map((sk) => {
              const slotItem = activeGearSet.slots[sk];
              if (!slotItem) return null;
              return (
                <GearCalloutCard
                  key={sk}
                  cardRef={(el) => {
                    slotCardRefs.current[sk] = el;
                  }}
                  item={slotItem}
                  slotKey={sk}
                  isPinned={pinnedSlotKey === sk}
                  isActive={activeSlotKey === sk}
                  hasOwnedUpgradeInStorage={isSlotUpgradeOwnedInStorage(slotItem)}
                  align="left"
                  onHover={(rect) => handleSlotHover(sk, slotItem, rect)}
                  onLeave={() => setHoveredTooltip(null)}
                  onClick={() => handleSlotClick(sk)}
                />
              );
            })}
          </div>

          {/* RIGHT COLUMN: Soul Crystal & Accessories (Soul Crystal, Ears, Neck, Wrists, Right Ring, Left Ring) */}
          <div
            ref={rightColRef}
            className="flex flex-col gap-2 sm:gap-2.5 z-20 w-full md:w-[31%] lg:w-[33%] xl:max-w-[360px] items-stretch md:items-end md:absolute md:right-2 md:top-1/2 md:-translate-y-1/2"
          >
            
            {activeGearSet.slots.soul_crystal ? (
              <GearCalloutCard
                cardRef={(el) => {
                  slotCardRefs.current.soul_crystal = el;
                }}
                item={activeGearSet.slots.soul_crystal}
                slotKey="soul_crystal"
                jobLevel={activeJobLevel}
                isPinned={pinnedSlotKey === 'soul_crystal'}
                isActive={activeSlotKey === 'soul_crystal'}
                hasOwnedUpgradeInStorage={false}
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
                  cardRef={(el) => {
                    slotCardRefs.current[sk] = el;
                  }}
                  item={slotItem}
                  slotKey={sk}
                  isPinned={pinnedSlotKey === sk}
                  isActive={activeSlotKey === sk}
                  hasOwnedUpgradeInStorage={isSlotUpgradeOwnedInStorage(slotItem)}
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
                  {(() => {
                    const upgrade = displayedQuickUpgrades[0];
                    const storageLabel = getUpgradeStorageLabel(upgrade.targetItemName);
                    const iconProps = getUpgradeIconProps(upgrade);
                    return (
                      <div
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
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                              ilvl {upgrade.targetItemLevel}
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
                                <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words leading-snug">
                                  {upgrade.targetItemName}
                                </h4>
                                {storageLabel && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.2)]">
                                    <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                    In Storage: {storageLabel}
                                  </span>
                                )}
                              </div>

                              {/* Stat Gains Preview */}
                              <div className="flex flex-wrap gap-1.5 mt-1">
                                {upgrade.statGains.map((sg, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                                  >
                                    +{sg.gain} {sg.statName}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Where to get */}
                        <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                          <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                          <span className="break-words">{upgrade.whereToGet.location}</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Card 2: Upgrade 2 OR Materia Optimization */}
                  {displayedQuickUpgrades[1] ? (
                    (() => {
                      const upgrade = displayedQuickUpgrades[1];
                      const storageLabel = getUpgradeStorageLabel(upgrade.targetItemName);
                      const iconProps = getUpgradeIconProps(upgrade);
                      return (
                        <div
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
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                                ilvl {upgrade.targetItemLevel}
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
                                  <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words leading-snug">
                                    {upgrade.targetItemName}
                                  </h4>
                                  {storageLabel && (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.2)]">
                                      <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                      In Storage: {storageLabel}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap gap-1.5 mt-1">
                                  {upgrade.statGains.map((sg, sIdx) => (
                                    <span
                                      key={sIdx}
                                      className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                                    >
                                      +{sg.gain} {sg.statName}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                            <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                            <span className="break-words">{upgrade.whereToGet.location}</span>
                          </div>
                        </div>
                      );
                    })()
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
                  {displayedQuickUpgrades[2] ? (
                    (() => {
                      const upgrade = displayedQuickUpgrades[2];
                      const storageLabel = getUpgradeStorageLabel(upgrade.targetItemName);
                      const iconProps = getUpgradeIconProps(upgrade);
                      return (
                        <div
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
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300">
                                ilvl {upgrade.targetItemLevel}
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
                                  <h4 className="text-xs font-bold text-white group-hover:text-cyan-200 break-words leading-snug">
                                    {upgrade.targetItemName}
                                  </h4>
                                  {storageLabel && (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.2)]">
                                      <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                                      In Storage: {storageLabel}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap gap-1.5 mt-1">
                                  {upgrade.statGains.map((sg, sIdx) => (
                                    <span
                                      key={sIdx}
                                      className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 font-mono font-semibold"
                                    >
                                      +{sg.gain} {sg.statName}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                            <MapPin className="w-3 h-3 text-cyan-400 flex-shrink-0 mt-0.5" />
                            <span className="break-words">{upgrade.whereToGet.location}</span>
                          </div>
                        </div>
                      );
                    })()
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
                          {displayedQuickUpgrades[0]?.whereToGet.method || 'Allagan Tomestone / Raid'}
                        </h4>
                        <div className="flex flex-wrap gap-1.5 my-1">
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950/60 border border-amber-500/30 text-amber-300 font-mono font-semibold">
                            Tokens & Tomestones
                          </span>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-start gap-1 min-w-0">
                        <Compass className="w-3 h-3 text-amber-400 flex-shrink-0 mt-0.5" />
                        <span className="break-words">{displayedQuickUpgrades[0]?.whereToGet.location || 'Solution Nine (X:8.7, Y:13.4)'}</span>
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
                (currentItem.upgrades || []).map((upgrade, index) => {
                  const storageLabel = getUpgradeStorageLabel(upgrade.targetItemName, true);
                  const iconProps = getUpgradeIconProps(upgrade);
                  return (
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
                  );
                })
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
  cardRef?: (el: HTMLDivElement | null) => void;
  item: GearItem;
  slotKey: GearSlotKey;
  jobLevel?: number;
  isPinned: boolean;
  isActive: boolean;
  hasOwnedUpgradeInStorage?: boolean;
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
  isPinned,
  isActive,
  hasOwnedUpgradeInStorage = false,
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
      ref={cardRef}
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
          {/* Two-state upgrade badge: glowing green if owned in storage, amber if path available */}
          {hasOwnedUpgradeInStorage ? (
            <span
              title="Upgrade owned in storage! (click slot to view location)"
              aria-label="Upgrade owned in storage! (click slot to view location)"
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-400 text-slate-950 ring-2 ring-[#07090E] shadow-[0_0_12px_rgba(52,211,153,0.95)] flex items-center justify-center z-10"
            >
              <span className="absolute inset-0 rounded-full bg-emerald-400/50 animate-ping pointer-events-none" />
              <ArrowUp className="relative w-2.5 h-2.5 stroke-[3]" />
            </span>
          ) : item.upgrades && item.upgrades.length > 0 ? (
            <span
              title="Upgrade paths available (click slot to view)"
              aria-label="Upgrade paths available (click slot to view)"
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 ring-2 ring-[#07090E] shadow-[0_0_8px_rgba(251,191,36,0.85)] flex items-center justify-center z-10"
            >
              <ArrowUp className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          ) : null}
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
