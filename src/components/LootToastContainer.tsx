import React, { useEffect } from 'react';
import { LiveLootToast } from '../types/relay';
import { Sparkles, ArrowRight, CheckCircle, PackageMinus, PackagePlus, X, Trash2 } from 'lucide-react';
import { FFXIVItemIcon } from './FFXIVItemIcon';

interface LootToastContainerProps {
  toasts: LiveLootToast[];
  onDismiss: (id: string) => void;
  isDarkMode: boolean;
}

export const LootToastContainer: React.FC<LootToastContainerProps> = ({
  toasts,
  onDismiss,
  isDarkMode,
}) => {
  // Auto-dismiss safety timer for all toasts (3.5 seconds max life)
  useEffect(() => {
    if (toasts.length === 0) return;
    const now = Date.now();
    const timers = toasts.map((t) => {
      const age = now - t.timestamp;
      const remaining = Math.max(500, 3500 - age);
      return setTimeout(() => {
        onDismiss(t.id);
      }, remaining);
    });

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [toasts, onDismiss]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-11 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.length > 1 && (
        <div className="flex justify-end pointer-events-auto mb-0.5">
          <button
            onClick={() => {
              toasts.forEach((t) => onDismiss(t.id));
            }}
            className={`text-[10px] px-2 py-0.5 rounded-md font-medium flex items-center gap-1 border transition-colors ${
              isDarkMode
                ? 'bg-[#181822] text-[#9494A6] hover:text-white border-[#272736]'
                : 'bg-white text-slate-500 hover:text-slate-900 border-slate-200 shadow-xs'
            }`}
          >
            <Trash2 className="w-2.5 h-2.5" />
            <span>Dismiss All ({toasts.length})</span>
          </button>
        </div>
      )}
      {toasts.slice(0, 3).map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-xl transition-all animate-bounce-short ${
            toast.type === 'goal_reached'
              ? isDarkMode
                ? 'bg-[#181508] border-[#C9A227] text-[#E0E0E6]'
                : 'bg-amber-50 border-amber-400 text-amber-950'
              : toast.type === 'loot'
              ? isDarkMode
                ? 'bg-[#121217] border-[#C9A227]/60 text-[#E0E0E6]'
                : 'bg-white border-emerald-300 text-slate-900'
              : toast.type === 'used'
              ? isDarkMode
                ? 'bg-[#161620] border-rose-500/40 text-[#E0E0E6]'
                : 'bg-white border-rose-200 text-slate-900'
              : isDarkMode
              ? 'bg-[#121217] border-[#272732] text-[#E0E0E6]'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {/* Icon */}
          <div className="flex-shrink-0 mt-0.5">
            {toast.icon ? (
              <FFXIVItemIcon
                icon={toast.icon}
                name={toast.title || 'Item'}
                sizeClassName="w-9 h-9"
                showHQBadge={false}
              />
            ) : toast.type === 'goal_reached' ? (
              <div className="w-9 h-9 rounded-lg bg-[#C9A227]/20 border border-[#C9A227] flex items-center justify-center text-[#E5C358]">
                <Sparkles className="w-5 h-5 animate-spin-slow" />
              </div>
            ) : toast.type === 'loot' ? (
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <PackagePlus className="w-5 h-5" />
              </div>
            ) : toast.type === 'used' ? (
              <div className="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <PackageMinus className="w-5 h-5" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <ArrowRight className="w-5 h-5" />
              </div>
            )}
          </div>

          {/* Details */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                toast.type === 'goal_reached'
                  ? 'bg-[#C9A227] text-[#0A0A0C]'
                  : toast.type === 'loot'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : toast.type === 'used'
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-sky-500/20 text-sky-400'
              }`}>
                {toast.type === 'goal_reached'
                  ? 'Goal Finished!'
                  : toast.type === 'loot'
                  ? 'In-Game Loot'
                  : toast.type === 'used'
                  ? 'Item Consumed'
                  : 'Inventory Move'}
              </span>
              {toast.isHQ && (
                <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-[#C9A227]/20 text-[#E5C358] border border-[#C9A227]/40">
                  HQ
                </span>
              )}
            </div>
            <h4 className="font-bold text-xs mt-1 truncate">{toast.title}</h4>
            <p className={`text-[11px] leading-tight mt-0.5 ${isDarkMode ? 'text-[#9494A6]' : 'text-slate-500'}`}>
              {toast.description}
            </p>
          </div>

          {/* Close button */}
          <button
            onClick={() => onDismiss(toast.id)}
            className={`p-1 rounded-lg transition-colors flex-shrink-0 ${
              isDarkMode ? 'hover:bg-[#1E1E28] text-[#9494A6]' : 'hover:bg-slate-100 text-slate-400'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
