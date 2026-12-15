import React from 'react';

export type PageHeaderAccent =
  | 'purple'
  | 'indigo'
  | 'amber'
  | 'cyan'
  | 'lime'
  | 'fuchsia'
  | 'sky'
  | 'rose'
  | 'orange'
  | 'emerald';

export interface PageHeaderStat {
  id?: string;
  label: string;
  value: React.ReactNode;
  subValue?: React.ReactNode;
  labelClassName?: string;
  valueClassName?: string;
  subValueClassName?: string;
  onClick?: () => void;
  isActive?: boolean;
  title?: string;
}

export interface PageHeaderProps {
  id?: string;
  eyebrow: string;
  title: string;
  accent: PageHeaderAccent;
  isDarkMode?: boolean;
  stats?: PageHeaderStat[];
  statsClassName?: string;
  rightExtra?: React.ReactNode;
  rightExtraTrailing?: React.ReactNode;
  subBar?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

const ACCENT_THEMES: Record<
  PageHeaderAccent,
  {
    darkSection: string;
    lightSection: string;
    darkEyebrow: string;
    lightEyebrow: string;
    darkActiveRing: string;
    lightActiveRing: string;
  }
> = {
  purple: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-purple-950/30 via-[#172838] to-[#12202E] border-purple-400/30',
    lightSection: 'bg-gradient-to-r from-slate-50 via-purple-50/40 to-white border-slate-200',
    darkEyebrow: 'text-purple-400',
    lightEyebrow: 'text-purple-700',
    darkActiveRing: 'bg-purple-500/15 ring-1 ring-purple-400/50 rounded-lg',
    lightActiveRing: 'bg-purple-50 ring-1 ring-purple-300 rounded-lg',
  },
  indigo: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-indigo-950/30 via-[#172838] to-[#12202E] border-indigo-400/30',
    lightSection: 'bg-gradient-to-r from-slate-50 via-indigo-50/40 to-white border-slate-200',
    darkEyebrow: 'text-indigo-400',
    lightEyebrow: 'text-indigo-700',
    darkActiveRing: 'bg-amber-500/15 ring-1 ring-amber-400/55 rounded-lg',
    lightActiveRing: 'bg-amber-50 ring-1 ring-amber-300 rounded-lg',
  },
  amber: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-amber-950/30 via-[#172838] to-[#12202E] border-amber-400/30',
    lightSection: 'bg-gradient-to-r from-amber-50 via-yellow-50 to-white border-amber-200',
    darkEyebrow: 'text-amber-400',
    lightEyebrow: 'text-amber-700',
    darkActiveRing: 'bg-amber-500/15 ring-1 ring-amber-400/55 rounded-lg',
    lightActiveRing: 'bg-amber-100 ring-1 ring-amber-300 rounded-lg',
  },
  cyan: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-cyan-950/35 via-[#172838] to-[#12202E] border-cyan-400/30',
    lightSection: 'bg-gradient-to-r from-slate-50 via-cyan-50/40 to-white border-slate-200',
    darkEyebrow: 'text-cyan-400',
    lightEyebrow: 'text-cyan-700',
    darkActiveRing: 'bg-cyan-500/15 ring-1 ring-cyan-400/50 rounded-lg',
    lightActiveRing: 'bg-cyan-50 ring-1 ring-cyan-300 rounded-lg',
  },
  lime: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-lime-950/30 via-[#172838] to-[#12202E] border-lime-400/30',
    lightSection: 'bg-gradient-to-r from-slate-50 via-lime-50/40 to-white border-slate-200',
    darkEyebrow: 'text-lime-400',
    lightEyebrow: 'text-lime-700',
    darkActiveRing: 'bg-lime-500/15 ring-1 ring-lime-400/50 rounded-lg',
    lightActiveRing: 'bg-lime-50 ring-1 ring-lime-300 rounded-lg',
  },
  fuchsia: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-fuchsia-950/30 via-[#172838] to-[#12202E] border-fuchsia-400/30',
    lightSection: 'bg-gradient-to-r from-slate-50 via-fuchsia-50/40 to-white border-slate-200',
    darkEyebrow: 'text-fuchsia-400',
    lightEyebrow: 'text-fuchsia-700',
    darkActiveRing: 'bg-fuchsia-500/15 ring-1 ring-fuchsia-400/50 rounded-lg',
    lightActiveRing: 'bg-fuchsia-50 ring-1 ring-fuchsia-300 rounded-lg',
  },
  sky: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-[#193044] via-[#172838] to-[#12202E] border-[rgba(148,197,233,0.22)]',
    lightSection: 'bg-gradient-to-r from-slate-50 via-sky-50/40 to-white border-slate-200',
    darkEyebrow: 'text-sky-400',
    lightEyebrow: 'text-sky-700',
    darkActiveRing: 'bg-sky-500/15 ring-1 ring-sky-400/50 rounded-lg',
    lightActiveRing: 'bg-sky-50 ring-1 ring-sky-300 rounded-lg',
  },
  rose: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-rose-950/30 via-[#172838] to-[#12202E] border-rose-400/30',
    lightSection: 'bg-white border-slate-200',
    darkEyebrow: 'text-rose-400',
    lightEyebrow: 'text-rose-700',
    darkActiveRing: 'bg-rose-500/15 ring-1 ring-rose-400/50 rounded-lg',
    lightActiveRing: 'bg-rose-50 ring-1 ring-rose-300 rounded-lg',
  },
  orange: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-orange-950/30 via-[#172838] to-[#12202E] border-orange-400/30',
    lightSection: 'bg-gradient-to-r from-slate-50 via-orange-50/40 to-white border-slate-200',
    darkEyebrow: 'text-orange-400',
    lightEyebrow: 'text-orange-700',
    darkActiveRing: 'bg-orange-500/15 ring-1 ring-orange-400/50 rounded-lg',
    lightActiveRing: 'bg-orange-50 ring-1 ring-orange-300 rounded-lg',
  },
  emerald: {
    darkSection:
      'bg-[#172838] bg-gradient-to-r from-emerald-950/30 via-[#172838] to-[#12202E] border-emerald-400/30',
    lightSection: 'bg-white border-slate-200',
    darkEyebrow: 'text-emerald-400',
    lightEyebrow: 'text-emerald-700',
    darkActiveRing: 'bg-emerald-500/15 ring-1 ring-emerald-400/50 rounded-lg',
    lightActiveRing: 'bg-emerald-50 ring-1 ring-emerald-300 rounded-lg',
  },
};

export const PageHeader: React.FC<PageHeaderProps> = ({
  id,
  eyebrow,
  title,
  accent,
  isDarkMode = true,
  stats,
  statsClassName,
  rightExtra,
  rightExtraTrailing,
  subBar,
  children,
  className = '',
}) => {
  const theme = ACCENT_THEMES[accent];
  const hasStats = Boolean(stats && stats.length > 0);
  const hasRight = hasStats || Boolean(rightExtra) || Boolean(rightExtraTrailing);

  return (
    <section
      id={id}
      className={`p-5 sm:px-6 sm:py-5 rounded-2xl border shadow-[0_4px_24px_rgba(0,0,0,0.5)] transition-colors ${
        isDarkMode ? theme.darkSection : theme.lightSection
      } ${className}`}
    >
      <div className="flex flex-col xl:flex-row xl:flex-wrap xl:items-center xl:justify-between gap-x-5 gap-y-4">
        {/* Left Side: Crisp 2-Line Tight Header */}
        <div className="space-y-1 shrink-0 min-w-0">
          <div
            className={`text-[11px] font-bold uppercase tracking-[0.14em] sm:whitespace-nowrap ${
              isDarkMode ? theme.darkEyebrow : theme.lightEyebrow
            }`}
          >
            {eyebrow}
          </div>
          <h1
            className={`font-display text-xl sm:text-[22px] font-bold uppercase tracking-[0.03em] leading-tight sm:whitespace-nowrap ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}
          >
            {title}
          </h1>
        </div>

        {/* Right Side: Responsive Unboxed Stat Columns + Optional Controls */}
        {hasRight && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center xl:justify-end gap-4 sm:gap-5 max-w-full xl:shrink-0">
            {hasStats && stats && (
              <div
                className={`grid grid-cols-2 gap-x-6 gap-y-3 xl:flex xl:items-center xl:divide-x font-sans tabular-nums ${
                  isDarkMode ? 'xl:divide-white/10' : 'xl:divide-slate-200'
                } ${statsClassName || ''}`}
              >
                {stats.map((stat, idx) => {
                  const colClass = `min-w-0 xl:px-3.5 2xl:px-6 first:xl:pl-0 last:xl:pr-0 whitespace-nowrap`;
                  const labelClass =
                    stat.labelClassName ||
                    `text-[11px] font-sans font-semibold ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`;
                  const valueClass =
                    stat.valueClassName ||
                    `text-sm font-bold mt-0.5 whitespace-nowrap ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`;
                  const subValueClass =
                    stat.subValueClassName ||
                    `text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`;

                  const inner = (
                    <>
                      <div className={labelClass}>{stat.label}</div>
                      <div className={valueClass}>
                        {stat.value}
                        {stat.subValue !== undefined && stat.subValue !== null && (
                          <>
                            {' '}
                            <span className={subValueClass}>{stat.subValue}</span>
                          </>
                        )}
                      </div>
                    </>
                  );

                  if (stat.onClick) {
                    return (
                      <div key={stat.id || stat.label || idx} className={colClass}>
                        <button
                          id={stat.id}
                          type="button"
                          onClick={stat.onClick}
                          aria-pressed={stat.isActive}
                          title={stat.title}
                          className={`text-left transition-colors cursor-pointer px-2 py-1 -mx-2 -my-1 rounded-lg ${
                            stat.isActive
                              ? isDarkMode
                                ? theme.darkActiveRing
                                : theme.lightActiveRing
                              : isDarkMode
                              ? 'hover:bg-white/5'
                              : 'hover:bg-slate-100'
                          }`}
                        >
                          {inner}
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div key={stat.id || stat.label || idx} id={stat.id} className={colClass} title={stat.title}>
                      {inner}
                    </div>
                  );
                })}
              </div>
            )}

            {rightExtra && <div className="shrink-0">{rightExtra}</div>}
            {rightExtraTrailing}
          </div>
        )}
      </div>

      {subBar && <div className="mt-4">{subBar}</div>}

      {children && (
        <div
          className={`mt-4 pt-4 border-t ${
            isDarkMode ? 'border-[rgba(148,197,233,0.16)]' : 'border-slate-200'
          }`}
        >
          {children}
        </div>
      )}
    </section>
  );
};
