import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Gem,
  Map as MapIcon,
  MapPin,
  Skull,
  Swords,
} from 'lucide-react';
import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import {
  FIELD_OPERATION_MAPS,
  FieldMapDef,
  FieldMapPin,
  FieldMapPinType,
  getMapsForZone,
  mapCoordToPercent,
} from '../data/fieldOperationMaps';
import {
  FieldOperationZoneId,
  buildFieldOpInspectableItem,
  buildMaterialLookupByName,
  getBozjanClusterWalletCount,
  getFieldMaterialOwnedCount,
} from '../utils/fieldOperationsData';
import { SyncedCurrencyBalances } from '../utils/currencyTracker';
import { prewarmItemInspector } from '../utils/itemInspectorPrewarm';
import { FFXIVItemIcon } from './FFXIVItemIcon';

interface FieldOperationMapPanelProps {
  zoneId: FieldOperationZoneId;
  inventory: InventorySlot[];
  countsByName: Record<string, number>;
  syncedCurrencies?: SyncedCurrencyBalances | null;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  isDarkMode?: boolean;
}

interface PinLayerMeta {
  type: FieldMapPinType;
  label: string;
  shortLabel: string;
  pinBg: string;
  pinBorder: string;
  pinText: string;
  dirBadge: string;
  badgeText: string;
  toggleActive: string;
}

const AetheryteIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    {/* Scaled faceted Aetheryte crystal diamond (x=6..18, y=2..22) */}
    {/* Upper-left facet */}
    <path d="M12 2L6 12L9.5 12L12 7.8Z" fill="currentColor" fillOpacity="0.96" />
    {/* Upper-right facet */}
    <path d="M12 2L12 7.8L14.5 12L18 12Z" fill="currentColor" fillOpacity="0.68" />
    {/* Lower-left facet */}
    <path d="M6 12L12 22L12 16.2L9.5 12Z" fill="currentColor" fillOpacity="0.78" />
    {/* Lower-right facet */}
    <path d="M18 12L14.5 12L12 16.2L12 22Z" fill="currentColor" fillOpacity="0.48" />
    {/* Crisp outer crystal edge & internal facet ridges */}
    <path
      d="M12 2L18 12L12 22L6 12L12 2ZM12 2V7.8M12 16.2V22M6 12H9.5M14.5 12H18"
      stroke="currentColor"
      strokeOpacity="0.9"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    {/* Subtle center core diamond */}
    <polygon
      points="12,8.6 13.9,12 12,15.4 10.1,12"
      fill="currentColor"
      fillOpacity="0.98"
    />
  </svg>
);

const PIN_LAYER_META: Record<FieldMapPinType, PinLayerMeta> = {
  aetheryte: {
    type: 'aetheryte',
    label: 'Aetherytes',
    shortLabel: 'Aetheryte',
    pinBg: 'bg-sky-500/90',
    pinBorder: 'border-sky-200/80',
    pinText: 'text-white',
    dirBadge: 'bg-sky-950/75 border-sky-400/50 text-sky-400',
    badgeText: 'text-sky-400',
    toggleActive: 'bg-sky-500/15 border-sky-400/60 text-sky-200',
  },
  boss_ce: {
    type: 'boss_ce',
    label: 'NMs / CEs',
    shortLabel: 'NM / CE',
    pinBg: 'bg-rose-500/90',
    pinBorder: 'border-rose-200/80',
    pinText: 'text-white',
    dirBadge: 'bg-rose-500/90 border-rose-200/80 text-white',
    badgeText: 'text-rose-300',
    toggleActive: 'bg-rose-500/15 border-rose-400/60 text-rose-200',
  },
  farm: {
    type: 'farm',
    label: 'Fragment / Crystal Farms',
    shortLabel: 'Farm',
    pinBg: 'bg-lime-400/95',
    pinBorder: 'border-lime-100/90',
    pinText: 'text-slate-950',
    dirBadge: 'bg-lime-400/95 border-lime-100/90 text-slate-950',
    badgeText: 'text-lime-300',
    toggleActive: 'bg-lime-500/15 border-lime-400/60 text-lime-200',
  },
  bracket: {
    type: 'bracket',
    label: 'Level / Rank Brackets',
    shortLabel: 'Bracket',
    pinBg: 'bg-amber-400/95',
    pinBorder: 'border-amber-100/90',
    pinText: 'text-slate-950',
    dirBadge: 'bg-amber-400/95 border-amber-100/90 text-slate-950',
    badgeText: 'text-amber-300',
    toggleActive: 'bg-amber-500/15 border-amber-400/60 text-amber-200',
  },
  skirmish_fate: {
    type: 'skirmish_fate',
    label: 'Skirmishes / Regular FATEs',
    shortLabel: 'Skirmish / FATE',
    pinBg: 'bg-slate-800/85',
    pinBorder: 'border-sky-300/60',
    pinText: 'text-sky-200',
    dirBadge: 'bg-slate-800/85 border-sky-300/60 text-sky-200',
    badgeText: 'text-sky-300',
    toggleActive: 'bg-slate-700/60 border-sky-400/55 text-sky-200',
  },
};

const ALL_LAYER_ORDER: FieldMapPinType[] = [
  'aetheryte',
  'boss_ce',
  'farm',
  'bracket',
  'skirmish_fate',
];

type RomanTier = 'I' | 'II' | 'III' | 'IV';

function getBracketRomanTier(
  pin?: Pick<FieldMapPin, 'name' | 'subLabel' | 'levelOrRank'> | null
): RomanTier {
  if (!pin) return 'I';
  const combined = `${pin.name} ${pin.subLabel}`;
  const explicitMatch = combined.match(/\b(?:Zone|Tier|Bracket)\s+(IV|III|II|I)\b/i);
  if (explicitMatch) {
    return explicitMatch[1].toUpperCase() as RomanTier;
  }
  if (/\b(?:Endgame|Cap|High)\b/i.test(pin.subLabel)) return 'III';
  if (/\bMid\b/i.test(pin.subLabel)) return 'II';
  if (/\b(?:Entry|Starter)\b/i.test(pin.subLabel)) return 'I';
  const levelMatch = pin.levelOrRank.match(/\d+/);
  if (levelMatch) {
    const start = Number(levelMatch[0]);
    if (start <= 10) return 'I';
  }
  return 'I';
}

function renderPinGlyph(
  type: FieldMapPinType,
  className = 'w-3 h-3',
  pin?: Pick<FieldMapPin, 'name' | 'subLabel' | 'levelOrRank'> | null,
  strokeWidth?: number
) {
  switch (type) {
    case 'aetheryte':
      return <AetheryteIcon className={className} />;
    case 'boss_ce':
      return <Skull className={className} strokeWidth={strokeWidth} />;
    case 'farm':
      return <Gem className={className} strokeWidth={strokeWidth} />;
    case 'bracket':
      return (
        <span
          aria-hidden="true"
          className={`font-serif font-black leading-none tracking-[-0.06em] select-none inline-flex items-center justify-center ${className}`}
        >
          {getBracketRomanTier(pin)}
        </span>
      );
    case 'skirmish_fate':
      return <Swords className={className} strokeWidth={strokeWidth} />;
  }
}

export const FieldOperationMapPanel: React.FC<FieldOperationMapPanelProps> = ({
  zoneId,
  inventory,
  countsByName,
  syncedCurrencies,
  onSelectItem,
}) => {
  const maps = useMemo<FieldMapDef[]>(() => getMapsForZone(zoneId), [zoneId]);
  const materialLookup = useMemo(() => buildMaterialLookupByName(), []);

  const [isOpen, setIsOpen] = useState(true);
  const [activeMapId, setActiveMapId] = useState<string>(() => maps[0]?.id || FIELD_OPERATION_MAPS[0].id);
  const [activeLayers, setActiveLayers] = useState<Record<FieldMapPinType, boolean>>({
    aetheryte: true,
    boss_ce: true,
    farm: true,
    bracket: true,
    skirmish_fate: true,
  });
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  const [urlIndex, setUrlIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  const activeMap = useMemo(
    () => maps.find((m) => m.id === activeMapId) || maps[0],
    [maps, activeMapId]
  );

  // Reset image retry state when changing sub-maps
  useEffect(() => {
    setUrlIndex(0);
    setImageFailed(false);
    setHoveredPinId(null);
    if (activeMap) {
      setSelectedPinId(activeMap.pins[0]?.id || null);
    }
  }, [activeMap?.id]);

  const layerCounts = useMemo(() => {
    const counts: Record<FieldMapPinType, number> = {
      aetheryte: 0,
      boss_ce: 0,
      farm: 0,
      bracket: 0,
      skirmish_fate: 0,
    };
    if (!activeMap) return counts;
    for (const pin of activeMap.pins) {
      counts[pin.type] += 1;
    }
    return counts;
  }, [activeMap]);

  const visiblePins = useMemo(() => {
    if (!activeMap) return [];
    return activeMap.pins.filter((p) => activeLayers[p.type]);
  }, [activeMap, activeLayers]);

  const inspectedPin = useMemo<FieldMapPin | null>(() => {
    if (!activeMap) return null;
    if (selectedPinId) {
      const selected = visiblePins.find((p) => p.id === selectedPinId)
        || activeMap.pins.find((p) => p.id === selectedPinId);
      if (selected) return selected;
    }
    return visiblePins[0] || activeMap.pins[0] || null;
  }, [activeMap, selectedPinId, visiblePins]);

  const hoveredPin = useMemo<FieldMapPin | null>(() => {
    if (!activeMap || !hoveredPinId) return null;
    return activeMap.pins.find((p) => p.id === hoveredPinId) || null;
  }, [activeMap, hoveredPinId]);

  if (!activeMap) return null;

  const currentMapUrl = !imageFailed ? activeMap.mapImageUrls[urlIndex] : undefined;

  const handleImageError = () => {
    if (urlIndex + 1 < activeMap.mapImageUrls.length) {
      setUrlIndex((prev) => prev + 1);
    } else {
      setImageFailed(true);
    }
  };

  const toggleLayer = (type: FieldMapPinType) => {
    setActiveLayers((prev) => ({
      ...prev,
      [type]: !prev[type],
    }));
  };

  const resolveDropInspectable = (dropName: string): { item: FFXIVItem; slot: InventorySlot } => {
    const mat = materialLookup.get(dropName.trim().toLowerCase());
    if (mat) {
      const built = buildFieldOpInspectableItem(mat, inventory);
      if (mat.name.trim().toLowerCase() === 'bozjan cluster') {
        const walletQty = getBozjanClusterWalletCount(syncedCurrencies);
        if (walletQty > built.slot.quantity) {
          return {
            item: built.item,
            slot: { ...built.slot, quantity: walletQty },
          };
        }
      }
      return built;
    }
    const lower = dropName.trim().toLowerCase();
    const realSlot = inventory.find((s) => s.item?.name?.trim().toLowerCase() === lower);
    if (realSlot) {
      return { item: realSlot.item, slot: realSlot };
    }
    const zoneExpansion =
      zoneId === 'occult_crescent'
        ? 'Dawntrail'
        : zoneId === 'bozja_zadnor'
        ? 'Shadowbringers'
        : 'Stormblood';
    const fallbackItem: FFXIVItem = {
      id: 0,
      name: dropName,
      icon: '',
      itemLevel: 1,
      rarity: 'rare',
      category: 'Relic Weapon Material',
      description: `${dropName} dropped in ${activeMap.label}.`,
      stackSize: 999,
      canBeHQ: false,
      utility: {
        verdict: 'collectible',
        verdictLabel: `${activeMap.label} Drop`,
        verdictReason: `Field Operation drop obtained inside ${activeMap.label}.`,
        sourceOrigin: activeMap.label,
        expansion: zoneExpansion,
        marketBoard: {
          isTradable: false,
          marketEstimateGil: 0,
          vendorSellPrice: 0,
        },
      },
    };
    const fallbackSlot: InventorySlot = {
      id: `map-drop-${dropName.toLowerCase().replace(/\s+/g, '-')}`,
      itemId: 0,
      item: fallbackItem,
      quantity: 0,
      isHQ: false,
      location: 'inventory_1',
      lastUpdated: new Date().toISOString(),
    };
    return { item: fallbackItem, slot: fallbackSlot };
  };

  const renderMapPopover = (pin: FieldMapPin) => {
    const xPct = mapCoordToPercent(pin.x);
    const yPct = mapCoordToPercent(pin.y);
    const placeLeft = xPct > 55;
    const placeTop = yPct > 58;
    const meta = PIN_LAYER_META[pin.type];

    return (
      <div
        className="absolute z-30 w-64 sm:w-72 rounded-xl border border-lime-500/45 bg-[#070A12]/95 backdrop-blur-md p-3 shadow-2xl shadow-black/80 pointer-events-none"
        style={{
          left: placeLeft ? undefined : `calc(${xPct}% + 14px)`,
          right: placeLeft ? `calc(${100 - xPct}% + 14px)` : undefined,
          top: placeTop ? undefined : `calc(${yPct}% - 10px)`,
          bottom: placeTop ? `calc(${100 - yPct}% - 10px)` : undefined,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className={`text-[10.5px] font-semibold uppercase tracking-wide ${meta.badgeText}`}>
              {meta.shortLabel} · {pin.levelOrRank}
            </div>
            <div className="text-xs font-bold text-white leading-snug mt-0.5">
              {pin.name}
            </div>
          </div>
          <span className="font-mono tabular-nums text-[10.5px] font-bold text-lime-300 bg-lime-950/60 border border-lime-500/40 px-1.5 py-0.5 rounded shrink-0">
            X:{pin.x.toFixed(1)} Y:{pin.y.toFixed(1)}
          </span>
        </div>

        <p className="text-[11px] text-slate-300 leading-relaxed mt-1.5">
          {pin.spawnCondition}
        </p>

        {pin.drops.length > 0 && (
          <div className="mt-2 pt-2 border-t border-slate-800/90 space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Notable Drops &amp; Live Owned
            </div>
            {pin.drops.map((drop) => {
              const owned = getFieldMaterialOwnedCount(
                drop.name,
                countsByName,
                syncedCurrencies
              );
              return (
                <div
                  key={drop.name}
                  className="flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="text-slate-200 truncate">{drop.name}</span>
                  <span
                    className={`font-mono tabular-nums font-bold shrink-0 whitespace-nowrap ${
                      owned > 0 ? 'text-lime-400' : 'text-slate-500'
                    }`}
                  >
                    ×{owned.toLocaleString()} Owned
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const totalZonePinCount = maps.reduce((acc, m) => acc + m.pins.length, 0);

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0B101B] overflow-hidden">
      {/* Collapsible Header Bar */}
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#0E1422] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-lime-500/15 border border-lime-500/40 flex items-center justify-center text-lime-400 shrink-0">
            <MapIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-white">
                Interactive Zone Maps &amp; Spawn Coordinates
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-lime-400">
                {maps.map((m) => m.label).join(' · ')}
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate">
              {totalZonePinCount} mapped Aetherytes, NMs / CEs, Skirmishes / FATEs, Fragment &amp; Logogram farms, and level brackets with live drop counts
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-lime-500/35 bg-lime-950/30 text-lime-300 text-xs font-semibold shrink-0 whitespace-nowrap">
          <span>{isOpen ? 'Hide Maps' : 'Show Maps'}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-slate-800/80 p-4 space-y-3.5 bg-[#080C15]">
          {/* Sub-Zone Map Switcher + Layer Filter Toggles */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
            {maps.length > 1 ? (
              <div
                role="tablist"
                aria-label="Zone Map Selector"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-slate-800 bg-[#070A12] self-start"
              >
                {maps.map((m) => {
                  const selected = m.id === activeMap.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveMapId(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-lime-500/20 border-lime-400/60 text-lime-200'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m.label}
                      <span className="ml-1.5 text-[10.5px] font-mono tabular-nums opacity-75">
                        {m.levelRange}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-slate-300 font-medium">
                {activeMap.subtitle}
              </div>
            )}

            {/* 4 Layer Visibility Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_LAYER_ORDER.map((type) => {
                const meta = PIN_LAYER_META[type];
                const active = activeLayers[type];
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleLayer(type)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? meta.toggleActive
                        : 'bg-[#0B101B] border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {type === 'bracket' ? (
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded-full border flex items-center justify-center font-serif font-black text-[10px] leading-none shrink-0 ${
                          active
                            ? 'bg-amber-400/95 border-amber-100/90 text-slate-950'
                            : 'bg-slate-800/80 border-slate-600 text-slate-400'
                        }`}
                      >
                        I
                      </span>
                    ) : (
                      renderPinGlyph(
                        type,
                        type === 'aetheryte' && active
                          ? 'w-3.5 h-3.5 text-sky-400'
                          : 'w-3.5 h-3.5'
                      )
                    )}
                    <span>{meta.label}</span>
                    <span className="font-mono tabular-nums text-[10.5px] opacity-80">
                      {layerCounts[type]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {maps.length > 1 && (
            <div className="text-xs text-slate-400 flex items-center justify-between gap-2">
              <span>{activeMap.subtitle}</span>
              <span className="font-mono tabular-nums text-slate-500 shrink-0">
                Showing {visiblePins.length} / {activeMap.pins.length} pins
              </span>
            </div>
          )}

          {/* Main 12-Col Map Canvas + Pin Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Interactive Square FFXIV Coordinate Map */}
            <div className="lg:col-span-7">
              <div className="relative w-full aspect-square rounded-xl border border-slate-800 bg-[#05080F] overflow-hidden select-none">
                {/* Official FFXIV Map Texture OR Topographical SVG Grid Fallback */}
                {currentMapUrl ? (
                  <img
                    src={currentMapUrl}
                    alt={`${activeMap.label} official Eorzea field map`}
                    referrerPolicy="no-referrer"
                    onError={handleImageError}
                    className="absolute inset-0 w-full h-full object-cover opacity-90"
                  />
                ) : (
                  <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 w-full h-full"
                    aria-label={`${activeMap.label} topographical fallback grid`}
                  >
                    <defs>
                      <radialGradient id={`bg-${activeMap.id}`} cx="50%" cy="50%" r="70%">
                        <stop offset="0%" stopColor="#132217" stopOpacity="0.6" />
                        <stop offset="65%" stopColor="#091019" stopOpacity="0.95" />
                        <stop offset="100%" stopColor="#05080F" stopOpacity="1" />
                      </radialGradient>
                    </defs>
                    <rect width="100" height="100" fill={`url(#bg-${activeMap.id})`} />
                    {/* Subtle topographical contour ellipses */}
                    <ellipse
                      cx="50"
                      cy="50"
                      rx="42"
                      ry="36"
                      fill="none"
                      stroke="#84cc16"
                      strokeOpacity="0.12"
                      strokeWidth="0.35"
                    />
                    <ellipse
                      cx="48"
                      cy="52"
                      rx="31"
                      ry="25"
                      fill="none"
                      stroke="#84cc16"
                      strokeOpacity="0.16"
                      strokeWidth="0.3"
                      strokeDasharray="1.5 1.2"
                    />
                    <ellipse
                      cx="52"
                      cy="48"
                      rx="18"
                      ry="15"
                      fill="none"
                      stroke="#84cc16"
                      strokeOpacity="0.2"
                      strokeWidth="0.3"
                    />
                    <path
                      d="M 12 72 Q 36 52 50 50 T 88 26"
                      fill="none"
                      stroke="#38bdf8"
                      strokeOpacity="0.14"
                      strokeWidth="0.6"
                    />
                  </svg>
                )}

                {/* Subtle Vignette + Coordinate Grid Lines (X/Y 10, 20, 30, 40) */}
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/30 via-transparent to-black/25">
                  {[10, 20, 30, 40].map((coordTick) => {
                    const pct = mapCoordToPercent(coordTick);
                    return (
                      <React.Fragment key={coordTick}>
                        <div
                          className="absolute top-0 bottom-0 border-l border-white/10"
                          style={{ left: `${pct}%` }}
                        >
                          <span className="absolute top-1 left-1 text-[9px] font-mono tabular-nums text-slate-300/70 bg-black/50 px-1 rounded">
                            X{coordTick}
                          </span>
                        </div>
                        <div
                          className="absolute left-0 right-0 border-t border-white/10"
                          style={{ top: `${pct}%` }}
                        >
                          <span className="absolute left-1 top-0.5 text-[9px] font-mono tabular-nums text-slate-300/70 bg-black/50 px-1 rounded">
                            Y{coordTick}
                          </span>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Coordinate Pins */}
                {visiblePins.map((pin) => {
                  const xPct = mapCoordToPercent(pin.x);
                  const yPct = mapCoordToPercent(pin.y);
                  const meta = PIN_LAYER_META[pin.type];
                  const isSelected = inspectedPin?.id === pin.id;
                  const isHovered = hoveredPin?.id === pin.id;
                  const isSubtleSkirmish = pin.type === 'skirmish_fate';

                  return (
                    <button
                      key={pin.id}
                      type="button"
                      aria-label={`${pin.name} at X ${pin.x.toFixed(1)}, Y ${pin.y.toFixed(1)}`}
                      onMouseEnter={() => setHoveredPinId(pin.id)}
                      onMouseLeave={() =>
                        setHoveredPinId((prev) => (prev === pin.id ? null : prev))
                      }
                      onFocus={() => setHoveredPinId(pin.id)}
                      onBlur={() =>
                        setHoveredPinId((prev) => (prev === pin.id ? null : prev))
                      }
                      onClick={() => setSelectedPinId(pin.id)}
                      style={{
                        left: `${xPct}%`,
                        top: `${yPct}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={`group absolute rounded-full border flex items-center justify-center transition-transform cursor-pointer shadow-lg ${
                        isSubtleSkirmish ? 'w-[22px] h-[22px] z-[8]' : 'w-6 h-6 z-10'
                      } ${meta.pinBg} ${meta.pinBorder} ${meta.pinText} ${
                        isHovered
                          ? 'z-30 scale-125 ring-2 ring-white ring-offset-1 ring-offset-black'
                          : isSelected
                          ? 'z-20 scale-125 ring-2 ring-lime-300 ring-offset-1 ring-offset-black'
                          : 'hover:scale-125'
                      }`}
                    >
                      {renderPinGlyph(
                        pin.type,
                        pin.type === 'aetheryte'
                          ? 'w-5 h-5'
                          : pin.type === 'bracket'
                          ? 'text-[12.5px] pt-[0.5px]'
                          : 'w-[18px] h-[18px]',
                        pin,
                        pin.type === 'boss_ce' ||
                          pin.type === 'farm' ||
                          pin.type === 'skirmish_fate'
                          ? 2.25
                          : undefined
                      )}
                    </button>
                  );
                })}

                {/* Smart Hover Popover directly inside the map */}
                {hoveredPin && renderMapPopover(hoveredPin)}

                {/* Map Footer Legend Badge */}
                <div className="absolute bottom-2 right-2 z-10 px-2 py-1 rounded-md bg-black/75 border border-slate-700/80 text-[10px] font-mono tabular-nums text-slate-300 pointer-events-none">
                  FFXIV Grid (1.0 – 42.0)
                </div>
              </div>
            </div>

            {/* Right: Selected Pin Inspector & Clickable Drop Breakdown + Pin Directory */}
            <div className="lg:col-span-5 space-y-3">
              {inspectedPin ? (
                <div className="h-72 rounded-xl border border-lime-500/35 bg-[#0B101B] p-4 flex flex-col gap-2.5 overflow-hidden">
                  <div className="flex items-start justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <div
                        className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                          PIN_LAYER_META[inspectedPin.type].badgeText
                        }`}
                      >
                        {inspectedPin.type === 'bracket'
                          ? renderPinGlyph(
                              'bracket',
                              'w-4 h-4 rounded-full bg-amber-400/95 border border-amber-100/90 text-slate-950 text-[10px] shrink-0',
                              inspectedPin
                            )
                          : renderPinGlyph(inspectedPin.type, 'w-3.5 h-3.5 shrink-0', inspectedPin)}
                        <span className="truncate">
                          {PIN_LAYER_META[inspectedPin.type].shortLabel} · {inspectedPin.levelOrRank}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-white mt-0.5 truncate">
                        {inspectedPin.name}
                      </h4>
                      <div className="text-[11px] text-slate-400 truncate">
                        {inspectedPin.subLabel}
                      </div>
                    </div>

                    <span className="font-mono tabular-nums text-xs font-bold text-lime-300 bg-lime-950/45 border border-lime-500/40 px-2 py-1 rounded-lg shrink-0">
                      X:{inspectedPin.x.toFixed(1)}, Y:{inspectedPin.y.toFixed(1)}
                    </span>
                  </div>

                  <div className="shrink-0 max-h-14 overflow-y-auto rounded-lg border border-slate-800/90 bg-[#070A12] px-2.5 py-2 text-xs text-slate-300 leading-relaxed">
                    <span className="text-slate-400 font-semibold">Spawn / Notes: </span>
                    {inspectedPin.spawnCondition}
                  </div>

                  {/* Drops with Live ×N Owned & Click-to-Inspect */}
                  <div className="flex-1 min-h-0 flex flex-col gap-1.5">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">
                      Drops &amp; Live Storage Counts
                    </div>
                    {inspectedPin.drops.length === 0 ? (
                      <div className="text-xs text-slate-500 py-1">
                        Attunement / fast-travel node (no direct material drop).
                      </div>
                    ) : (
                      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
                        {inspectedPin.drops.map((drop) => {
                          const owned = getFieldMaterialOwnedCount(
                            drop.name,
                            countsByName,
                            syncedCurrencies
                          );
                          const resolved = resolveDropInspectable(drop.name);
                          return (
                            <button
                              key={drop.name}
                              type="button"
                              onMouseEnter={() =>
                                prewarmItemInspector(resolved.item, resolved.slot)
                              }
                              onClick={() => onSelectItem(resolved.item, resolved.slot)}
                              className={`w-full rounded-lg border p-2 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer group ${
                                owned > 0
                                  ? 'bg-[#08100C] border-lime-500/35 hover:border-lime-400/75 hover:bg-lime-950/25'
                                  : 'bg-[#070A12] border-slate-800/90 hover:border-lime-500/45 hover:bg-[#0B1117]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <FFXIVItemIcon
                                  icon={resolved.item.icon}
                                  name={resolved.item.name}
                                  itemId={resolved.item.id || undefined}
                                  category={resolved.item.category}
                                  sizeClassName="w-7 h-7 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-white group-hover:text-lime-200 truncate">
                                    {drop.name}
                                  </div>
                                  {drop.note && (
                                    <div className="text-[10.5px] text-slate-400 truncate">
                                      {drop.note}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`font-mono tabular-nums text-xs font-bold whitespace-nowrap ${
                                    owned > 0 ? 'text-lime-400' : 'text-slate-500'
                                  }`}
                                >
                                  ×{owned.toLocaleString()} Owned
                                </span>
                                <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-lime-300" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-72 rounded-xl border border-slate-800 bg-[#0B101B] p-4 flex items-center justify-center text-xs text-slate-400">
                  Enable a map layer above to inspect zone pins.
                </div>
              )}

              {/* Scrollable Pin Directory */}
              <div className="rounded-xl border border-slate-800/90 bg-[#0B101B] overflow-hidden">
                <div className="px-3.5 py-2 border-b border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-lime-400" />
                    <span>{activeMap.label} Pin Directory</span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    {visiblePins.length} Visible
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/60">
                  {visiblePins.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      All pin layers are toggled off.
                    </div>
                  ) : (
                    visiblePins.map((pin) => {
                      const active = inspectedPin?.id === pin.id;
                      const meta = PIN_LAYER_META[pin.type];
                      return (
                        <button
                          key={pin.id}
                          type="button"
                          onMouseEnter={() => setHoveredPinId(pin.id)}
                          onMouseLeave={() =>
                            setHoveredPinId((prev) => (prev === pin.id ? null : prev))
                          }
                          onClick={() => setSelectedPinId(pin.id)}
                          className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-lime-950/35 text-white'
                              : 'hover:bg-[#101726] text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${meta.dirBadge}`}
                            >
                              {renderPinGlyph(
                                pin.type,
                                pin.type === 'aetheryte'
                                  ? 'w-3.5 h-3.5'
                                  : pin.type === 'bracket'
                                  ? 'text-[11px] pt-[0.5px]'
                                  : 'w-3 h-3',
                                pin
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">
                                {pin.name}
                              </div>
                              <div className="text-[10.5px] text-slate-400 truncate">
                                {pin.levelOrRank}
                                {pin.drops.length > 0
                                  ? ` · ${pin.drops.map((d) => d.name).join(', ')}`
                                  : ''}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-[10.5px] text-lime-300/90 shrink-0">
                            ({pin.x.toFixed(1)}, {pin.y.toFixed(1)})
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
