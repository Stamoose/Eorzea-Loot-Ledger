import React, { useMemo } from 'react';
import { ChevronDown, ChevronRight, Shield } from 'lucide-react';
import { InventorySlot } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { deriveAuthenticRarity } from './ItemHoverTooltip';
import { classifyFFXIVItem } from '../utils/itemClassificationHelper';
import { resolveRetainerJobProfile } from '../utils/jobHelper';

interface RetainerEquippedPaperdollProps {
  equippedSlots: InventorySlot[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  isDarkMode: boolean;
  highlightedSlotId?: string | null;
  onHoverShow: (slot: InventorySlot, rect: DOMRect) => void;
  onHoverHide: (slotId: string) => void;
  onInspectSlot: (slot: InventorySlot) => void;
}

interface PaperdollSlotDef {
  key: string;
  label: string;
  slotIndex: number;
  aliases: string[];
}

const LEFT_COLUMN_SLOTS: PaperdollSlotDef[] = [
  { key: 'main_hand', label: 'Main Hand', slotIndex: 0, aliases: ['main hand', 'mainhand', 'weapon'] },
  { key: 'off_hand', label: 'Off Hand', slotIndex: 1, aliases: ['off-hand', 'off hand', 'offhand', 'shield'] },
  { key: 'head', label: 'Head', slotIndex: 2, aliases: ['head', 'helm', 'hat'] },
  { key: 'body', label: 'Body', slotIndex: 3, aliases: ['body', 'chest', 'armor'] },
  { key: 'hands', label: 'Hands', slotIndex: 4, aliases: ['hands', 'hand', 'gloves'] },
  { key: 'legs', label: 'Legs', slotIndex: 6, aliases: ['legs', 'leg', 'trousers'] },
  { key: 'feet', label: 'Feet', slotIndex: 7, aliases: ['feet', 'foot', 'boots'] },
];

const RIGHT_COLUMN_SLOTS: PaperdollSlotDef[] = [
  { key: 'ears', label: 'Ears', slotIndex: 8, aliases: ['ears', 'ear', 'earring', 'earrings'] },
  { key: 'neck', label: 'Neck', slotIndex: 9, aliases: ['neck', 'necklace'] },
  { key: 'wrists', label: 'Wrists', slotIndex: 10, aliases: ['wrists', 'wrist', 'bracelet', 'bracelets'] },
  { key: 'right_ring', label: 'Right Ring', slotIndex: 11, aliases: ['right ring'] },
  { key: 'left_ring', label: 'Left Ring', slotIndex: 12, aliases: ['left ring'] },
  { key: 'soul_crystal', label: 'Soul Crystal', slotIndex: 13, aliases: ['soul crystal', 'soul', 'job stone'] },
];

const ALL_PAPERDOLL_SLOTS = [...LEFT_COLUMN_SLOTS, ...RIGHT_COLUMN_SLOTS];

export const RetainerEquippedPaperdoll: React.FC<RetainerEquippedPaperdollProps> = ({
  equippedSlots,
  isExpanded,
  onToggleExpand,
  isDarkMode,
  highlightedSlotId,
  onHoverShow,
  onHoverHide,
  onInspectSlot,
}) => {
  const { slotByKey, jobProfile, avgIlvl, hqCount, uniqueCount } = useMemo(() => {
    const map = new Map<string, InventorySlot>();
    const assignedIds = new Set<string>();

    // Pass 1: exact slotIndex match (matches InventoryType.RetainerEquippedItems 0..13)
    for (const def of ALL_PAPERDOLL_SLOTS) {
      const exact = equippedSlots.find(
        (s) => !assignedIds.has(s.id) && typeof s.slotIndex === 'number' && s.slotIndex === def.slotIndex
      );
      if (exact) {
        map.set(def.key, exact);
        assignedIds.add(exact.id);
      }
    }

    // Pass 2: armorySlot text fallback for manually imported snapshots without slotIndex
    for (const def of ALL_PAPERDOLL_SLOTS) {
      if (map.has(def.key)) continue;
      const byLabel = equippedSlots.find((s) => {
        if (assignedIds.has(s.id)) return false;
        const armory = (s.armorySlot || '').trim().toLowerCase();
        if (!armory) return false;
        return def.aliases.some((alias) => armory === alias || armory.includes(alias));
      });
      if (byLabel) {
        map.set(def.key, byLabel);
        assignedIds.add(byLabel.id);
      }
    }

    // Pass 3: generic "Ring" fallback -> Right Ring then Left Ring
    const remainingRings = equippedSlots.filter(
      (s) => !assignedIds.has(s.id) && (s.armorySlot || '').toLowerCase().includes('ring')
    );
    for (const ringSlot of remainingRings) {
      if (!map.has('right_ring')) {
        map.set('right_ring', ringSlot);
        assignedIds.add(ringSlot.id);
      } else if (!map.has('left_ring')) {
        map.set('left_ring', ringSlot);
        assignedIds.add(ringSlot.id);
      }
    }

    const mainHand = map.get('main_hand');
    const soulCrystal = map.get('soul_crystal');
    const syncedRetainerJob = equippedSlots.find((s) => s.retainerJob && s.retainerJob.trim())?.retainerJob || mainHand?.retainerJob;
    const resolvedJob =
      syncedRetainerJob || soulCrystal || mainHand
        ? resolveRetainerJobProfile({
            jobName: syncedRetainerJob,
            soulCrystalName: soulCrystal?.item.name,
            mainHandName: mainHand?.item.name,
            mainHandUiCategory: mainHand?.item.uiCategory,
            mainHandClassJobCategory: mainHand?.item.classJobCategory,
          })
        : null;

    const ilvlValues = equippedSlots
      .filter((s) => {
        const isSoul = (s.item.name || '').toLowerCase().includes('soul of the') || s.slotIndex === 13;
        return !isSoul && (s.item.itemLevel || 0) > 0;
      })
      .map((s) => s.item.itemLevel || 0);

    const computedAvgIlvl =
      ilvlValues.length > 0
        ? Math.round(ilvlValues.reduce((sum, val) => sum + val, 0) / ilvlValues.length)
        : 0;

    let hq = 0;
    let unique = 0;
    equippedSlots.forEach((s) => {
      if (s.isHQ) hq += 1;
      if (s.item.utility?.isUnique) unique += 1;
    });

    return {
      slotByKey: map,
      jobProfile: resolvedJob,
      avgIlvl: computedAvgIlvl,
      hqCount: hq,
      uniqueCount: unique,
    };
  }, [equippedSlots]);

  const renderSlotTile = (def: PaperdollSlotDef) => {
    const slot = slotByKey.get(def.key);

    if (!slot) {
      return (
        <div
          key={def.key}
          className={`h-10 px-2.5 rounded-lg border border-dashed flex items-center justify-between gap-2 select-none ${
            isDarkMode
              ? 'bg-[#070A12]/60 border-slate-800/80 text-slate-500'
              : 'bg-slate-50/70 border-slate-300/80 text-slate-400'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-7 h-7 rounded-md border border-dashed flex items-center justify-center shrink-0 text-[9px] font-bold ${
                isDarkMode
                  ? 'border-slate-800 bg-slate-900/50 text-slate-600'
                  : 'border-slate-300 bg-white/60 text-slate-400'
              }`}
            >
              —
            </div>
            <span className="text-[11px] font-medium truncate">{def.label}</span>
          </div>
          <span className="text-[10px] font-mono opacity-75 shrink-0">Empty</span>
        </div>
      );
    }

    const classification = classifyFFXIVItem(
      slot.item.name,
      slot.item.uiCategory || slot.item.category || 'Gear & Glamour',
      slot.item.itemLevel,
      slot.item.equipLevel,
      slot.item.utility?.marketBoard?.isTradable,
      slot.isHQ,
      isDarkMode,
      slot.item.utility?.patchVersion,
      slot.item.description
    );
    const rarityInfo = deriveAuthenticRarity(slot, classification, isDarkMode);
    const isSoulCrystal =
      def.key === 'soul_crystal' || (slot.item.name || '').toLowerCase().includes('soul of the');
    const showIlvl = !isSoulCrystal && (slot.item.itemLevel || 0) > 0;
    const isHighlighted = highlightedSlotId === slot.id;

    return (
      <button
        key={def.key}
        type="button"
        data-slot-id={slot.id}
        title={slot.item.name}
        onMouseEnter={(e) => onHoverShow(slot, e.currentTarget.getBoundingClientRect())}
        onMouseLeave={() => onHoverHide(slot.id)}
        onFocus={(e) => onHoverShow(slot, e.currentTarget.getBoundingClientRect())}
        onBlur={() => onHoverHide(slot.id)}
        onClick={() => onInspectSlot(slot)}
        className={`group w-full h-10 px-2 rounded-lg border flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
          isHighlighted
            ? isDarkMode
              ? 'bg-cyan-950/60 border-cyan-400 ring-1 ring-cyan-400/60'
              : 'bg-sky-50 border-sky-400 ring-1 ring-sky-400/60'
            : isDarkMode
            ? 'bg-[#090F1D]/90 border-violet-900/50 hover:border-violet-400/60 hover:bg-[#10182C]'
            : 'bg-white border-slate-200 hover:border-violet-400 hover:bg-violet-50/40'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <FFXIVItemIcon
            icon={slot.item.icon}
            name={slot.item.name}
            itemId={slot.itemId || slot.item.id}
            category={classification.authenticCategory}
            isHQ={slot.isHQ}
            sizeClassName="w-7 h-7 shrink-0"
          />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-center gap-1 min-w-0">
              <span className={`text-xs font-semibold truncate ${rarityInfo.titleTintClass}`}>
                {slot.item.name}
              </span>
              {slot.isHQ && (
                <span className="px-1 py-0 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                  HQ
                </span>
              )}
            </div>
            <div
              className={`text-[10px] truncate ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {def.label}
            </div>
          </div>
        </div>

        {showIlvl && (
          <span
            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 tabular-nums ${
              isDarkMode
                ? 'bg-indigo-950/75 text-indigo-300 border-indigo-500/40'
                : 'bg-indigo-50 text-indigo-800 border-indigo-200'
            }`}
          >
            ilvl {slot.item.itemLevel}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="mb-2">
      {/* Collapsible Equipped Gear Header Bar */}
      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={isExpanded}
        className={`w-full px-3 py-2 border flex flex-wrap items-center justify-between gap-2 text-xs font-semibold transition-colors cursor-pointer ${
          isExpanded ? 'rounded-t-xl' : 'rounded-xl'
        } ${
          isDarkMode
            ? 'bg-violet-950/35 hover:bg-violet-950/50 border-violet-500/35 text-violet-100'
            : 'bg-violet-50 hover:bg-violet-100/80 border-violet-200 text-violet-900'
        }`}
      >
        <div className="flex items-center gap-2">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-violet-400 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-violet-400 shrink-0" />
          )}
          <Shield className="w-3.5 h-3.5 text-violet-400 shrink-0" />
          <span>Equipped Gear</span>
          <span
            className={`font-mono text-[11px] px-1.5 py-0.5 rounded border tabular-nums ${
              isDarkMode
                ? 'bg-violet-950/80 border-violet-500/40 text-violet-200'
                : 'bg-white border-violet-200 text-violet-800'
            }`}
          >
            {equippedSlots.length} / 14 slots
          </span>
        </div>

        <div className="flex items-center flex-wrap gap-1.5">
          {jobProfile ? (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${
                isDarkMode
                  ? 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
            >
              <span className="font-mono font-bold">{jobProfile.abbr}</span>
              <span className="opacity-85">· {jobProfile.name}</span>
            </span>
          ) : equippedSlots.length > 0 ? (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-medium ${
                isDarkMode
                  ? 'bg-slate-900/75 border-slate-700/70 text-slate-300'
                  : 'bg-white border-slate-300 text-slate-600'
              }`}
            >
              Class/Job Unassigned
            </span>
          ) : null}
          {avgIlvl > 0 && (
            <span
              className={`px-2 py-0.5 rounded-md border text-[10.5px] font-mono font-bold tabular-nums ${
                isDarkMode
                  ? 'bg-indigo-950/75 border-indigo-500/45 text-indigo-200'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-800'
              }`}
            >
              Avg ilvl {avgIlvl}
            </span>
          )}
          <span
            className={`hidden sm:inline text-[10px] font-normal ml-1 ${
              isDarkMode ? 'text-violet-300/75' : 'text-violet-700/75'
            }`}
          >
            {isExpanded ? 'Collapse' : 'Expand'}
          </span>
        </div>
      </button>

      {/* Compact 2-Column FFXIV Paperdoll Grid */}
      {isExpanded && (
        <div
          className={`p-2.5 rounded-b-xl border-x border-b ${
            isDarkMode
              ? 'bg-[#070B14]/85 border-violet-500/30'
              : 'bg-slate-50/80 border-violet-200'
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {/* Left Column: Weapons & Armor */}
            <div className="space-y-1">
              {LEFT_COLUMN_SLOTS.map(renderSlotTile)}
            </div>

            {/* Right Column: Accessories, Soul Crystal & Compact Summary */}
            <div className="space-y-1">
              {RIGHT_COLUMN_SLOTS.map(renderSlotTile)}

              {/* Compact 7th Right-Column Summary Tile to keep both columns aligned */}
              <div
                className={`h-10 px-2.5 rounded-lg border flex items-center justify-between gap-2 text-[10.5px] ${
                  isDarkMode
                    ? 'bg-[#0B1120]/80 border-violet-900/40 text-slate-300'
                    : 'bg-white/80 border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 truncate">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-violet-400 shrink-0"
                  >
                    <path
                      d="M12 2L18.5 12L12 22L5.5 12L12 2Z"
                      fill="currentColor"
                      fillOpacity="0.16"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M12 2V22M5.5 12H18.5"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeOpacity="0.45"
                    />
                    <path
                      d="M12 8.25L14.5 12L12 15.75L9.5 12L12 8.25Z"
                      fill="currentColor"
                      fillOpacity="0.45"
                    />
                  </svg>
                  <span className="truncate">
                    Hover slot for utility tags · Click to inspect
                  </span>
                </div>
                <div className="flex items-center gap-1.5 font-mono shrink-0">
                  {hqCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[9.5px] font-bold">
                      {hqCount} HQ
                    </span>
                  )}
                  {uniqueCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9.5px] font-semibold ${
                        isDarkMode
                          ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                          : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}
                    >
                      {uniqueCount} Unique
                    </span>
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
