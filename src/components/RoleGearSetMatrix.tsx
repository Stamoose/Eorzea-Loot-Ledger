import React, { useMemo } from 'react';
import { Coins, Swords } from 'lucide-react';
import { FFXIVItem, GearItem, InventorySlot } from '../types/ffxiv';
import { ROLE_GEAR_SLOTS, RoleGearTierId } from '../data/completionistMatrixData';
import { scanRoleGearCompletion } from '../utils/completionistProgressManager';

interface RoleGearSetMatrixProps {
  tierId: RoleGearTierId;
  inventory: InventorySlot[];
  equippedItems?: (GearItem | null | undefined)[];
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onHoverSlot?: (slot: InventorySlot, rect: DOMRect) => void;
  onLeaveSlot?: (slotId: string) => void;
  isDarkMode?: boolean;
  accent?: 'cyan' | 'indigo';
}

export const RoleGearSetMatrix: React.FC<RoleGearSetMatrixProps> = ({
  tierId,
  inventory,
  equippedItems = [],
  onSelectItem,
  onHoverSlot,
  onLeaveSlot,
  isDarkMode = true,
  accent = 'cyan',
}) => {
  const matrix = useMemo(
    () => scanRoleGearCompletion(inventory, tierId, equippedItems),
    [inventory, tierId, equippedItems]
  );

  const accentBorder =
    accent === 'cyan'
      ? 'border-cyan-950/70'
      : isDarkMode
      ? 'border-indigo-900/50'
      : 'border-indigo-200';

  const accentText =
    accent === 'cyan'
      ? 'text-cyan-300'
      : isDarkMode
      ? 'text-indigo-300'
      : 'text-indigo-700';

  const partialBorder =
    accent === 'cyan'
      ? 'border-cyan-500/40'
      : isDarkMode
      ? 'border-indigo-500/40'
      : 'border-indigo-300';

  const partialFill =
    accent === 'cyan'
      ? 'bg-cyan-400'
      : 'bg-indigo-500';

  return (
    <div
      className={`border-b ${accentBorder} ${
        isDarkMode ? 'bg-[#070A12]/80' : 'bg-slate-50/70'
      }`}
    >
      {/* Matrix Header Strip */}
      <div className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-left">
        <div className="flex items-center gap-2.5 min-w-[200px] flex-1">
          <div
            className={`p-1.5 rounded-lg border shrink-0 ${
              accent === 'cyan'
                ? 'bg-cyan-950/70 border-cyan-500/35 text-cyan-300'
                : isDarkMode
                ? 'bg-indigo-950/70 border-indigo-500/35 text-indigo-300'
                : 'bg-indigo-50 border-indigo-200 text-indigo-700'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                7-Role Gear Set Completion
              </span>
              <span className={`font-mono text-[11px] font-semibold ${accentText}`}>
                {matrix.tier.name} · {matrix.tier.ilvlLabel}
              </span>
            </div>
            <div className={`text-[11px] break-words ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              {matrix.tier.vendorNote} · Shared Slaying &amp; Aiming accessories deduplicated in total
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 min-w-0 max-w-full font-mono tabular-nums text-xs">
          <span
            className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
              matrix.totalUniquePiecesOwned >= matrix.totalUniquePiecesMax
                ? isDarkMode
                  ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                  : 'bg-emerald-100 border-emerald-300 text-emerald-800'
                : isDarkMode
                ? 'bg-[#0B101B] border-slate-800 text-slate-200'
                : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            {matrix.totalUniquePiecesOwned} / {matrix.totalUniquePiecesMax} Unique Pieces
          </span>

          {matrix.tier.currencyType === 'tomestone' ? (
            <span className="inline-flex items-center gap-1.5 text-[11px]">
              <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <strong className={isDarkMode ? 'text-amber-300' : 'text-amber-700'}>
                {matrix.totalRemainingTomestones.toLocaleString()}
              </strong>
              <span className={isDarkMode ? 'text-slate-400 font-sans' : 'text-slate-600 font-sans'}>
                {matrix.tier.currencyName.replace(/^Tomestones of /i, '')} left
              </span>
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {([1, 2, 3, 4] as const).map((ed) => {
                const need = matrix.totalRemainingBooks[ed];
                const have = matrix.ownedBooksInBag[ed];
                const net = Math.max(0, need - have);
                return (
                  <span
                    key={ed}
                    title={`Edition ${ed}: ${have} in storage / ${need} needed (${net} net)`}
                    className={`px-1.5 py-0.5 rounded border text-[10.5px] ${
                      net === 0
                        ? isDarkMode
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : isDarkMode
                        ? 'bg-[#0B101B] border-slate-800 text-slate-300'
                        : 'bg-white border-slate-300 text-slate-800'
                    }`}
                  >
                    Ed.{ed === 1 ? 'I' : ed === 2 ? 'II' : ed === 3 ? 'III' : 'IV'}:{' '}
                    <strong>{net}</strong> net ({have}/{need})
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 7-Role Slot Grid */}
      <div className="px-4 pb-4 pt-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {matrix.roles.map((roleProg) => {
            const isRoleComplete = roleProg.ownedCount >= roleProg.totalSlots;
            const pct =
              roleProg.totalSlots > 0
                ? Math.round((roleProg.ownedCount / roleProg.totalSlots) * 100)
                : 100;

            return (
              <div
                key={roleProg.role.id}
                className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 min-w-0 transition-colors ${
                  isRoleComplete
                    ? isDarkMode
                      ? 'bg-emerald-950/20 border-emerald-500/45'
                      : 'bg-emerald-50/70 border-emerald-300'
                    : roleProg.ownedCount > 0
                    ? isDarkMode
                      ? `bg-[#0B101E] ${partialBorder}`
                      : `bg-white ${partialBorder}`
                    : isDarkMode
                    ? 'bg-[#090D16] border-slate-800/90'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs font-bold break-words ${
                          isRoleComplete ? 'text-emerald-400' : roleProg.role.accentClass
                        }`}
                      >
                        {roleProg.role.name}
                      </div>
                      <div className={`text-[10px] break-words ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        {roleProg.role.jobs}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div
                        className={`text-xs font-bold ${
                          isRoleComplete
                            ? 'text-emerald-400'
                            : isDarkMode
                            ? 'text-slate-100'
                            : 'text-slate-900'
                        }`}
                      >
                        {roleProg.ownedCount} / {roleProg.totalSlots}
                      </div>
                      <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        {matrix.tier.currencyType === 'tomestone'
                          ? roleProg.remainingTomestones === 0
                            ? 'Set Complete'
                            : `${roleProg.remainingTomestones.toLocaleString()} left`
                          : `I:${roleProg.remainingBooks[1]} II:${roleProg.remainingBooks[2]} III:${roleProg.remainingBooks[3]} IV:${roleProg.remainingBooks[4]}`}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`w-full h-1.5 rounded-full overflow-hidden ${
                      isDarkMode ? 'bg-slate-900' : 'bg-slate-200'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        isRoleComplete ? 'bg-emerald-500' : partialFill
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* 9-Slot Live Synced Checklist (5 Armor + 4 Accessories) */}
                <div className="grid grid-cols-3 gap-1">
                  {ROLE_GEAR_SLOTS.map((slotSpec) => {
                    const detected = roleProg.ownedBySlot[slotSpec.slotKey];
                    const isOwned = !!detected;

                    return isOwned && detected ? (
                      <button
                        type="button"
                        key={slotSpec.slotKey}
                        onClick={() => {
                          onLeaveSlot?.(detected.inventorySlot.id);
                          onSelectItem(detected.inventorySlot.item, detected.inventorySlot);
                        }}
                        onMouseEnter={(e) => {
                          onHoverSlot?.(
                            detected.inventorySlot,
                            e.currentTarget.getBoundingClientRect()
                          );
                        }}
                        onMouseLeave={() => {
                          onLeaveSlot?.(detected.inventorySlot.id);
                        }}
                        aria-label={`${detected.itemName} (${detected.locationLabel})`}
                        className={`px-1.5 py-1 rounded text-[10px] font-mono border text-center transition-colors truncate cursor-pointer ${
                          isDarkMode
                            ? 'bg-emerald-600/30 border-emerald-500/60 text-emerald-200 font-bold hover:border-emerald-400'
                            : 'bg-emerald-600 border-emerald-600 text-white font-bold hover:bg-emerald-700'
                        }`}
                      >
                        {slotSpec.shortLabel}
                      </button>
                    ) : (
                      <span
                        key={slotSpec.slotKey}
                        title={`Missing: ${roleProg.role.name} ${slotSpec.label} (${
                          matrix.tier.currencyType === 'tomestone'
                            ? `${slotSpec.tomeCost} ${matrix.tier.currencyName}`
                            : `${slotSpec.savageBookCost}x Ed.${slotSpec.savageBookEdition}`
                        })`}
                        className={`px-1.5 py-1 rounded text-[10px] font-mono border text-center truncate ${
                          isDarkMode
                            ? 'bg-slate-900/90 border-slate-800 text-slate-400'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        {slotSpec.shortLabel}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};
