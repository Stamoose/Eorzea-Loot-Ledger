import React from 'react';
import { createPortal } from 'react-dom';
import { FieldActionIcon } from './FieldActionIcon';
import { InspectedFieldActionTarget } from './FieldActionDetailModal';

interface FieldActionHoverTooltipProps {
  target: InspectedFieldActionTarget;
  anchorRect: DOMRect;
  ownedMaterialCount: number;
  materialLabel: string;
}

export const FieldActionHoverTooltip: React.FC<FieldActionHoverTooltipProps> = ({
  target,
  anchorRect,
  ownedMaterialCount,
  materialLabel,
}) => {
  if (typeof document === 'undefined') return null;

  const tooltipWidth = 340;
  const estimatedHeight = 250;
  const padding = 12;

  let left = anchorRect.right + 10;
  if (left + tooltipWidth > window.innerWidth - padding) {
    left = Math.max(padding, anchorRect.left - tooltipWidth - 10);
  }

  let top = anchorRect.top;
  if (top + estimatedHeight > window.innerHeight - padding) {
    top = Math.max(padding, window.innerHeight - estimatedHeight - padding);
  }

  if (target.kind === 'phantom') {
    const job = target.action;
    return createPortal(
      <div
        style={{ top, left, width: tooltipWidth }}
        className="fixed z-[90] pointer-events-none rounded-xl border border-lime-500/40 bg-[#0A0F1A]/95 p-3.5 text-slate-100 shadow-[0_16px_42px_rgba(0,0,0,0.85)] space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10.5px] font-medium text-lime-400">
              {job.roleTag}
            </div>
            <div className="text-sm font-bold text-white leading-tight truncate">
              {job.name}
            </div>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-[#070A12] border border-slate-800 text-[10.5px] font-mono tabular-nums font-bold text-lime-300 shrink-0">
            Max Lv. {job.maxLevel}
          </span>
        </div>

        <div className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-slate-100">Unlock:</strong> {job.unlockMethod}
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#070A12] px-2.5 py-2 space-y-1">
          <div className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">
            Signature Actions
          </div>
          <div className="text-xs font-medium text-lime-200 leading-relaxed">
            {job.signatureActions.join(' · ')}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-800/90 text-[11px] text-slate-400 leading-relaxed">
          {job.masteryBonus}
        </div>
      </div>,
      document.body
    );
  }

  const isLogos = target.kind === 'logos';
  const cornerMaterial = isLogos
    ? target.action.primaryLogograms[0]
    : target.action.fragmentName;

  return createPortal(
    <div
      style={{ top, left, width: tooltipWidth }}
      className="fixed z-[90] pointer-events-none rounded-xl border border-lime-500/40 bg-[#0A0F1A]/95 p-3.5 text-slate-100 shadow-[0_16px_42px_rgba(0,0,0,0.85)] space-y-2.5"
    >
      <div className="flex items-start gap-2.5">
        <FieldActionIcon
          actionId={target.action.id}
          name={target.action.name}
          category={target.action.category}
          cornerMaterialName={cornerMaterial}
          cornerOwned={ownedMaterialCount > 0}
          sizeClassName="w-10 h-10"
          cornerSizeClassName="w-4 h-4"
        />
        <div className="min-w-0 flex-1">
          <div className="text-[10.5px] font-medium text-lime-400">
            {isLogos
              ? `#${String(target.action.number).padStart(2, '0')} · ${target.action.category} · ${target.action.roles}`
              : `${target.action.category} · ${target.action.subType} · Rank ${target.action.rankRequired}+`}
          </div>
          <div className="text-sm font-bold text-white leading-tight truncate">
            {target.action.name}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
            Uses: {target.action.uses} · {target.action.castRecast}
            {!isLogos ? ` · ${target.action.weight} wt` : ''}
          </div>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-slate-200">{target.action.effect}</p>

      {isLogos && target.action.recipes.length > 0 && (
        <div className="rounded-lg border border-slate-800 bg-[#070A12] px-2.5 py-1.5 text-[11px] text-slate-300">
          <span className="text-slate-400">Recipe:</span>{' '}
          <span className="text-lime-200 font-medium">
            {target.action.recipes[0].mnemes.join(' + ')}
          </span>
        </div>
      )}

      <div className="pt-2 border-t border-slate-800/90 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-slate-400 truncate">{materialLabel}</span>
        <span
          className={`font-mono tabular-nums font-bold shrink-0 ${
            ownedMaterialCount > 0 ? 'text-lime-400' : 'text-slate-500'
          }`}
        >
          ×{ownedMaterialCount.toLocaleString()} Owned
        </span>
      </div>
    </div>,
    document.body
  );
};
