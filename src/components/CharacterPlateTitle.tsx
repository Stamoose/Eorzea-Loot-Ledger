import React, { useEffect, useId, useRef, useState } from 'react';
import { SlidersHorizontal, Check } from 'lucide-react';
import { safeGetItem, safeSetItem } from '../services/storageService';

export type PlateHeaderDisplayMode = 'title' | 'free_company' | 'both' | 'none';
export type PlateTitlePlacementMode = 'auto' | 'prefix' | 'suffix';

interface PlateHeaderDisplayPrefs {
  mode: PlateHeaderDisplayMode;
  placement: PlateTitlePlacementMode;
}

const PLATE_HEADER_PREFS_STORAGE_KEY = 'ffxiv_plate_header_display_prefs_v1';

function loadPlateHeaderPrefs(): PlateHeaderDisplayPrefs {
  try {
    const raw = safeGetItem(PLATE_HEADER_PREFS_STORAGE_KEY);
    if (!raw) return { mode: 'title', placement: 'auto' };
    const parsed = JSON.parse(raw);
    const mode: PlateHeaderDisplayMode =
      parsed?.mode === 'title' ||
      parsed?.mode === 'free_company' ||
      parsed?.mode === 'both' ||
      parsed?.mode === 'none'
        ? parsed.mode
        : 'title';
    const placement: PlateTitlePlacementMode =
      parsed?.placement === 'auto' || parsed?.placement === 'prefix' || parsed?.placement === 'suffix'
        ? parsed.placement
        : 'auto';
    return { mode, placement };
  } catch {
    return { mode: 'title', placement: 'auto' };
  }
}

function savePlateHeaderPrefs(prefs: PlateHeaderDisplayPrefs): void {
  try {
    safeSetItem(PLATE_HEADER_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota/availability errors
  }
}

interface CharacterPlateTitleProps {
  name: string;
  equippedTitle?: string;
  equippedTitleIsPrefix?: boolean;
  freeCompany?: string;
  companyTag?: string;
  jobLine?: React.ReactNode;
  avgItemLevel?: number | string;
  serverLine?: React.ReactNode;
}

/**
 * Clean Adventurer Plate Header:
 * - Uppercase metallic silver-white Cinzel character name (no side swash ornaments).
 * - Supports Title | Free Company | Both | None display modes persisted in localStorage
 *   via a subtle hover gear/tag trigger with a compact dark-glass popover.
 * - Supports Prefix (above name) and Suffix (below name) placement for equipped titles
 *   in italic gold Cormorant Garamond 600, plus clean FC rendering in subtitle row when Both.
 */
export const CharacterPlateTitle: React.FC<CharacterPlateTitleProps> = React.memo(
  ({
    name,
    equippedTitle,
    equippedTitleIsPrefix,
    freeCompany,
    companyTag,
    jobLine,
    avgItemLevel,
    serverLine,
  }) => {
    const uid = useId().replace(/:/g, '');
    const filigreeLeftId = `cpt-fil-l-${uid}`;
    const filigreeRightId = `cpt-fil-r-${uid}`;

    const [prefs, setPrefs] = useState<PlateHeaderDisplayPrefs>(() => loadPlateHeaderPrefs());
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuContainerRef = useRef<HTMLDivElement | null>(null);

    const updatePrefs = (updater: (prev: PlateHeaderDisplayPrefs) => PlateHeaderDisplayPrefs) => {
      setPrefs((prev) => {
        const next = updater(prev);
        savePlateHeaderPrefs(next);
        return next;
      });
    };

    useEffect(() => {
      if (!isMenuOpen) return;
      const handlePointerDown = (event: MouseEvent) => {
        if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
          setIsMenuOpen(false);
        }
      };
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setIsMenuOpen(false);
        }
      };
      document.addEventListener('mousedown', handlePointerDown);
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('mousedown', handlePointerDown);
        document.removeEventListener('keydown', handleKeyDown);
      };
    }, [isMenuOpen]);

    const cleanTitle = (equippedTitle || '').trim();
    const cleanFc = (freeCompany || companyTag || '').trim();

    // Auto placement uses authentic title catalog / Lodestone Top metadata with clean English fallback
    const autoIsPrefix =
      typeof equippedTitleIsPrefix === 'boolean'
        ? equippedTitleIsPrefix
        : cleanTitle
        ? !/^(of|the|from|in|by)\b/i.test(cleanTitle)
        : true;

    const resolvedTitleIsPrefix =
      prefs.placement === 'prefix'
        ? true
        : prefs.placement === 'suffix'
        ? false
        : autoIsPrefix;

    const showTitleAbove =
      (prefs.mode === 'title' || prefs.mode === 'both') && Boolean(cleanTitle) && resolvedTitleIsPrefix;
    const showTitleBelow =
      (prefs.mode === 'title' || prefs.mode === 'both') && Boolean(cleanTitle) && !resolvedTitleIsPrefix;
    const showFcAbove = prefs.mode === 'free_company' && Boolean(cleanFc);
    const showFcInSubtitle = prefs.mode === 'both' && Boolean(cleanFc);

    const aboveGoldLabel = showTitleAbove ? cleanTitle : showFcAbove ? cleanFc : '';

    return (
      <div
        data-plate-title-controls="true"
        className="group/plate relative w-full max-w-5xl flex flex-col items-center text-center pt-0.5 pb-1.5 select-none"
      >
        {/* Subtle Hover Display-Mode & Title Placement Control */}
        <div
          ref={menuContainerRef}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-0 right-1 sm:right-4 z-40"
        >
          <button
            id="plate-title-display-btn"
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            title="Configure Title, Free Company & Prefix/Suffix display"
            aria-label="Configure header title display"
            aria-expanded={isMenuOpen}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-medium transition-all cursor-pointer backdrop-blur-md ${
              isMenuOpen
                ? 'opacity-100 bg-[#121E33]/95 border-[#C8A96E]/80 text-[#FDE68A] shadow-[0_0_12px_rgba(200,169,110,0.28)]'
                : 'opacity-70 sm:opacity-0 sm:group-hover/plate:opacity-100 focus:opacity-100 bg-[#0D1626]/85 border-cyan-400/30 text-slate-300 hover:text-cyan-200 hover:border-cyan-300/65'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" />
            <span className="hidden sm:inline">Display</span>
          </button>

          {isMenuOpen && (
            <div
              id="plate-title-display-popover"
              role="dialog"
              aria-label="Header Title & Free Company Display"
              className="absolute right-0 mt-1.5 w-64 rounded-lg border border-[#C8A96E]/65 bg-[#0A111F]/95 backdrop-blur-xl p-3 text-left shadow-[0_14px_36px_rgba(0,0,0,0.88),inset_0_0_0_1px_rgba(34,211,238,0.18)] z-50 space-y-2.5"
            >
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#E6CE9A] mb-1.5">
                  Header Tag Display
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'title', label: 'Title' },
                      { id: 'free_company', label: 'Free Company' },
                      { id: 'both', label: 'Both' },
                      { id: 'none', label: 'None' },
                    ] as const
                  ).map((opt) => {
                    const active = prefs.mode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updatePrefs((prev) => ({ ...prev, mode: opt.id }))}
                        className={`flex items-center justify-between px-2 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/20 border-cyan-400/65 text-cyan-100'
                            : 'bg-[#0E182B]/80 border-slate-700/70 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {active && <Check className="w-3 h-3 text-cyan-300 shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(prefs.mode === 'title' || prefs.mode === 'both') && (
                <div className="pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                      Title Placement
                    </span>
                    <span className="text-[10px] text-cyan-300/85 font-mono">
                      {autoIsPrefix ? 'Auto: Prefix' : 'Auto: Suffix'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'prefix', label: 'Prefix' },
                        { id: 'suffix', label: 'Suffix' },
                      ] as const
                    ).map((opt) => {
                      const active = prefs.placement === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePrefs((prev) => ({ ...prev, placement: opt.id }))}
                          className={`px-2 py-1 rounded text-[11px] font-medium border text-center transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-500/20 border-[#C8A96E]/75 text-[#FDE68A]'
                              : 'bg-[#0E182B]/80 border-slate-700/70 text-slate-300 hover:border-slate-500 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {((prefs.mode === 'title' && !cleanTitle) ||
                (prefs.mode === 'free_company' && !cleanFc)) && (
                <p className="text-[10px] text-slate-400 leading-snug pt-0.5">
                  {prefs.mode === 'title'
                    ? 'No equipped title synced yet for this character.'
                    : 'No Free Company synced yet for this character.'}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Prefix Title or Standalone Free Company Above Character Name */}
        {aboveGoldLabel && (
          <div className="font-swash italic font-semibold text-base sm:text-[18px] tracking-[0.14em] bg-gradient-to-b from-[#FEF08A] via-[#E5C358] to-[#B48A1E] bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(212,175,55,0.4)] leading-none mb-0.5 max-w-full truncate px-2">
            «{aboveGoldLabel.toUpperCase()}»
          </div>
        )}

        {/* Clean Uppercase Metallic Silver Cinzel Character Name (Zero Side Ornaments) */}
        <h1
          className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-[0.09em] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent drop-shadow-[0_3px_10px_rgba(0,0,0,0.88)] leading-tight truncate max-w-full px-2"
          style={{
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.55)',
          }}
        >
          {name}
        </h1>

        {/* Suffix Title Below Character Name & Above Subtitle Row */}
        {showTitleBelow && (
          <div className="font-swash italic font-semibold text-base sm:text-[18px] tracking-[0.14em] bg-gradient-to-b from-[#FEF08A] via-[#E5C358] to-[#B48A1E] bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(212,175,55,0.4)] leading-none mt-0.5 max-w-full truncate px-2">
            «{cleanTitle.toUpperCase()}»
          </div>
        )}

        {/* Job • Avg iLvl • [Free Company] • Server Line */}
        {(jobLine || avgItemLevel !== undefined || showFcInSubtitle || serverLine) && (
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 mt-1 text-xs">
            {jobLine && <span className="text-cyan-300 font-semibold">{jobLine}</span>}
            {jobLine && avgItemLevel !== undefined && (
              <span className="text-slate-500" aria-hidden="true">•</span>
            )}
            {avgItemLevel !== undefined && (
              <span className="text-slate-200 font-semibold font-sans tabular-nums">
                Avg iLvl {avgItemLevel}
              </span>
            )}
            {showFcInSubtitle && (
              <>
                <span className="text-slate-500" aria-hidden="true">•</span>
                <span className="text-[#E6CE9A] font-medium">«{cleanFc}»</span>
              </>
            )}
            {serverLine && (
              <>
                <span className="text-slate-500" aria-hidden="true">•</span>
                <span className="text-[#E2C275]/95 font-medium">{serverLine}</span>
              </>
            )}
          </div>
        )}

        {/* Symmetrical Gold-and-Silver Filigree Divider SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 18"
          fill="none"
          className="w-[260px] sm:w-[390px] h-[16px] mt-1.5 pointer-events-none"
        >
          <defs>
            <linearGradient id={filigreeLeftId} x1="0" y1="9" x2="188" y2="9" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0" />
              <stop offset="55%" stopColor="#CBD5E1" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id={filigreeRightId} x1="420" y1="9" x2="232" y2="9" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0" />
              <stop offset="55%" stopColor="#CBD5E1" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.92" />
            </linearGradient>
          </defs>
          <line x1="8" y1="9" x2="192" y2="9" stroke={`url(#${filigreeLeftId})`} strokeWidth="1" />
          <line x1="228" y1="9" x2="412" y2="9" stroke={`url(#${filigreeRightId})`} strokeWidth="1" />
          <path d="M188 9 L197 5.5 L202 9 L197 12.5 Z" stroke="#D4AF37" strokeWidth="0.9" fill="#080D17" />
          <path d="M232 9 L223 5.5 L218 9 L223 12.5 Z" stroke="#D4AF37" strokeWidth="0.9" fill="#080D17" />
          <polygon points="210,2.5 216.5,9 210,15.5 203.5,9" fill="#E5C358" fillOpacity="0.22" stroke="#FDE68A" strokeWidth="1.1" />
          <polygon points="210,6 213,9 210,12 207,9" fill="#FDE68A" />
        </svg>
      </div>
    );
  }
);

CharacterPlateTitle.displayName = 'CharacterPlateTitle';
