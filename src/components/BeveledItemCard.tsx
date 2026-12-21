import React from 'react';
import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import { FFXIVClassification } from '../utils/itemClassificationHelper';

export type BeveledCardTone = 'emerald' | 'cyan' | 'prestige' | 'gold' | 'slate';

interface TonePalette {
  // Crisp, solid, uniform border strokes (no gradient)
  outerColor: string;
  innerColor: string;
  // Uniform semi-transparent card tint & perimeter glow
  tintClassDark: string;
  tintClassLight: string;
  perimeterGlowDark: string;
  perimeterGlowLight: string;
  // Single-frame 2.5px rounded-xl icon socket styling (no black inner moat or double bezel)
  socketBgDark: string;
  socketBgLight: string;
  socketBorderDark: string;
  socketBorderLight: string;
  socketShadowDark: string;
  socketShadowLight: string;
}

const TONE_PALETTES: Record<BeveledCardTone, TonePalette> = {
  emerald: {
    outerColor: '#10B981',
    innerColor: 'rgba(16, 185, 129, 0.45)',
    tintClassDark: 'bg-emerald-500/[0.13] hover:bg-emerald-500/[0.18]',
    tintClassLight: 'bg-emerald-50/90 hover:bg-emerald-50',
    perimeterGlowDark:
      '0 0 18px rgba(16, 185, 129, 0.16), 0 4px 14px rgba(7, 15, 24, 0.32)',
    perimeterGlowLight: '0 2px 10px rgba(16, 185, 129, 0.12)',
    socketBgDark: '#0F1B26',
    socketBgLight: '#ECFDF5',
    socketBorderDark: '#10B981',
    socketBorderLight: '#059669',
    socketShadowDark: '0 0 12px rgba(16, 185, 129, 0.38)',
    socketShadowLight: '0 2px 8px rgba(5, 150, 105, 0.18)',
  },
  cyan: {
    outerColor: '#38BDF8',
    innerColor: 'rgba(56, 189, 248, 0.45)',
    tintClassDark: 'bg-sky-400/[0.13] hover:bg-sky-400/[0.18]',
    tintClassLight: 'bg-sky-50/90 hover:bg-sky-50',
    perimeterGlowDark:
      '0 0 18px rgba(56, 189, 248, 0.16), 0 4px 14px rgba(7, 15, 24, 0.32)',
    perimeterGlowLight: '0 2px 10px rgba(14, 165, 233, 0.12)',
    socketBgDark: '#0F1B26',
    socketBgLight: '#F0F9FF',
    socketBorderDark: '#38BDF8',
    socketBorderLight: '#0284C7',
    socketShadowDark: '0 0 12px rgba(56, 189, 248, 0.38)',
    socketShadowLight: '0 2px 8px rgba(14, 165, 233, 0.18)',
  },
  prestige: {
    // Solid Allagan Gold outer double-line border
    outerColor: '#D4AF37',
    innerColor: 'rgba(212, 175, 55, 0.48)',
    // Uniform translucent Royal Purple card tint
    tintClassDark: 'bg-purple-500/[0.15] hover:bg-purple-500/[0.20]',
    tintClassLight: 'bg-purple-50/90 hover:bg-purple-50',
    perimeterGlowDark:
      '0 0 20px rgba(212, 175, 55, 0.18), 0 0 14px rgba(168, 85, 247, 0.14), 0 4px 14px rgba(7, 15, 24, 0.35)',
    perimeterGlowLight: '0 2px 12px rgba(217, 119, 6, 0.16)',
    // Clean single-frame Royal Purple icon border
    socketBgDark: '#161428',
    socketBgLight: '#FAF5FF',
    socketBorderDark: '#A855F7',
    socketBorderLight: '#9333EA',
    socketShadowDark: '0 0 14px rgba(168, 85, 247, 0.46)',
    socketShadowLight: '0 2px 8px rgba(147, 51, 234, 0.18)',
  },
  gold: {
    // Solid Allagan Gold outer double-line border
    outerColor: '#D4AF37',
    innerColor: 'rgba(212, 175, 55, 0.45)',
    // Warm translucent amber wash
    tintClassDark: 'bg-amber-500/[0.11] hover:bg-amber-500/[0.16]',
    tintClassLight: 'bg-amber-50/90 hover:bg-amber-50',
    perimeterGlowDark:
      '0 0 18px rgba(212, 175, 55, 0.16), 0 4px 14px rgba(7, 15, 24, 0.34)',
    perimeterGlowLight: '0 2px 10px rgba(217, 119, 6, 0.14)',
    // Clean single-frame Allagan Gold icon border
    socketBgDark: '#161922',
    socketBgLight: '#FFFBEB',
    socketBorderDark: '#D4AF37',
    socketBorderLight: '#D97706',
    socketShadowDark: '0 0 12px rgba(212, 175, 55, 0.38)',
    socketShadowLight: '0 2px 8px rgba(217, 119, 6, 0.18)',
  },
  slate: {
    outerColor: '#64748B',
    innerColor: 'rgba(100, 116, 139, 0.40)',
    tintClassDark: 'bg-slate-400/[0.08] hover:bg-slate-400/[0.12]',
    tintClassLight: 'bg-slate-100/80 hover:bg-slate-100',
    perimeterGlowDark: '0 4px 14px rgba(7, 15, 24, 0.28)',
    perimeterGlowLight: '0 1px 6px rgba(100, 116, 139, 0.1)',
    socketBgDark: '#0F1B26',
    socketBgLight: '#F8FAFC',
    socketBorderDark: '#64748B',
    socketBorderLight: '#64748B',
    socketShadowDark: '0 0 8px rgba(100, 116, 139, 0.24)',
    socketShadowLight: '0 2px 6px rgba(100, 116, 139, 0.14)',
  },
};

export function resolveItemBeveledTone(
  item: Pick<FFXIVItem, 'name' | 'itemLevel' | 'rarity'>,
  isHQ: boolean,
  classification: FFXIVClassification,
  rarityTier: string
): BeveledCardTone {
  const name = item.name || '';
  const nameLower = name.trim().toLowerCase();
  const sourceBadge = classification.sourceBadge || '';
  const isGear = classification.authenticCategory === 'Gear & Glamour';

  const isBozjanArmor =
    sourceBadge === 'Bozjan Armor' ||
    /bozja/i.test(sourceBadge) ||
    (isGear && /\b(bozjan|law's order|laws' order|blade's)\b/i.test(nameLower));

  const isEurekaArmor =
    isGear &&
    /\b(anemos|elemental|physeos|kirin's osode|vermilion cloak)\b/i.test(nameLower);

  const isFieldOpsSpecialArmor =
    isGear && /\b(arcanaut's|arcanaut)\b/i.test(nameLower);

  const isActualRelicWeaponOrTool = Boolean(
    classification.relicInfo || classification.relicToolInfo
  );
  const isUltimateTotem =
    /\b(dreadwyrm totem|ultima totem|alexander totem|gilded alexander totem|dragonsong totem|omega totem|oracle totem|fru totem)\b/i.test(
      nameLower
    );
  const isUltimateGear =
    isGear &&
    !isBozjanArmor &&
    !isEurekaArmor &&
    (/\bultimate\b/i.test(nameLower) ||
      /\(ultimate\)/i.test(nameLower) ||
      (item.itemLevel === 375 && /\bultima$/i.test(nameLower)) ||
      (item.itemLevel === 605 && /\bof the heavens\b/i.test(nameLower)) ||
      /ultimate/i.test(sourceBadge));

  if (isActualRelicWeaponOrTool || isUltimateTotem || isUltimateGear) {
    return 'prestige';
  }

  const isRaidOrTrialWearable =
    isGear &&
    (/\b(allagan|high allagan|dreadwyrm|gordian|midan|alexandrian|genji|omega|edengate|edengrace|edenmorn|edenpromise|asphodelos|abyssos|anabaseios|light-heavyweight|light-heavy|cruiserweight|cruiser|heavyweight|proto ultima|void ark|yafaemi|diabolic|ivalician|rabanastran|orbonne|yorha|obsolete android|panthean|hypostatic|theogonic|ark angel|royal|fuma|onion)\b/i.test(
      nameLower
    ) ||
      /\b(armor|helm|crown|gauntlets|cuisses|sabatons) of light\b/i.test(nameLower) ||
      /^(ifrit's|garuda's|titan's|true ice|dead hive|endless expanse|inferno|tremor|seeing horde|sophic|zurvanite|susano's|byakko's|suzaku's|seiryu's|tsukuyomi's|shinryu's|titania|innocence|hades|ruby|emerald|diamond|zodiark|hydaelyn|barbariccia|rubicante|golbez|zeromus|valigarmanda|skyruin|zoraal ja|eternal|queen eternal|zelenia)\b/i.test(
        nameLower
      ) ||
      /\b(of crags|of levin|of the round|of the fiend|of the goddess|of the demon|of the vortex|of the sephirot|of sephirot|of the heavens)\b/i.test(
        nameLower
      ));

  if (
    isBozjanArmor ||
    isEurekaArmor ||
    isFieldOpsSpecialArmor ||
    classification.sourceCategory === 'raid' ||
    isRaidOrTrialWearable
  ) {
    return 'gold';
  }

  if (
    classification.sourceCategory === 'tomestone' ||
    (isGear &&
      item.rarity !== 'uncommon' &&
      classification.sourceCategory !== 'dungeon' &&
      classification.sourceCategory !== 'crafting' &&
      rarityTier === 'rare')
  ) {
    return 'cyan';
  }

  if (
    isHQ ||
    (classification.sourceCategory !== 'materia' &&
      (item.rarity === 'uncommon' ||
        rarityTier === 'uncommon' ||
        classification.sourceCategory === 'dungeon' ||
        (isGear && classification.sourceCategory === 'crafting')))
  ) {
    return 'emerald';
  }

  return 'slate';
}

export function resolveSlotBeveledTone(
  slot: InventorySlot,
  classification: FFXIVClassification,
  rarityTier: string
): BeveledCardTone {
  return resolveItemBeveledTone(slot.item, Boolean(slot.isHQ), classification, rarityTier);
}

export function getBeveledIconSocketStyle(
  tone: BeveledCardTone,
  isDarkMode: boolean
): React.CSSProperties {
  const p = TONE_PALETTES[tone];
  return {
    backgroundColor: isDarkMode ? p.socketBgDark : p.socketBgLight,
    border: `2.5px solid ${isDarkMode ? p.socketBorderDark : p.socketBorderLight}`,
    boxShadow: isDarkMode ? p.socketShadowDark : p.socketShadowLight,
  };
}

interface BeveledIconSocketProps {
  tone: BeveledCardTone;
  isDarkMode: boolean;
  isHQ?: boolean;
  sizeClassName?: string;
  children: React.ReactNode;
}

/**
 * Single-frame rarity-colored rounded-xl icon socket (default 68x68px):
 * - Zero black inner padding moat or secondary inner hairline
 * - Item artwork fills 100% of the interior edge-to-edge against the 2.5px frame
 * - HQ pill cleanly anchored at bottom-right corner (-bottom-1 -right-1)
 */
export const BeveledIconSocket: React.FC<BeveledIconSocketProps> = ({
  tone,
  isDarkMode,
  isHQ = false,
  sizeClassName = 'w-[68px] h-[68px]',
  children,
}) => {
  return (
    <div
      className={`relative ${sizeClassName} shrink-0 rounded-xl flex items-center justify-center`}
      style={getBeveledIconSocketStyle(tone, isDarkMode)}
    >
      <div className="w-full h-full overflow-hidden rounded-[9.5px]">
        {children}
      </div>

      {/* HQ Pill cleanly anchored at bottom-right corner overlapping the frame edge */}
      {isHQ && (
        <span
          className={`absolute -bottom-1 -right-1 z-20 pointer-events-none px-1.5 py-[1px] rounded-full font-black text-[9px] leading-tight tracking-tight shadow-[0_2px_6px_rgba(0,0,0,0.75)] ${
            tone === 'prestige'
              ? 'bg-[#3B0764] text-purple-100 border border-purple-300/85'
              : tone === 'gold'
              ? 'bg-[#78350F] text-amber-100 border border-amber-300/85'
              : tone === 'cyan'
              ? 'bg-[#0C4A6E] text-sky-100 border border-sky-300/85'
              : 'bg-[#064E3B] text-emerald-100 border border-emerald-400/90'
          }`}
        >
          HQ
        </span>
      )}
    </div>
  );
};

interface BeveledItemCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone: BeveledCardTone;
  isDarkMode: boolean;
  isNewActive?: boolean;
  isHighlighted?: boolean;
  sizeClassName?: string;
  cutoutColor?: string;
  'data-slot-id'?: string;
  children: React.ReactNode;
}

/**
 * Fixed 20x20px sharp geometric corner bracket SVG:
 * - Solid, uniform 90-degree stepped inward notch (no gradient)
 * - Parallel 3px-inset inner hairline following the exact same sharp 90-degree stepped geometry
 */
export const CornerBracketCap: React.FC<{
  className: string;
  outerColor: string;
  innerColor: string;
  cutoutColor?: string;
}> = ({ className, outerColor, innerColor, cutoutColor = 'transparent' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 20 20"
    fill="none"
    className={`pointer-events-none absolute w-[20px] h-[20px] z-10 ${className}`}
  >
    {/* Mask the sharp stepped corner notch against opaque surfaces when needed */}
    {cutoutColor !== 'transparent' && (
      <polygon points="0,0 7,0 7,7 0,7" fill={cutoutColor} />
    )}
    {/* Outer Rail: sharp 90-degree stepped inward notch */}
    <path
      d="M 0.75 20 L 0.75 7 L 7 7 L 7 0.75 L 20 0.75"
      stroke={outerColor}
      strokeWidth="1.5"
      strokeLinejoin="miter"
      strokeLinecap="square"
    />
    {/* Parallel 3px-Inset Inner Hairline: exact same sharp 90-degree stepped geometry */}
    <path
      d="M 3.75 20 L 3.75 10 L 10 10 L 10 3.75 L 20 3.75"
      stroke={innerColor}
      strokeWidth="1"
      strokeLinejoin="miter"
      strokeLinecap="square"
    />
  </svg>
);

function deriveInnerColorFromBorderColor(borderColor: string, fallbackInner: string): string {
  const hexMatch = borderColor.trim().match(/^#([0-9a-f]{6})$/i);
  if (hexMatch) {
    const num = parseInt(hexMatch[1], 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, 0.48)`;
  }
  const rgbMatch = borderColor.trim().match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, 0.48)`;
  }
  return fallbackInner;
}

export const BeveledItemCard: React.FC<BeveledItemCardProps> = ({
  tone,
  isDarkMode,
  isNewActive = false,
  isHighlighted = false,
  sizeClassName = 'h-[92px] min-w-[560px] px-3 py-2.5',
  cutoutColor: cutoutColorProp,
  className = '',
  style,
  children,
  ...rest
}) => {
  const palette = TONE_PALETTES[tone];
  const cutoutColor = cutoutColorProp ?? (isDarkMode ? '#172838' : '#F8FAFC');
  const customBorderColor = typeof style?.borderColor === 'string' && style.borderColor.trim() ? style.borderColor.trim() : null;
  const outerColor = customBorderColor || palette.outerColor;
  const innerColor = customBorderColor
    ? deriveInnerColorFromBorderColor(customBorderColor, palette.innerColor)
    : palette.innerColor;
  const hasInlineBoxShadow = Boolean(style?.boxShadow);

  return (
    <div
      {...rest}
      className={`inventory-row-card group relative ${sizeClassName} transition-all duration-150 flex flex-row items-center justify-between gap-3 cursor-pointer select-none ${
        isDarkMode ? palette.tintClassDark : palette.tintClassLight
      } ${isNewActive ? 'new-loot-rgb-glow' : ''} ${
        isHighlighted && !hasInlineBoxShadow && !isNewActive
          ? 'ring-2 ring-cyan-400/90 shadow-[0_0_20px_rgba(34,211,238,0.28)]'
          : ''
      } ${className}`}
      style={{
        boxShadow: isNewActive
          ? undefined
          : isDarkMode
          ? palette.perimeterGlowDark
          : palette.perimeterGlowLight,
        ...style,
        ...(isNewActive ? { borderColor: 'transparent', boxShadow: 'none' } : {}),
      }}
    >
      {/* Crisp Solid Uniform Double-Line Stepped Frame Overlay (yields to animated rainbow glow when New!) */}
      {!isNewActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-95 group-hover:opacity-100 transition-opacity duration-150"
        >
          {/* Top Solid Outer Rail (1.5px) + Parallel 3px-Inset Inner Hairline (1px) */}
          <div
            className="absolute top-0 left-[20px] right-[20px] h-[1.5px]"
            style={{ backgroundColor: outerColor }}
          />
          <div
            className="absolute top-[3.25px] left-[20px] right-[20px] h-[1px]"
            style={{ backgroundColor: innerColor }}
          />

          {/* Bottom Solid Outer Rail (1.5px) + Parallel 3px-Inset Inner Hairline (1px) */}
          <div
            className="absolute bottom-0 left-[20px] right-[20px] h-[1.5px]"
            style={{ backgroundColor: outerColor }}
          />
          <div
            className="absolute bottom-[3.25px] left-[20px] right-[20px] h-[1px]"
            style={{ backgroundColor: innerColor }}
          />

          {/* Left Solid Outer Rail (1.5px) + Parallel 3px-Inset Inner Hairline (1px) */}
          <div
            className="absolute left-0 top-[20px] bottom-[20px] w-[1.5px]"
            style={{ backgroundColor: outerColor }}
          />
          <div
            className="absolute left-[3.25px] top-[20px] bottom-[20px] w-[1px]"
            style={{ backgroundColor: innerColor }}
          />

          {/* Right Solid Outer Rail (1.5px) + Parallel 3px-Inset Inner Hairline (1px) */}
          <div
            className="absolute right-0 top-[20px] bottom-[20px] w-[1.5px]"
            style={{ backgroundColor: outerColor }}
          />
          <div
            className="absolute right-[3.25px] top-[20px] bottom-[20px] w-[1px]"
            style={{ backgroundColor: innerColor }}
          />

          {/* Four Fixed 20x20px Sharp Geometric Stepped Corner Bracket SVGs */}
          <CornerBracketCap
            className="top-0 left-0"
            outerColor={outerColor}
            innerColor={innerColor}
            cutoutColor={cutoutColor}
          />
          <CornerBracketCap
            className="top-0 right-0 scale-x-[-1]"
            outerColor={outerColor}
            innerColor={innerColor}
            cutoutColor={cutoutColor}
          />
          <CornerBracketCap
            className="bottom-0 left-0 scale-y-[-1]"
            outerColor={outerColor}
            innerColor={innerColor}
            cutoutColor={cutoutColor}
          />
          <CornerBracketCap
            className="bottom-0 right-0 scale-[-1]"
            outerColor={outerColor}
            innerColor={innerColor}
            cutoutColor={cutoutColor}
          />
        </div>
      )}

      {/* Card Content */}
      <div className="relative z-20 flex flex-row items-center justify-between gap-3 w-full min-w-0 h-full">
        {children}
      </div>
    </div>
  );
};
