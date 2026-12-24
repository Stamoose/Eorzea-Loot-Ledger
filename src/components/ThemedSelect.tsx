import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export type ThemedSelectAccentColor =
  | 'blue'
  | 'purple'
  | 'rose'
  | 'orange'
  | 'emerald'
  | 'amber'
  | 'teal'
  | 'indigo'
  | 'lime'
  | 'pink';

export type ThemedSelectGroupHeaderTone =
  | 'rose'
  | 'amber'
  | 'emerald'
  | 'blue'
  | 'teal'
  | 'violet'
  | 'indigo'
  | 'orange'
  | 'slate';

export interface ThemedSelectOption {
  value: string;
  label: string;
  subLabel?: string;
  disabled?: boolean;
}

export interface ThemedSelectGroup {
  label: string;
  tone?: ThemedSelectGroupHeaderTone;
  badgeText?: string;
  options: ThemedSelectOption[];
}

export interface ThemedSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options?: ThemedSelectOption[];
  groups?: ThemedSelectGroup[];
  placeholder?: string;
  accentColor?: ThemedSelectAccentColor;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  disabled?: boolean;
  isDarkMode?: boolean;
}

interface AccentThemeClasses {
  focusBorder: string;
  openBorder: string;
  chevronActive: string;
  selectedOption: string;
  selectedCheck: string;
  menuFocusRing: string;
}

const ACCENT_STYLES: Record<ThemedSelectAccentColor, AccentThemeClasses> = {
  blue: {
    focusBorder: 'focus-visible:border-sky-400/75 focus-visible:ring-1 focus-visible:ring-sky-400/35',
    openBorder: 'border-sky-400/75 ring-1 ring-sky-400/30',
    chevronActive: 'text-sky-400',
    selectedOption: 'bg-sky-500/18 text-sky-200 font-semibold',
    selectedCheck: 'text-sky-400',
    menuFocusRing: 'border-sky-500/35',
  },
  purple: {
    focusBorder: 'focus-visible:border-purple-400/75 focus-visible:ring-1 focus-visible:ring-purple-400/35',
    openBorder: 'border-purple-400/75 ring-1 ring-purple-400/30',
    chevronActive: 'text-purple-400',
    selectedOption: 'bg-purple-500/18 text-purple-200 font-semibold',
    selectedCheck: 'text-purple-400',
    menuFocusRing: 'border-purple-500/35',
  },
  rose: {
    focusBorder: 'focus-visible:border-rose-400/75 focus-visible:ring-1 focus-visible:ring-rose-400/35',
    openBorder: 'border-rose-400/75 ring-1 ring-rose-400/30',
    chevronActive: 'text-rose-400',
    selectedOption: 'bg-rose-500/18 text-rose-200 font-semibold',
    selectedCheck: 'text-rose-400',
    menuFocusRing: 'border-rose-500/35',
  },
  orange: {
    focusBorder: 'focus-visible:border-orange-400/75 focus-visible:ring-1 focus-visible:ring-orange-400/35',
    openBorder: 'border-orange-500/70 ring-1 ring-orange-500/30',
    chevronActive: 'text-orange-400',
    selectedOption: 'bg-orange-500/20 text-orange-200 font-semibold',
    selectedCheck: 'text-orange-400',
    menuFocusRing: 'border-orange-500/35',
  },
  emerald: {
    focusBorder: 'focus-visible:border-emerald-400/75 focus-visible:ring-1 focus-visible:ring-emerald-400/35',
    openBorder: 'border-emerald-400/75 ring-1 ring-emerald-400/30',
    chevronActive: 'text-emerald-400',
    selectedOption: 'bg-emerald-500/18 text-emerald-200 font-semibold',
    selectedCheck: 'text-emerald-400',
    menuFocusRing: 'border-emerald-500/35',
  },
  amber: {
    focusBorder: 'focus-visible:border-amber-400/75 focus-visible:ring-1 focus-visible:ring-amber-400/35',
    openBorder: 'border-amber-400/75 ring-1 ring-amber-400/30',
    chevronActive: 'text-amber-400',
    selectedOption: 'bg-amber-500/18 text-amber-200 font-semibold',
    selectedCheck: 'text-amber-400',
    menuFocusRing: 'border-amber-500/35',
  },
  teal: {
    focusBorder: 'focus-visible:border-teal-400/75 focus-visible:ring-1 focus-visible:ring-teal-400/35',
    openBorder: 'border-teal-400/75 ring-1 ring-teal-400/30',
    chevronActive: 'text-teal-400',
    selectedOption: 'bg-teal-500/18 text-teal-200 font-semibold',
    selectedCheck: 'text-teal-400',
    menuFocusRing: 'border-teal-500/35',
  },
  indigo: {
    focusBorder: 'focus-visible:border-indigo-400/75 focus-visible:ring-1 focus-visible:ring-indigo-400/35',
    openBorder: 'border-indigo-400/75 ring-1 ring-indigo-400/30',
    chevronActive: 'text-indigo-400',
    selectedOption: 'bg-indigo-500/18 text-indigo-200 font-semibold',
    selectedCheck: 'text-indigo-400',
    menuFocusRing: 'border-indigo-500/35',
  },
  lime: {
    focusBorder: 'focus-visible:border-lime-400/75 focus-visible:ring-1 focus-visible:ring-lime-400/35',
    openBorder: 'border-lime-500/70 ring-1 ring-lime-500/30',
    chevronActive: 'text-lime-400',
    selectedOption: 'bg-lime-500/20 text-lime-200 font-semibold',
    selectedCheck: 'text-lime-400',
    menuFocusRing: 'border-lime-500/35',
  },
  pink: {
    focusBorder: 'focus-visible:border-pink-400/75 focus-visible:ring-1 focus-visible:ring-pink-400/35',
    openBorder: 'border-pink-400/75 ring-1 ring-pink-400/30',
    chevronActive: 'text-pink-400',
    selectedOption: 'bg-pink-500/18 text-pink-200 font-semibold',
    selectedCheck: 'text-pink-400',
    menuFocusRing: 'border-pink-500/35',
  },
};

const GROUP_HEADER_TONE_STYLES: Record<
  ThemedSelectGroupHeaderTone,
  { row: string; dot: string; badge: string }
> = {
  rose: {
    row: 'bg-rose-950/50 text-rose-300 border-y border-rose-500/25',
    dot: 'bg-rose-400',
    badge: 'text-rose-300/80',
  },
  amber: {
    row: 'bg-amber-950/45 text-amber-300 border-y border-amber-500/25',
    dot: 'bg-amber-400',
    badge: 'text-amber-300/80',
  },
  emerald: {
    row: 'bg-emerald-950/45 text-emerald-300 border-y border-emerald-500/25',
    dot: 'bg-emerald-400',
    badge: 'text-emerald-300/80',
  },
  blue: {
    row: 'bg-sky-950/50 text-sky-300 border-y border-sky-500/25',
    dot: 'bg-sky-400',
    badge: 'text-sky-300/80',
  },
  teal: {
    row: 'bg-teal-950/45 text-teal-300 border-y border-teal-500/25',
    dot: 'bg-teal-400',
    badge: 'text-teal-300/80',
  },
  violet: {
    row: 'bg-violet-950/50 text-violet-300 border-y border-violet-500/25',
    dot: 'bg-violet-400',
    badge: 'text-violet-300/80',
  },
  indigo: {
    row: 'bg-indigo-950/50 text-indigo-300 border-y border-indigo-500/25',
    dot: 'bg-indigo-400',
    badge: 'text-indigo-300/80',
  },
  orange: {
    row: 'bg-orange-950/50 text-orange-300 border-y border-orange-500/25',
    dot: 'bg-orange-400',
    badge: 'text-orange-300/80',
  },
  slate: {
    row: 'bg-slate-900/80 text-slate-300 border-y border-slate-700/50',
    dot: 'bg-slate-400',
    badge: 'text-slate-400',
  },
};

interface PopoverCoords {
  top?: number;
  bottom?: number;
  left: number;
  minWidth: number;
  maxWidth: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

export const ThemedSelect: React.FC<ThemedSelectProps> = ({
  id,
  ariaLabel,
  value,
  onChange,
  options = [],
  groups = [],
  placeholder = 'Select...',
  accentColor = 'blue',
  className = '',
  triggerClassName = '',
  menuClassName = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const accent = ACCENT_STYLES[accentColor] || ACCENT_STYLES.blue;

  // Flatten all selectable options in render order for keyboard nav & label lookup
  const flatOptions = useMemo(() => {
    const list: ThemedSelectOption[] = [...options];
    for (const group of groups) {
      list.push(...group.options);
    }
    return list;
  }, [options, groups]);

  const selectedOption = useMemo(
    () => flatOptions.find((opt) => opt.value === value) || null,
    [flatOptions, value]
  );

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === 'undefined') return;

    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const edgeMargin = 8;
    const gap = 6;

    const maxWidth = Math.max(180, Math.min(360, viewportW - edgeMargin * 2));
    const minWidth = Math.min(Math.max(rect.width, 190), maxWidth);

    // Prevent horizontal right-edge overflow
    let left = rect.left;
    const estimatedWidth = Math.max(minWidth, rect.width);
    if (left + estimatedWidth > viewportW - edgeMargin) {
      left = Math.max(edgeMargin, viewportW - estimatedWidth - edgeMargin);
    }
    if (left < edgeMargin) {
      left = edgeMargin;
    }

    const spaceBelow = viewportH - rect.bottom - gap - edgeMargin;
    const spaceAbove = rect.top - gap - edgeMargin;
    const placeTop = spaceBelow < 210 && spaceAbove > spaceBelow;
    const availableHeight = placeTop ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(140, Math.min(340, availableHeight));

    setCoords({
      top: placeTop ? undefined : Math.round(rect.bottom + gap),
      bottom: placeTop ? Math.round(viewportH - rect.top + gap) : undefined,
      left: Math.round(left),
      minWidth: Math.round(minWidth),
      maxWidth: Math.round(maxWidth),
      maxHeight: Math.round(maxHeight),
      placement: placeTop ? 'top' : 'bottom',
    });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) {
      setCoords(null);
      return;
    }
    updatePopoverPosition();
  }, [isOpen, updatePopoverPosition, flatOptions.length]);

  // Reposition on viewport resize, and dismiss immediately on page/ancestor scroll (allow inner menu scroll)
  useEffect(() => {
    if (!isOpen) return;

    const handleResize = () => updatePopoverPosition();
    const handleScroll = (e: Event) => {
      if (
        menuRef.current &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, [isOpen, updatePopoverPosition]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isOpen]);

  // Global Escape handler while open (stopPropagation so enclosing modals stay open)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen]);

  // Scroll highlighted/selected option into view on open or keyboard move
  useEffect(() => {
    if (!isOpen || highlightedIndex < 0) return;
    const el = optionRefs.current[highlightedIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, highlightedIndex]);

  const openMenu = useCallback(() => {
    if (disabled) return;
    const selectedIdx = flatOptions.findIndex((o) => o.value === value && !o.disabled);
    const firstEnabled = flatOptions.findIndex((o) => !o.disabled);
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : firstEnabled);
    setIsOpen(true);
  }, [disabled, flatOptions, value]);

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const handleSelectOption = useCallback(
    (opt: ThemedSelectOption) => {
      if (opt.disabled) return;
      onChange(opt.value);
      closeMenu(true);
    },
    [onChange, closeMenu]
  );

  const moveHighlight = useCallback(
    (delta: 1 | -1) => {
      if (flatOptions.length === 0) return;
      let next = highlightedIndex;
      for (let step = 0; step < flatOptions.length; step++) {
        next = (next + delta + flatOptions.length) % flatOptions.length;
        if (!flatOptions[next].disabled) {
          setHighlightedIndex(next);
          return;
        }
      }
    },
    [flatOptions, highlightedIndex]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveHighlight(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveHighlight(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      const first = flatOptions.findIndex((o) => !o.disabled);
      if (first >= 0) setHighlightedIndex(first);
    } else if (e.key === 'End') {
      e.preventDefault();
      for (let i = flatOptions.length - 1; i >= 0; i--) {
        if (!flatOptions[i].disabled) {
          setHighlightedIndex(i);
          break;
        }
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (highlightedIndex >= 0 && flatOptions[highlightedIndex]) {
        handleSelectOption(flatOptions[highlightedIndex]);
      }
    } else if (e.key === 'Tab') {
      setIsOpen(false);
    }
  };

  let runningOptionIndex = -1;

  const renderOptionRow = (opt: ThemedSelectOption) => {
    runningOptionIndex += 1;
    const optIndex = runningOptionIndex;
    const isSelected = opt.value === value;
    const isHighlighted = optIndex === highlightedIndex;

    return (
      <button
        key={`${opt.value}::${optIndex}`}
        ref={(el) => {
          optionRefs.current[optIndex] = el;
        }}
        type="button"
        role="option"
        aria-selected={isSelected}
        disabled={opt.disabled}
        onMouseEnter={() => {
          if (!opt.disabled) setHighlightedIndex(optIndex);
        }}
        onClick={() => handleSelectOption(opt)}
        className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
          isSelected
            ? accent.selectedOption
            : isHighlighted
            ? 'bg-slate-800/80 text-slate-100'
            : 'text-slate-300 hover:bg-slate-800/65 hover:text-white'
        }`}
      >
        <span className="truncate flex-1">{opt.label}</span>
        <span className="flex items-center gap-1.5 shrink-0">
          {opt.subLabel && (
            <span className="text-[10px] font-mono tabular-nums text-slate-400">
              {opt.subLabel}
            </span>
          )}
          {isSelected && <Check className={`w-3.5 h-3.5 shrink-0 ${accent.selectedCheck}`} />}
        </span>
      </button>
    );
  };

  return (
    <div className={`relative inline-block min-w-0 ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        disabled={disabled}
        onClick={() => {
          if (isOpen) {
            closeMenu(false);
          } else {
            openMenu();
          }
        }}
        onKeyDown={handleKeyDown}
        className={`w-full inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#101C28] border text-slate-200 transition-colors cursor-pointer outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
          isOpen
            ? accent.openBorder
            : `border-[rgba(148,197,233,0.22)] hover:border-[rgba(148,197,233,0.42)] ${accent.focusBorder}`
        } ${triggerClassName}`}
      >
        <span className="truncate text-left">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            isOpen ? `rotate-180 ${accent.chevronActive}` : 'text-slate-400'
          }`}
        />
      </button>

      {isOpen &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            onKeyDown={handleKeyDown}
            style={{
              position: 'fixed',
              top: coords.top !== undefined ? `${coords.top}px` : undefined,
              bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
              left: `${coords.left}px`,
              minWidth: `${coords.minWidth}px`,
              maxWidth: `${coords.maxWidth}px`,
            }}
            className={`z-[110] rounded-xl bg-[#12202E] border border-[rgba(148,197,233,0.26)] shadow-[0_18px_48px_rgba(0,0,0,0.72)] overflow-hidden ${accent.menuFocusRing} ${menuClassName}`}
          >
            <div
              ref={scrollContainerRef}
              style={{ maxHeight: `${coords.maxHeight}px` }}
              className="overflow-y-auto py-1 themed-select-scroll"
            >
              {options.length > 0 && (
                <div className="py-0.5">{options.map((opt) => renderOptionRow(opt))}</div>
              )}

              {groups.map((group, gIdx) => {
                if (!group.options || group.options.length === 0) return null;
                const tone = group.tone ? GROUP_HEADER_TONE_STYLES[group.tone] : null;
                return (
                  <div
                    key={`${group.label}::${gIdx}`}
                    role="group"
                    aria-label={group.label}
                    className={gIdx > 0 || options.length > 0 ? 'mt-1' : ''}
                  >
                    <div
                      className={`px-3 py-1.5 text-[11px] font-bold tracking-wide flex items-center justify-between gap-2 select-none ${
                        tone
                          ? tone.row
                          : 'bg-[#101C28] text-slate-400 border-y border-[rgba(148,197,233,0.16)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {tone && (
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${tone.dot}`} />
                        )}
                        <span className="truncate">{group.label}</span>
                      </span>
                      {group.badgeText && (
                        <span
                          className={`text-[10px] font-mono tabular-nums shrink-0 ${
                            tone ? tone.badge : 'text-slate-500'
                          }`}
                        >
                          {group.badgeText}
                        </span>
                      )}
                    </div>
                    <div className="py-0.5">{group.options.map((opt) => renderOptionRow(opt))}</div>
                  </div>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
