import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Compass,
  ExternalLink,
  FlaskConical,
  MapPin,
  PackageCheck,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import { SyncedCharacterUnlocks } from '../types/relay';
import { deriveFieldOperationsSyncSummary } from '../utils/fieldOperationsManager';
import {
  LogosActionDef,
  LostActionDef,
  PhantomJobDef,
  buildFieldOpInspectableItem,
  buildInventoryCountById,
  buildInventoryCountByName,
  buildMaterialLookupByName,
  getLostActionSourceFragments,
  getOwnedQuantityByName,
} from '../utils/fieldOperationsData';
import { formatSlotLocationLabel, getItemLocations } from '../utils/locationHelper';
import { prewarmItemInspector } from '../utils/itemInspectorPrewarm';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { FieldActionIcon } from './FieldActionIcon';
import { ItemHoverTooltip } from './ItemHoverTooltip';
import type { AppTabId } from './SideNav';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

export type InspectedFieldActionTarget =
  | { kind: 'lost'; action: LostActionDef }
  | { kind: 'logos'; action: LogosActionDef }
  | { kind: 'phantom'; action: PhantomJobDef };

interface FieldActionDetailModalProps {
  target: InspectedFieldActionTarget | null;
  inventory: InventorySlot[];
  syncedUnlocks?: SyncedCharacterUnlocks | null;
  activeSectionTab?: AppTabId;
  onClose: () => void;
  onSelectItem: (item: FFXIVItem, slot?: InventorySlot | null) => void;
  isTopMost?: boolean;
  modalZIndexClass?: string;
  isDarkMode?: boolean;
}

export const FieldActionDetailModal: React.FC<FieldActionDetailModalProps> = ({
  target,
  inventory,
  syncedUnlocks,
  activeSectionTab,
  onClose,
  onSelectItem,
  isTopMost = true,
  modalZIndexClass = 'z-50',
  isDarkMode = true,
}) => {
  const [hoveredItem, setHoveredItem] = useState<{
    slot: InventorySlot;
    rect: DOMRect;
  } | null>(null);

  const countsByName = useMemo(() => buildInventoryCountByName(inventory), [inventory]);
  const countsById = useMemo(() => buildInventoryCountById(inventory), [inventory]);
  const materialMap = useMemo(() => buildMaterialLookupByName(), []);
  const fieldOpsSummary = useMemo(
    () =>
      deriveFieldOperationsSyncSummary({
        inventory,
        syncedUnlocks,
      }),
    [inventory, syncedUnlocks]
  );

  useEffect(() => {
    setHoveredItem(null);
  }, [target]);

  useEffect(() => {
    if (!target || !isTopMost) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target, isTopMost, onClose]);

  useEffect(() => {
    if (!hoveredItem) return;
    const clear = () => setHoveredItem(null);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [hoveredItem]);

  const linkedMaterials = useMemo(() => {
    if (!target || target.kind === 'phantom') return [];
    const entries: Array<{ name: string; itemId?: number }> =
      target.kind === 'lost'
        ? getLostActionSourceFragments(target.action)
        : target.action.primaryLogograms.map((name) => ({ name }));

    return entries.map(({ name, itemId }) => {
      const def = materialMap.get(name.trim().toLowerCase());
      const inspectable = def
        ? buildFieldOpInspectableItem(def, inventory)
        : buildFieldOpInspectableItem(
            {
              id: `mat_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
              name,
              group: target.kind === 'lost' ? 'fragment' : 'logogram',
              groupLabel: target.kind === 'lost' ? 'Forgotten Fragment' : 'Unidentified Logogram',
              source: target.action.dropSource,
              purpose: `Used to obtain ${target.action.name}`,
              rarity: 'uncommon',
              category: 'Relic Weapon Material',
              expansion: target.kind === 'lost' ? 'Shadowbringers' : 'Stormblood',
              patchVersion: target.kind === 'lost' ? '5.35–5.55' : '4.45–4.55',
              isTradable: true,
            },
            inventory
          );

      const resolvedItemId = itemId || inspectable.item.id || -1;
      const owned = getOwnedQuantityByName(countsByName, name, countsById, resolvedItemId);
      const locs = getItemLocations(inventory, resolvedItemId, name);
      return {
        name,
        owned,
        locs,
        ...inspectable,
      };
    });
  }, [target, materialMap, inventory, countsByName, countsById]);

  if (!target || typeof document === 'undefined') return null;

  const modalGlow = getTabModalGlowPreset(activeSectionTab ?? 'field_ops');

  if (target.kind === 'phantom') {
    const job = target.action;
    return createPortal(
      <div
        id="field-action-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="field-action-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className={`fixed inset-0 ${modalZIndexClass} flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm`}
      >
        <div className="relative w-full max-w-xl pointer-events-none">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${modalGlow.radialBgClass}`}
          />
          <div
            className={`pointer-events-auto relative z-10 w-full max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border ${
              isDarkMode
                ? `bg-[#0B101B] text-slate-100 ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`
                : `bg-white text-slate-900 ${modalGlow.lightBorderClass} ${modalGlow.lightShadowClass}`
            }`}
          >
            {/* Header */}
            <div
              className={`px-5 py-4 border-b flex items-start justify-between gap-4 ${
                isDarkMode
                  ? `${modalGlow.headerBgClass} ${modalGlow.headerBorderClass}`
                  : 'bg-lime-50/70 border-slate-200'
              }`}
            >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-lime-950/60 border border-lime-500/45 text-lime-400 flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </div>

              <div className="min-w-0 space-y-1">
                <div
                  className={`text-xs font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                    isDarkMode ? 'text-lime-400' : 'text-lime-700'
                  }`}
                >
                  <span>Occult Crescent Phantom Job</span>
                  <span aria-hidden="true">·</span>
                  <span className={isDarkMode ? 'text-slate-300' : 'text-slate-700'}>
                    {job.roleTag}
                  </span>
                </div>

                <h2
                  id="field-action-modal-title"
                  className="font-display text-lg sm:text-xl font-bold tracking-[0.02em] text-white"
                >
                  {job.name}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close phantom job details"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 overflow-y-auto space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5">
                <div className="text-[11px] text-slate-400">Role Specialization</div>
                <div className="text-sm font-bold text-white mt-0.5 truncate">
                  {job.roleTag}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5">
                <div className="text-[11px] text-slate-400">Job Mastery Cap</div>
                <div className="text-sm font-bold font-mono tabular-nums text-lime-300 mt-0.5">
                  Max Lv. {job.maxLevel}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-4 py-3 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-slate-100">Unlock Source:</strong> {job.unlockMethod}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-lime-400 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                <span>Signature Phantom Actions</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {job.signatureActions.map((actName) => (
                  <span
                    key={actName}
                    className="px-2.5 py-1 rounded-lg bg-[#0B101B] border border-slate-700/80 text-xs font-semibold text-slate-100"
                  >
                    {actName}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] p-4 space-y-1.5">
              <div className="text-xs font-semibold text-lime-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span>Mastery Bonus</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">{job.masteryBonus}</p>
            </div>
          </div>
        </div>
        </div>
      </div>,
      document.body
    );
  }

  const isLogos = target.kind === 'logos';
  const lostCacheCount = !isLogos
    ? fieldOpsSummary.bozjaCacheCountByLostId[target.action.id] || 0
    : 0;
  const lostHolsterCount = !isLogos
    ? fieldOpsSummary.bozjaHolsterCountByLostId[target.action.id] || 0
    : 0;
  const lostFragCount = !isLogos
    ? linkedMaterials.reduce((sum, m) => sum + (m.owned || 0), 0)
    : 0;
  const lostDiscovered =
    !isLogos &&
    (fieldOpsSummary.bozjaDiscoveredLostIds.includes(target.action.id) ||
      lostCacheCount > 0 ||
      lostHolsterCount > 0);
  const lostCacheObserved = fieldOpsSummary.bozjaLostFindsCacheObserved;

  return createPortal(
    <div
      id="field-action-detail-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="field-action-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 ${modalZIndexClass} flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm`}
    >
      <div className="relative w-full max-w-2xl pointer-events-none">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${modalGlow.radialBgClass}`}
        />
        <div
          className={`pointer-events-auto relative z-10 w-full max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border ${
            isDarkMode
              ? `bg-[#0B101B] text-slate-100 ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`
              : `bg-white text-slate-900 ${modalGlow.lightBorderClass} ${modalGlow.lightShadowClass}`
          }`}
        >
          {/* Header */}
          <div
            className={`px-5 py-4 border-b flex items-start justify-between gap-4 ${
              isDarkMode
                ? `${modalGlow.headerBgClass} ${modalGlow.headerBorderClass}`
                : 'bg-lime-50/70 border-slate-200'
            }`}
          >
          <div className="flex items-start gap-3.5 min-w-0">
            <FieldActionIcon
              actionId={target.action.id}
              name={target.action.name}
              category={target.action.category}
              cornerMaterialName={
                isLogos
                  ? target.action.primaryLogograms[0]
                  : target.action.fragmentName
              }
              cornerOwned={
                linkedMaterials.some((m) => m.owned > 0) ||
                lostCacheCount > 0 ||
                lostHolsterCount > 0
              }
              sizeClassName="w-11 h-11"
              cornerSizeClassName="w-4 h-4"
            />

            <div className="min-w-0 space-y-1">
              <div
                className={`text-xs font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                  isDarkMode ? 'text-lime-400' : 'text-lime-700'
                }`}
              >
                <span>
                  {isLogos
                    ? `Eureka Logos Action #${String(target.action.number).padStart(2, '0')} / 56`
                    : 'Bozja & Zadnor Lost Action'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{target.action.category}</span>
                <span aria-hidden="true">·</span>
                <span className={isDarkMode ? 'text-slate-300' : 'text-slate-700'}>
                  {isLogos ? target.action.roles : target.action.subType}
                </span>
                {!isLogos && (lostDiscovered || lostCacheObserved) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={lostDiscovered ? 'text-emerald-300' : 'text-slate-400'}>
                      {lostDiscovered ? 'Discovered' : 'Undiscovered'}
                    </span>
                  </>
                )}
              </div>

              <h2
                id="field-action-modal-title"
                className="font-display text-lg sm:text-xl font-bold tracking-[0.02em] text-white"
              >
                {target.action.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close action details"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Mechanics Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5">
              <div className="text-[11px] text-slate-400">Uses / Holster</div>
              <div className="text-sm font-bold font-mono tabular-nums text-white mt-0.5">
                {target.action.uses}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5">
              <div className="text-[11px] text-slate-400">Cast &amp; Recast</div>
              <div className="text-sm font-bold font-mono tabular-nums text-lime-300 mt-0.5">
                {target.action.castRecast}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5">
              <div className="text-[11px] text-slate-400">
                {isLogos ? 'Eligible Roles' : 'Weight / Rank Req'}
              </div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-100 mt-0.5 truncate">
                {isLogos
                  ? target.action.roles
                  : `${target.action.weight} wt · Rank ${target.action.rankRequired}+`}
              </div>
            </div>
          </div>

          {!isLogos && (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5">
                <div className="text-[11px] text-slate-400">Lost Finds Cache</div>
                <div
                  className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                    lostCacheCount > 0 ? 'text-cyan-300' : 'text-slate-500'
                  }`}
                >
                  Cache: {lostCacheCount.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5">
                <div className="text-[11px] text-slate-400">Lost Finds Holster</div>
                <div
                  className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                    lostHolsterCount > 0 ? 'text-emerald-300' : 'text-slate-500'
                  }`}
                >
                  Holster: {lostHolsterCount.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-3.5 py-2.5">
                <div className="text-[11px] text-slate-400">Source Fragments</div>
                <div
                  className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                    lostFragCount > 0 ? 'text-lime-300' : 'text-slate-500'
                  }`}
                >
                  Fragments: {lostFragCount.toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {/* Full Effect */}
          <div className="rounded-xl border border-slate-800/90 bg-[#070A12] p-4 space-y-1.5">
            <div className="text-xs font-semibold text-lime-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>Action Effect</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{target.action.effect}</p>
          </div>

          {/* Synthesis Recipes (Logos) */}
          {isLogos ? (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5 text-lime-400" />
                <span>Logos Manipulator Synthesis Recipes</span>
              </div>
              <div className="space-y-2">
                {target.action.recipes.map((rec, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-[#070A12] px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-mono text-[11px] text-slate-500 mr-1">
                        Option {idx + 1}:
                      </span>
                      {rec.mnemes.map((mneme, mIdx) => (
                        <React.Fragment key={`${mneme}-${mIdx}`}>
                          {mIdx > 0 && <span className="text-lime-400 font-bold">+</span>}
                          <span className="px-2 py-0.5 rounded-md bg-[#0d1018] border border-slate-700/80 text-slate-100 font-medium">
                            {mneme}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="text-[11px] text-lime-300/90 shrink-0">
                      {rec.logogramTypes.join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Required Logogram / Forgotten Fragment Inventory Link */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <PackageCheck className="w-3.5 h-3.5 text-lime-400" />
              <span>
                {isLogos
                  ? 'Required Unidentified Logograms (Live Inventory)'
                  : 'Appraises From Forgotten Fragment (Live Inventory)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {linkedMaterials.map((mat) => (
                <button
                  key={mat.name}
                  type="button"
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoveredItem({ slot: mat.slot, rect });
                    prewarmItemInspector(mat.item);
                  }}
                  onMouseLeave={() => setHoveredItem(null)}
                  onClick={() => {
                    setHoveredItem(null);
                    onSelectItem(mat.item, mat.slot);
                  }}
                  className="group rounded-xl border border-slate-800 hover:border-lime-400/60 bg-[#070A12] hover:bg-lime-950/20 p-3 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FFXIVItemIcon
                      icon={mat.item.icon}
                      name={mat.item.name}
                      itemId={mat.item.id || undefined}
                      category={mat.item.category}
                      sizeClassName="w-9 h-9"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 group-hover:text-lime-200 truncate flex items-center gap-1">
                        <span className="truncate">{mat.name}</span>
                        <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100 shrink-0" />
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {mat.locs.length > 0
                          ? mat.locs.slice(0, 2).map((l) => formatSlotLocationLabel(l)).join(', ')
                          : 'Not in tracked storage'}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <div
                      className={`text-sm font-bold ${
                        mat.owned > 0 ? 'text-lime-400' : 'text-slate-500'
                      }`}
                    >
                      ×{mat.owned.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-500">Owned</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Drop Source */}
          <div className="rounded-xl border border-slate-800/90 bg-[#070A12] px-4 py-3 flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-slate-100">Where to Obtain:</strong> {target.action.dropSource}
            </div>
          </div>
        </div>
        </div>
      </div>

      {hoveredItem && (
        <ItemHoverTooltip
          slot={hoveredItem.slot}
          anchorRect={hoveredItem.rect}
          isDarkMode={isDarkMode}
        />
      )}
    </div>,
    document.body
  );
};
