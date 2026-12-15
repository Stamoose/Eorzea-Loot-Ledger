import React, { useMemo, useState } from 'react';
import { Swords } from 'lucide-react';
import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { ROLE_GEAR_SLOTS } from '../data/completionistMatrixData';
import { RaidTierDefinition } from '../data/raidGearData';
import {
  RaidMatrixSlotEntry,
  RaidOwnershipIndex,
  RaidRoleFilter,
  scanRaidTierRoleMatrix,
} from '../utils/raidProgressManager';

interface RaidTierRoleMatrixProps {
  tier: RaidTierDefinition;
  inventory: InventorySlot[];
  ownershipIndex: RaidOwnershipIndex;
  selectedRole?: RaidRoleFilter;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  onHoverSlot?: (slot: InventorySlot, rect: DOMRect) => void;
  onLeaveSlot?: (slotId: string) => void;
  isDarkMode?: boolean;
}

export const RaidTierRoleMatrix: React.FC<RaidTierRoleMatrixProps> = ({
  tier,
  inventory,
  ownershipIndex,
  selectedRole = 'all',
  onSelectItem,
  onHoverSlot,
  onLeaveSlot,
  isDarkMode = true,
}) => {
  const [matrixMode, setMatrixMode] = useState<'savage' | 'normal'>('normal');

  const matrix = useMemo(
    () => scanRaidTierRoleMatrix(tier, matrixMode, inventory, ownershipIndex),
    [tier, matrixMode, inventory, ownershipIndex]
  );

  const buildInspectableSlot = (
    entry: RaidMatrixSlotEntry
  ): { item: FFXIVItem; slot: InventorySlot } => {
    const { piece, locations, cost, currency } = entry;
    const nameKey = piece.name.trim().toLowerCase();
    const realSlot = inventory.find(
      (s) => s.itemId === piece.id || s.item?.name?.trim().toLowerCase() === nameKey
    );
    const dbItem = FFXIV_DATABASE.find(
      (i) => i.id === piece.id || i.name.trim().toLowerCase() === nameKey
    );

    const inferredEquipLevel =
      tier.expansion === 'Dawntrail'
        ? 100
        : tier.expansion === 'Endwalker'
        ? 90
        : tier.expansion === 'Shadowbringers'
        ? 80
        : tier.expansion === 'Stormblood'
        ? 70
        : tier.expansion === 'Heavensward'
        ? 60
        : 50;

    const baseItem: FFXIVItem = dbItem
      ? {
          ...dbItem,
          icon: piece.icon || dbItem.icon,
          equipLevel: dbItem.equipLevel || inferredEquipLevel,
        }
      : {
          id: piece.id,
          name: piece.name,
          icon: piece.icon,
          itemLevel: piece.ilvl || matrix.ilvl || 1,
          equipLevel: inferredEquipLevel,
          rarity: 'rare',
          category: 'Gear & Glamour',
          uiCategory: piece.slot,
          classJobCategory: piece.role,
          description: `Obtained by trading ${cost}x ${currency.name} (${currency.sourceFloor}) at ${tier.vendorNpc} in ${tier.vendorLocation}.`,
          stackSize: 1,
          canBeHQ: false,
          utility: {
            expansion: tier.expansion,
            patchVersion: tier.patchRange,
            verdict: 'raid_exchange',
            verdictLabel: `${tier.title} Reward`,
            verdictReason: `Costs ${cost}x ${currency.name} at ${tier.vendorNpc}.`,
            sourceOrigin: `${tier.title} (${currency.sourceFloor})`,
            isUntradable: true,
            marketBoard: { isTradable: false, marketEstimateGil: 0, vendorSellPrice: 0 },
          },
        };

    const inspectSlot: InventorySlot = realSlot
      ? { ...realSlot, item: baseItem }
      : {
          id: `raid-matrix-${tier.id}-${matrixMode}-${piece.id}`,
          location: locations[0]?.location || 'equipped',
          retainerId: locations[0]?.retainerId,
          retainerName: locations[0]?.retainerName,
          containerLabel: locations[0]?.containerLabel,
          itemId: piece.id,
          item: baseItem,
          quantity: locations.reduce((sum, l) => sum + l.quantity, 0) || 1,
          isHQ: false,
          purposeNote: `${tier.title} · ${currency.name}`,
          lastUpdated: new Date().toISOString(),
        };

    return { item: baseItem, slot: inspectSlot };
  };

  const isDawntrailTier = tier.expansion === 'Dawntrail';
  const accentBorder = isDarkMode
    ? isDawntrailTier
      ? 'border-[#D4AF37]/25'
      : 'border-teal-400/20'
    : 'border-slate-200';
  const accentText = isDarkMode
    ? isDawntrailTier
      ? 'text-amber-300'
      : 'text-sky-400'
    : 'text-sky-700';

  return (
    <div
      className={`border-b ${accentBorder} ${
        isDarkMode ? 'bg-[#0E1824]/75' : 'bg-slate-50/70'
      }`}
    >
      {/* Direct Section Header & Normal / Savage Controls (No Nested Accordion) */}
      <div
        className={`px-5 pt-3.5 pb-3 space-y-2.5 ${
          isDarkMode ? 'bg-[#132232]/75 border-b border-teal-400/15' : 'bg-slate-50/90'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="flex items-start gap-2.5 min-w-[200px] flex-1">
            <div
              className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${
                isDarkMode
                  ? isDawntrailTier
                    ? 'bg-amber-500/15 border-[#D4AF37]/45 text-amber-300'
                    : 'bg-teal-500/15 border-teal-400/35 text-teal-300'
                  : 'bg-sky-50 border-sky-200 text-sky-700'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className={`font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                  7-Role Gear Set Completion
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className={`tabular-nums text-[13px] font-semibold ${accentText}`}>
                  {matrix.setName} · ilvl {matrix.ilvl}
                </span>
              </div>
              <div className={`text-xs break-words mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {tier.vendorNpc} · {tier.vendorLocation} · Shared Slaying &amp; Aiming accessories deduplicated
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 min-w-0 tabular-nums text-[13px]">
            {/* Savage vs Normal Segmented Toggle */}
            <div
              className={`flex items-center gap-0.5 p-0.5 rounded-lg border ${
                isDarkMode
                  ? 'bg-[#0E1824] border-teal-400/25'
                  : 'bg-slate-200/75 border-slate-300'
              }`}
              role="group"
              aria-label={`${tier.title} matrix mode`}
            >
              {(
                [
                  { id: 'normal', label: 'Normal' },
                  { id: 'savage', label: 'Savage' },
                ] as const
              ).map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setMatrixMode(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    matrixMode === opt.id
                      ? opt.id === 'savage'
                        ? 'bg-[#D4AF37]/25 text-amber-200 border border-[#D4AF37]/50'
                        : 'bg-teal-500/25 text-teal-100 border border-teal-400/45'
                      : isDarkMode
                      ? 'text-slate-400 hover:text-slate-200 border border-transparent'
                      : 'text-slate-700 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Deduplicated Tier Total (Unboxed Inline) */}
            <span
              className={`text-[13px] font-bold whitespace-nowrap ${
                matrix.totalUniqueOwned >= matrix.totalUniqueMax
                  ? 'text-emerald-400'
                  : isDarkMode
                  ? 'text-sky-400'
                  : 'text-slate-800'
              }`}
            >
              {matrix.totalUniqueOwned} / {matrix.totalUniqueMax} Unique
            </span>
          </div>
        </div>

        {/* Currency Wallet vs Remaining Needed Inline Readout */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0 max-w-full tabular-nums text-xs">
          {matrix.currencyBuckets.map((bucket, bIdx) => (
            <React.Fragment key={bucket.key}>
              {bIdx > 0 && (
                <span aria-hidden="true" className="text-slate-500">·</span>
              )}
              <span
                title={`${bucket.currency.name}: ${bucket.ownedInStorage} in storage / ${bucket.neededDeduplicated} needed (${bucket.netNeeded} net)`}
                className={
                  bucket.netNeeded === 0
                    ? isDarkMode
                      ? 'text-emerald-400 font-medium'
                      : 'text-emerald-700 font-medium'
                    : isDarkMode
                    ? 'text-slate-300'
                    : 'text-slate-700'
                }
              >
                {bucket.chipLabel}: <strong className={bucket.netNeeded === 0 ? 'text-emerald-300' : 'text-sky-300'}>{bucket.netNeeded}</strong> net ({bucket.ownedInStorage}/{bucket.neededDeduplicated})
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* 7-Role Slot Grid */}
      <div className="px-5 pb-5 pt-3.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {matrix.roles.map((roleProg) => {
            const isRoleComplete = roleProg.ownedCount >= roleProg.totalSlots;
            const pct =
              roleProg.totalSlots > 0
                ? Math.round((roleProg.ownedCount / roleProg.totalSlots) * 100)
                : 100;
            const isRoleHighlighted =
              selectedRole !== 'all' && roleProg.role.name === selectedRole;

            return (
              <div
                key={roleProg.role.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 min-w-0 transition-colors ${
                  isRoleHighlighted ? 'ring-1 ring-teal-400/75' : ''
                } ${
                  isRoleComplete
                    ? isDarkMode
                      ? 'bg-[#132232] border-emerald-400/45'
                      : 'bg-emerald-50/70 border-emerald-300'
                    : roleProg.ownedCount > 0
                    ? isDarkMode
                      ? isDawntrailTier
                        ? 'bg-[#132232] border-[#D4AF37]/40'
                        : 'bg-[#132232] border-teal-400/35'
                      : 'bg-white border-sky-300'
                    : isDarkMode
                    ? 'bg-[#132232]/85 border-teal-400/20'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[13px] font-bold break-words ${
                          isRoleComplete ? 'text-emerald-400' : roleProg.role.accentClass
                        }`}
                      >
                        {roleProg.role.name}
                      </div>
                      <div
                        className={`text-[11px] break-words ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        {roleProg.role.jobs}
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <div
                        className={`text-[13px] font-bold ${
                          isRoleComplete
                            ? 'text-emerald-400'
                            : isDarkMode
                            ? 'text-slate-100'
                            : 'text-slate-900'
                        }`}
                      >
                        {roleProg.ownedCount} / {roleProg.totalSlots}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`w-full h-1.5 rounded-full overflow-hidden ${
                      isDarkMode ? 'bg-[#0E1824]' : 'bg-slate-200'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        isRoleComplete
                          ? 'bg-emerald-500'
                          : matrixMode === 'savage'
                          ? 'bg-[#D4AF37]'
                          : 'bg-teal-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Per-Role Currency Cost Breakdown */}
                  <div
                    className={`text-[11px] tabular-nums leading-tight ${
                      isRoleComplete
                        ? 'text-emerald-400 font-semibold'
                        : isDarkMode
                        ? 'text-slate-400'
                        : 'text-slate-600'
                    }`}
                  >
                    {isRoleComplete ? (
                      'Set Complete'
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {matrix.currencyBuckets.map((bucket) => {
                          const rem = roleProg.remainingByBucket[bucket.key] || 0;
                          return (
                            <span
                              key={bucket.key}
                              title={`${bucket.currency.name}: ${rem} needed for remaining ${roleProg.role.name} pieces`}
                              className={rem === 0 ? 'opacity-45' : undefined}
                            >
                              {bucket.shortLabel}:{rem}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* 9-Slot Live Synced Checklist (5 Armor + 4 Accessories) */}
                <div className="grid grid-cols-3 gap-1">
                  {ROLE_GEAR_SLOTS.map((slotSpec) => {
                    const entry = roleProg.slots[slotSpec.slotKey];
                    const isOwned = Boolean(entry?.isOwned);

                    if (isOwned && entry) {
                      const inspectable = buildInspectableSlot(entry);
                      const locSummary = entry.locations
                        .map((l) => l.label)
                        .join(', ');

                      return (
                        <button
                          type="button"
                          key={slotSpec.slotKey}
                          onClick={() => {
                            onLeaveSlot?.(inspectable.slot.id);
                            onSelectItem(inspectable.item, inspectable.slot);
                          }}
                          onMouseEnter={(e) => {
                            onHoverSlot?.(
                              inspectable.slot,
                              e.currentTarget.getBoundingClientRect()
                            );
                          }}
                          onMouseLeave={() => {
                            onLeaveSlot?.(inspectable.slot.id);
                          }}
                          aria-label={`${entry.piece.name} (${locSummary || 'Owned'})`}
                          className={`px-1.5 py-1 rounded text-[11px] border text-center transition-colors truncate cursor-pointer ${
                            isDarkMode
                              ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200 font-bold hover:border-emerald-300'
                              : 'bg-emerald-600 border-emerald-600 text-white font-bold hover:bg-emerald-700'
                          }`}
                        >
                          {slotSpec.shortLabel}
                        </button>
                      );
                    }

                    return (
                      <span
                        key={slotSpec.slotKey}
                        title={
                          entry
                            ? `Missing: ${entry.piece.name} (${entry.cost}x ${entry.currency.name})`
                            : `Missing: ${slotSpec.label}`
                        }
                        className={`px-1.5 py-1 rounded text-[11px] border text-center truncate ${
                          isDarkMode
                            ? 'bg-[#0E1824] border-teal-400/20 text-slate-400'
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
