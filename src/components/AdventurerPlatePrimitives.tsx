import React from 'react';

export interface GildedTopHairlineProps {
  tone?: 'gold' | 'emerald' | 'pink';
}

export const GildedTopHairline: React.FC<GildedTopHairlineProps> = ({ tone = 'gold' }) => (
  <span
    aria-hidden="true"
    className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-[1px] bg-gradient-to-r from-transparent ${
      tone === 'emerald'
        ? 'via-emerald-400/55'
        : tone === 'pink'
        ? 'via-pink-400/55'
        : 'via-[#e5c158]/60'
    } to-transparent`}
  />
);

export type AccordionCardTone = 'default' | 'complete' | 'selected';

export const ADVENTURER_PLATE_CLASSES = {
  headerSection: (isDarkMode = true): string =>
    isDarkMode
      ? 'relative overflow-hidden !rounded-[6px] !bg-gradient-to-b !from-[#181c28] !via-[#131722] !to-[#0e1119] !border-[rgba(184,146,58,0.38)] !shadow-[inset_0_1px_0_rgba(229,193,88,0.22),0_14px_38px_rgba(0,0,0,0.65)]'
      : 'relative overflow-hidden !rounded-[6px] !bg-gradient-to-r !from-slate-50 !via-amber-50/30 !to-white !border-amber-300',

  accordionCard: (isDarkMode = true, tone: AccordionCardTone = 'default'): string => {
    if (!isDarkMode) {
      if (tone === 'complete') {
        return 'relative rounded-[6px] border overflow-hidden transition-colors bg-emerald-50/50 border-emerald-300 hover:border-emerald-400 shadow-sm';
      }
      if (tone === 'selected') {
        return 'relative rounded-[6px] border overflow-hidden transition-colors bg-white border-amber-400 shadow-md';
      }
      return 'relative rounded-[6px] border overflow-hidden transition-colors bg-white border-slate-200 hover:border-amber-400 shadow-sm';
    }
    if (tone === 'complete') {
      return 'relative rounded-[6px] border overflow-hidden transition-colors bg-gradient-to-b from-[#13201b] to-[#0f1714] border-emerald-500/40 hover:border-emerald-400/70 shadow-[inset_0_1px_0_rgba(52,211,153,0.16),0_10px_28px_rgba(0,0,0,0.58)]';
    }
    if (tone === 'selected') {
      return 'relative rounded-[6px] border overflow-hidden transition-colors bg-gradient-to-b from-[#1b202e] to-[#12151e] border-[rgba(229,193,88,0.52)] hover:border-[rgba(229,193,88,0.78)] shadow-[inset_0_1px_0_rgba(229,193,88,0.22),0_10px_28px_rgba(0,0,0,0.62)]';
    }
    return 'relative rounded-[6px] border overflow-hidden transition-colors bg-gradient-to-b from-[#181c28] to-[#12151e] border-[rgba(184,146,58,0.28)] hover:border-[rgba(229,193,88,0.65)] shadow-[inset_0_1px_0_rgba(229,193,88,0.16),0_10px_28px_rgba(0,0,0,0.58)]';
  },

  accordionButton: (isDarkMode = true, isExpanded = false): string =>
    `w-full text-left p-5 space-y-3 cursor-pointer transition-colors ${
      isDarkMode ? 'hover:bg-amber-400/[0.04]' : 'hover:bg-slate-50/80'
    } ${
      isExpanded
        ? isDarkMode
          ? 'border-b border-[rgba(184,146,58,0.24)]'
          : 'border-b border-slate-200'
        : ''
    }`,

  accordionHeaderRow: (isDarkMode = true, isExpanded = false): string =>
    `relative w-full text-left p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer transition-colors ${
      isDarkMode ? 'hover:bg-amber-400/[0.04]' : 'hover:bg-slate-50/80'
    } ${
      isExpanded
        ? isDarkMode
          ? 'border-b border-[rgba(184,146,58,0.24)]'
          : 'border-b border-slate-200'
        : ''
    }`,

  subPanel: (isDarkMode = true): string =>
    isDarkMode
      ? 'relative rounded-[6px] border overflow-hidden bg-[#12151e] border-[rgba(184,146,58,0.32)] shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)]'
      : 'relative rounded-[6px] border overflow-hidden bg-white border-slate-200',

  subPanelHeader: (isDarkMode = true): string =>
    isDarkMode
      ? 'px-4 py-3 border-b border-[rgba(184,146,58,0.22)] bg-gradient-to-r from-[#181c28] to-[#12151e]'
      : 'px-4 py-3 border-b border-slate-200 bg-slate-50',

  searchInput: (isDarkMode = true): string =>
    isDarkMode
      ? 'w-full h-9 pl-8 pr-7 rounded-[6px] text-xs border outline-none transition-colors bg-[#090c12] border-[rgba(184,146,58,0.32)] hover:border-[rgba(184,146,58,0.55)] focus:border-[#e5c158] text-[#faf0d7] placeholder-slate-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)]'
      : 'w-full h-9 pl-8 pr-7 rounded-[6px] text-xs border outline-none transition-colors bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-amber-500',

  selectTrigger: (isDarkMode = true): string =>
    isDarkMode
      ? '!h-9 px-2.5 font-semibold !rounded-[6px] !bg-[#090c12] !border-[rgba(184,146,58,0.32)] hover:!border-[#e5c158]/70 !text-[#faf0d7] shadow-[inset_0_2px_4px_rgba(0,0,0,0.55)]'
      : '!h-9 px-2.5 font-semibold !rounded-[6px]',

  selectMenu: (isDarkMode = true): string | undefined =>
    isDarkMode
      ? '!bg-[#141824] !border-[rgba(184,146,58,0.45)] !rounded-[6px]'
      : undefined,

  toolbarButton: (isDarkMode = true, isActive = false): string => {
    if (!isDarkMode) {
      return isActive
        ? 'inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer bg-amber-100 text-amber-900 border-amber-400'
        : 'inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer bg-white text-slate-700 hover:text-slate-900 border-slate-300 hover:border-amber-400';
    }
    return isActive
      ? 'inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer bg-gradient-to-b from-[#23283a] to-[#171b27] text-[#faf0d7] border-amber-400/75 shadow-[0_0_10px_rgba(229,193,88,0.18),inset_0_1px_0_rgba(229,193,88,0.22)]'
      : 'inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer bg-[#090c12] text-slate-300 hover:text-[#faf0d7] border-[rgba(184,146,58,0.32)] hover:border-[#e5c158]/65 shadow-[inset_0_2px_4px_rgba(0,0,0,0.55)]';
  },

  segmentedGroup: (isDarkMode = true): string =>
    isDarkMode
      ? 'inline-flex items-center h-9 p-0.5 rounded-[6px] border text-[11px] font-semibold shrink-0 bg-[#090c12] border-[rgba(184,146,58,0.32)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.55)]'
      : 'inline-flex items-center h-9 p-0.5 rounded-[6px] border text-[11px] font-semibold shrink-0 bg-slate-100 border-slate-200',

  segmentedButton: (isDarkMode = true, isActive = false): string => {
    if (!isDarkMode) {
      return isActive
        ? 'inline-flex items-center gap-1.5 h-full px-3 rounded-[4px] border transition-all whitespace-nowrap shrink-0 cursor-pointer bg-white text-amber-800 border-amber-300 shadow-sm'
        : 'inline-flex items-center gap-1.5 h-full px-3 rounded-[4px] border border-transparent text-slate-600 hover:text-slate-900 transition-all whitespace-nowrap shrink-0 cursor-pointer';
    }
    return isActive
      ? 'inline-flex items-center gap-1.5 h-full px-3 rounded-[4px] border transition-all whitespace-nowrap shrink-0 cursor-pointer bg-gradient-to-b from-[#23283a] to-[#171b27] border-amber-400/75 text-[#faf0d7] shadow-[0_0_10px_rgba(229,193,88,0.18),inset_0_1px_0_rgba(229,193,88,0.22)]'
      : 'inline-flex items-center gap-1.5 h-full px-3 rounded-[4px] border border-transparent text-slate-400 hover:text-[#faf0d7] transition-all whitespace-nowrap shrink-0 cursor-pointer';
  },

  eyebrowPill: (isDarkMode = true): string =>
    isDarkMode
      ? 'px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase tracking-[0.12em] bg-[#12151e] border-[rgba(184,146,58,0.35)] text-[#e5c158]'
      : 'px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase tracking-[0.12em] bg-amber-50 border-amber-300 text-amber-800',

  cardTitle: (isDarkMode = true): string =>
    `font-display text-base sm:text-lg font-bold tracking-[0.03em] ${
      isDarkMode ? 'text-[#faf0d7]' : 'text-slate-900'
    }`,
} as const;
