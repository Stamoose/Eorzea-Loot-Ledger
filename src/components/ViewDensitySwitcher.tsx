import React from 'react';
import { List, LayoutGrid, Rows3 } from 'lucide-react';
import { useViewDensity, ViewDensityMode } from '../contexts/ViewDensityContext';
import { ADVENTURER_PLATE_CLASSES } from './AdventurerPlatePrimitives';

interface ViewDensitySwitcherProps {
  isDarkMode?: boolean;
  accent?: 'orange' | 'cyan' | 'rose' | 'indigo' | 'purple' | 'amber' | 'emerald' | 'allagan' | 'gilded';
  className?: string;
  modes?: ViewDensityMode[];
  value?: ViewDensityMode;
  onChange?: (mode: ViewDensityMode) => void;
}

const MODE_OPTIONS: Array<{
  id: ViewDensityMode;
  label: string;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'compact',
    label: 'Compact',
    title: 'Compact — dense single-line rows (~34px) with full hover details',
    Icon: List,
  },
  {
    id: 'grid',
    label: 'Grid',
    title: 'Grid — FFXIV-style icon grid grouped by in-game pages',
    Icon: LayoutGrid,
  },
  {
    id: 'detailed',
    label: 'Cards',
    title: 'Cards — 2-column detailed item cards with inline tags & metadata',
    Icon: Rows3,
  },
];

function getActiveClasses(accent: NonNullable<ViewDensitySwitcherProps['accent']>, isDarkMode: boolean): string {
  if (!isDarkMode) {
    switch (accent) {
      case 'rose':
        return 'bg-white text-rose-700 border-rose-300 shadow-sm';
      case 'indigo':
        return 'bg-white text-indigo-700 border-indigo-300 shadow-sm';
      case 'purple':
        return 'bg-white text-purple-700 border-purple-300 shadow-sm';
      case 'orange':
        return 'bg-white text-orange-700 border-orange-300 shadow-sm';
      case 'amber':
        return 'bg-white text-amber-700 border-amber-300 shadow-sm';
      case 'emerald':
        return 'bg-white text-emerald-700 border-emerald-300 shadow-sm';
      case 'gilded':
        return 'bg-white text-amber-800 border-amber-300 shadow-sm';
      default:
        return 'bg-white text-sky-700 border-sky-300 shadow-sm';
    }
  }
  switch (accent) {
    case 'rose':
      return 'bg-rose-500/20 text-rose-200 border-rose-400/50 shadow-[0_0_8px_rgba(244,63,94,0.2)]';
    case 'indigo':
      return 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50 shadow-[0_0_8px_rgba(99,102,241,0.2)]';
    case 'purple':
      return 'bg-purple-500/20 text-purple-200 border-purple-400/50 shadow-[0_0_8px_rgba(168,85,247,0.2)]';
    case 'orange':
      return 'bg-orange-500/20 text-orange-200 border-orange-400/50 shadow-[0_0_8px_rgba(249,115,22,0.2)]';
    case 'amber':
      return 'bg-amber-500/20 text-amber-200 border-amber-400/50 shadow-[0_0_8px_rgba(245,158,11,0.2)]';
    case 'emerald':
      return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 shadow-[0_0_8px_rgba(16,185,129,0.2)]';
    case 'allagan':
      return 'border-sky-400/40 bg-sky-500/15 text-sky-200 shadow-[inset_0_1px_0_rgba(56,189,248,0.18)]';
    case 'gilded':
      return 'bg-gradient-to-b from-[#23283a] to-[#171b27] border-amber-400/75 text-[#faf0d7] shadow-[0_0_10px_rgba(229,193,88,0.18),inset_0_1px_0_rgba(229,193,88,0.22)]';
    default:
      return 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50 shadow-[0_0_8px_rgba(6,182,212,0.2)]';
  }
}

export const ViewDensitySwitcher: React.FC<ViewDensitySwitcherProps> = ({
  isDarkMode = true,
  accent = 'cyan',
  className = '',
  modes,
  value,
  onChange,
}) => {
  const { viewDensity, setViewDensity } = useViewDensity();
  const activeMode = value ?? viewDensity;
  const handleSelectMode = onChange ?? setViewDensity;
  const visibleOptions = modes
    ? MODE_OPTIONS.filter((opt) => modes.includes(opt.id))
    : MODE_OPTIONS;
  const activeClass = getActiveClasses(accent, isDarkMode);
  const isGilded = accent === 'gilded';

  return (
    <div
      role="group"
      aria-label="View density and layout mode"
      className={
        isGilded
          ? `${ADVENTURER_PLATE_CLASSES.segmentedGroup(isDarkMode)} ${className}`
          : `inline-flex items-center h-9 p-0.5 rounded-xl border text-[11px] font-semibold shrink-0 ${
              isDarkMode
                ? accent === 'allagan'
                  ? 'bg-[#0A121A] border-amber-400/20'
                  : 'bg-[#101C28] border-[rgba(148,197,233,0.22)]'
                : 'bg-slate-100 border-slate-200'
            } ${className}`
      }
    >
      {visibleOptions.map(({ id, label, title, Icon }) => {
        const isActive = activeMode === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isActive}
            title={title}
            onClick={() => handleSelectMode(id)}
            className={`inline-flex items-center gap-1.5 h-full px-2.5 ${
              isGilded ? 'rounded-[4px]' : 'rounded-lg'
            } border transition-all whitespace-nowrap cursor-pointer ${
              isActive
                ? activeClass
                : isDarkMode
                ? isGilded
                  ? 'border-transparent text-slate-400 hover:text-[#faf0d7]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
};
