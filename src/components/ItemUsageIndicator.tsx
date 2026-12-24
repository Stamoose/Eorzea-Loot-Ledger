import React from 'react';
import {
  Award,
  Hammer,
  Home,
  Shield,
  Coins,
  Gem,
  Flame,
  Utensils,
  FlaskConical,
  Music,
  ScrollText,
  Palette,
  Layers,
  Shirt,
  Swords,
  Package,
  PackageOpen,
} from 'lucide-react';
import {
  FFXIVClassification,
  formatCompactActionLabel,
  isRedundantActionHint,
} from '../utils/itemClassificationHelper';

/**
 * Strictly determines whether an FFXIV item is a genuine meldable Materia
 * (e.g., "Savage Aim Materia XII", "Heavens' Eye Materia XI", "Craftsman's Cunning Materia XI").
 *
 * Returns FALSE for:
 * - Crafting Materials ("Bomb Ash", "Faded Copy of Equilibrium", etc.)
 * - Demimateria ("Battlecraft Demimateria", "Fieldcraft Demimateria", "Clear Demimateria")
 * - Catalysts ("Glamour Prism", "Dark Matter", "Carbonized Matter")
 * - Cracked Clusters ("Cracked Anthocluster", "Cracked Novacluster")
 * - Food, Potions, Manuals ("Phoenix Down", "Durability Draught", "Prune-packed Fruitcake", "Boiled Egg")
 */
export function isValidMeldableMateria(itemName: string): boolean {
  const n = (itemName || '').trim().toLowerCase();
  if (!n) return false;

  if (n.includes('demimateria') || n.includes('material')) {
    return false;
  }

  return /\bmateria\b/i.test(n);
}

/**
 * Shared check determining whether ItemUsageIndicator will render a visible
 * inline action hint for the given item (returns false for redundant/boilerplate hints).
 */
export function hasVisibleUsageIndicator(
  itemName: string,
  classification: FFXIVClassification
): boolean {
  if (isValidMeldableMateria(itemName)) return true;
  if (
    classification.authenticCategory === 'Food & Tincture' &&
    !/(phoenix down|draught|tonic|potion|tincture|gemdraught|elixir|cordial)/i.test(
      itemName || ''
    )
  ) {
    return true;
  }
  return !isRedundantActionHint(
    classification.actionLabel,
    classification.authenticCategory
  );
}

export interface ParsedMateriaDetails {
  isMateria: boolean;
  gradeRoman: string | null;
  gradeNumber: number;
  statName: string;
  statValue: number;
  formattedBonus: string; // e.g. "Critical Hit +18"
  statCategory: 'Combat' | 'Crafting' | 'Gathering';
  minEquipIlvl: number;
  canOvermeld: boolean;
  retrievalRate: string;
}

const ROMAN_TO_NUMBER: Record<string, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
  VII: 7,
  VIII: 8,
  IX: 9,
  X: 10,
  XI: 11,
  XII: 12,
};

const COMBAT_VALUES: Record<number, number> = {
  1: 1, 2: 2, 3: 3, 4: 4, 5: 6, 6: 16, 7: 8, 8: 24, 9: 12, 10: 36, 11: 18, 12: 54,
};
const CRAFTSMANSHIP_VALUES: Record<number, number> = {
  1: 3, 2: 4, 3: 5, 4: 6, 5: 11, 6: 16, 7: 14, 8: 21, 9: 18, 10: 27, 11: 21, 12: 33,
};
const CONTROL_VALUES: Record<number, number> = {
  1: 1, 2: 2, 3: 3, 4: 4, 5: 7, 6: 10, 7: 9, 8: 13, 9: 12, 10: 18, 11: 14, 12: 22,
};
const CP_GP_VALUES: Record<number, number> = {
  1: 1, 2: 2, 3: 3, 4: 4, 5: 6, 6: 8, 7: 7, 8: 9, 9: 8, 10: 10, 11: 9, 12: 11,
};
const GATHERING_VALUES: Record<number, number> = {
  1: 3, 2: 4, 3: 5, 4: 6, 5: 10, 6: 15, 7: 12, 8: 20, 9: 14, 10: 25, 11: 20, 12: 36,
};
const MIN_ILVL_BY_GRADE: Record<number, number> = {
  1: 15, 2: 30, 3: 45, 4: 70, 5: 160, 6: 290, 7: 420, 8: 430, 9: 560, 10: 560, 11: 690, 12: 690,
};

/**
 * Extracts authentic FFXIV Materia stat, numeric value (+18, +54, etc.), and grade metadata.
 */
export function parseMateriaDetails(itemName: string): ParsedMateriaDetails | null {
  if (!isValidMeldableMateria(itemName)) return null;

  const n = itemName.trim();
  const lower = n.toLowerCase();

  const romanMatch = n.match(/\b(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\b$/i);
  const gradeRoman = romanMatch ? romanMatch[1].toUpperCase() : 'X';
  const gradeNumber = ROMAN_TO_NUMBER[gradeRoman] || 10;

  let statName = 'Critical Hit';
  let statCategory: 'Combat' | 'Crafting' | 'Gathering' = 'Combat';
  let valueTable = COMBAT_VALUES;

  if (lower.includes('savage aim')) {
    statName = 'Critical Hit';
  } else if (lower.includes("heavens' eye") || lower.includes('heavens eye')) {
    statName = 'Direct Hit Rate';
  } else if (lower.includes('savage might')) {
    statName = 'Determination';
  } else if (lower.includes('quickarm')) {
    statName = 'Skill Speed';
  } else if (lower.includes('quicktongue')) {
    statName = 'Spell Speed';
  } else if (lower.includes('battledance')) {
    statName = 'Tenacity';
  } else if (lower.includes('piety')) {
    statName = 'Piety';
  } else if (lower.includes("craftsman's competence") || lower.includes('craftsmans competence')) {
    statName = 'Craftsmanship';
    statCategory = 'Crafting';
    valueTable = CRAFTSMANSHIP_VALUES;
  } else if (lower.includes("craftsman's command") || lower.includes('craftsmans command')) {
    statName = 'Control';
    statCategory = 'Crafting';
    valueTable = CONTROL_VALUES;
  } else if (lower.includes("craftsman's cunning") || lower.includes('craftsmans cunning')) {
    statName = 'CP';
    statCategory = 'Crafting';
    valueTable = CP_GP_VALUES;
  } else if (lower.includes("gatherer's guerdon") || lower.includes('gatherers guerdon')) {
    statName = 'Gathering';
    statCategory = 'Gathering';
    valueTable = GATHERING_VALUES;
  } else if (lower.includes("gatherer's guile") || lower.includes('gatherers guile')) {
    statName = 'Perception';
    statCategory = 'Gathering';
    valueTable = GATHERING_VALUES;
  } else if (lower.includes("gatherer's grasp") || lower.includes('gatherers grasp')) {
    statName = 'GP';
    statCategory = 'Gathering';
    valueTable = CP_GP_VALUES;
  }

  const statValue = valueTable[gradeNumber] ?? COMBAT_VALUES[gradeNumber] ?? 18;
  const minEquipIlvl = MIN_ILVL_BY_GRADE[gradeNumber] ?? 1;
  const restrictedOvermeldGrades = new Set(['VI', 'VIII', 'X', 'XII']);
  const canOvermeld = gradeRoman ? !restrictedOvermeldGrades.has(gradeRoman) : true;
  const retrievalRate = gradeNumber <= 8 ? '100%' : gradeNumber === 9 || gradeNumber === 11 ? '80%' : '40%';

  return {
    isMateria: true,
    gradeRoman,
    gradeNumber,
    statName,
    statValue,
    formattedBonus: `${statName} +${statValue}`,
    statCategory,
    minEquipIlvl,
    canOvermeld,
    retrievalRate,
  };
}

interface ItemUsageIndicatorProps {
  itemName: string;
  classification: FFXIVClassification;
  isDarkMode: boolean;
  variant?: 'card' | 'tooltip' | 'modal';
  accentTone?: 'emerald' | 'cyan' | 'prestige' | 'gold' | 'slate';
  className?: string;
}

/**
 * Visual component that clearly distinguishes between:
 * 1. Valid Meldable Materia (shows crystalline Materia Socket visual + "Meld to Gear" + exact stat bonus e.g. "Critical Hit +18")
 * 2. Non-Meldable Catalysts & Demimateria (shows explicit "Catalyst" tag + desynth/glamour usage)
 * 3. Crafting Materials, Orchestrion Rolls, Food/Medicine, Gear, Raid Totems, etc.
 */
export const ItemUsageIndicator: React.FC<ItemUsageIndicatorProps> = React.memo(({
  itemName,
  classification,
  isDarkMode,
  variant = 'card',
  accentTone,
  className = '',
}) => {
  const safeName = itemName || '';
  const validMateria = isValidMeldableMateria(safeName);
  const materiaDetails = validMateria ? parseMateriaDetails(safeName) : null;
  const nameLower = safeName.toLowerCase();

  // Safety Guard: Ensure "Meld to Gear" NEVER appears for non-materia items even if a stale label was passed
  let safeActionLabel = classification?.actionLabel || 'Inspect Item Utility';

  if (!validMateria && /meld/i.test(safeActionLabel)) {
    if (nameLower.includes('bomb ash')) {
      safeActionLabel = 'Smelt Steel Ingot / Alchemist / Market';
    } else if (nameLower.includes('faded copy of')) {
      safeActionLabel = 'Craft Orchestrion Roll / Market';
    } else if (nameLower.includes('phoenix down')) {
      safeActionLabel = 'Revive KO Party Member';
    } else if (nameLower.includes('draught') || nameLower.includes('tonic') || nameLower.includes('potion')) {
      safeActionLabel = 'Consume for Combat / Utility Buff';
    } else if (nameLower.includes('manual')) {
      safeActionLabel = 'Use for EXP / Squadron Buff';
    } else if (
      classification.authenticCategory === 'Food & Tincture' ||
      /\b(ponzecake|fruitcake|pie|pies|egg|gratin|risotto|taco|tacos|moqueca|ceviche|pasta|noodle|noodles|salad|curry|cookie|cookies|bavarois|biryani|soup|stew|tea|bread|steak)\b/i.test(
        itemName || ''
      )
    ) {
      safeActionLabel = 'Consume for 30m Well Fed (+3% EXP)';
    } else if (classification.authenticCategory === 'Crafting Material') {
      safeActionLabel = 'Disciple of the Hand Recipe / Market';
    } else {
      safeActionLabel = 'Use / Sell on Market Board';
    }
  }

  const displayActionLabel =
    variant === 'card' ? formatCompactActionLabel(safeActionLabel) : safeActionLabel;
  const actionTooltipTitle =
    displayActionLabel !== safeActionLabel ? safeActionLabel : undefined;

  const cardArrowColorClass =
    accentTone === 'emerald'
      ? isDarkMode
        ? 'text-emerald-400'
        : 'text-emerald-600'
      : accentTone === 'cyan'
      ? isDarkMode
        ? 'text-sky-400'
        : 'text-sky-600'
      : accentTone === 'prestige'
      ? isDarkMode
        ? 'text-purple-400'
        : 'text-purple-700'
      : accentTone === 'gold'
      ? isDarkMode
        ? 'text-amber-400'
        : 'text-amber-700'
      : classification.authenticCategory === 'Food & Tincture'
      ? isDarkMode
        ? 'text-emerald-400'
        : 'text-emerald-600'
      : isDarkMode
      ? 'text-slate-400'
      : 'text-slate-500';

  const cardTextColorClass = isDarkMode ? 'text-slate-200' : 'text-slate-700';

  const isRedundant = (label: string): boolean =>
    isRedundantActionHint(label, classification.authenticCategory);

  // ============================================================================
  // CASE 1: VALID MELDABLE MATERIA — Crystalline Socket & Exact Stat Bonus
  // ============================================================================
  if (validMateria && materiaDetails) {
    if (variant === 'modal') {
      return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                isDarkMode
                  ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                  : 'bg-cyan-100 border-cyan-400 text-cyan-800'
              }`}
              title="Meldable Materia Socket"
            >
              <Gem className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                    isDarkMode
                      ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50'
                      : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  }`}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {materiaDetails.formattedBonus}
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    isDarkMode ? 'text-cyan-300' : 'text-cyan-800'
                  }`}
                >
                  Grade {materiaDetails.gradeRoman} ({materiaDetails.statCategory}) · Req. ilvl {materiaDetails.minEquipIlvl}+
                </span>
              </div>
              <p className={`text-xs font-semibold mt-1.5 ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                Meld to Gear / Advanced Melding · {materiaDetails.retrievalRate} Retrieval Rate
              </p>
              <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {materiaDetails.canOvermeld
                  ? 'Can be melded into guaranteed sockets and all 4 Forbidden Overmeld slots (Slots 2–5).'
                  : 'Even-numbered high grade: Can be melded into guaranteed sockets and the 1st Forbidden Overmeld slot only.'}
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (variant === 'tooltip') {
      return (
        <div
          className={`text-[13px] font-medium leading-snug inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 max-w-full ${className}`}
        >
          <span className={`font-bold shrink-0 select-none ${isDarkMode ? 'text-cyan-400' : 'text-cyan-700'}`} aria-hidden="true">
            →
          </span>
          <span className={`font-semibold ${isDarkMode ? 'text-cyan-200' : 'text-cyan-900'}`}>
            Meld to Gear
          </span>
          <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'} aria-hidden="true">
            ·
          </span>
          <span
            className={`text-[13px] font-bold flex-shrink-0 tabular-nums ${
              isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
            }`}
          >
            {materiaDetails.formattedBonus}
          </span>
        </div>
      );
    }

    // Card variant for Valid Meldable Materia (clean inline arrow action text)
    return (
      <div
        className={`text-[13px] font-medium leading-snug flex items-center gap-1.5 min-w-0 max-w-full overflow-hidden whitespace-nowrap ${className}`}
      >
        <span className={`font-bold shrink-0 select-none ${cardArrowColorClass}`} aria-hidden="true">
          →
        </span>
        <span className={`font-medium truncate min-w-0 ${cardTextColorClass}`}>Meld to Gear</span>
        <span className={`shrink-0 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} aria-hidden="true">
          ·
        </span>
        <span
          className={`font-semibold shrink-0 tabular-nums whitespace-nowrap ${
            isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
          }`}
        >
          {materiaDetails.formattedBonus}
        </span>
      </div>
    );
  }

  // In modal view for non-materia items, do not render a redundant top pill bar
  if (variant === 'modal') {
    return null;
  }

  // ============================================================================
  // CASE 2: NON-MELDABLE CATALYSTS / DEMIMATERIA (Explicitly marked Catalyst)
  // ============================================================================
  const isCatalystOrDemimateria =
    classification.authenticCategory === 'Materia & Catalyst' ||
    nameLower.includes('demimateria') ||
    nameLower.includes('glamour prism') ||
    nameLower.includes('glamour dispeller') ||
    nameLower.includes('dark matter') ||
    nameLower.includes('carbonized matter');

  if (isCatalystOrDemimateria) {
    if (variant === 'tooltip') {
      if (isRedundant(safeActionLabel)) {
        return null;
      }
      return (
        <div className={`text-[13px] font-medium leading-snug flex items-center gap-1.5 min-w-0 max-w-full ${className}`}>
          <span className={`font-bold shrink-0 select-none ${isDarkMode ? 'text-indigo-400' : 'text-indigo-700'}`} aria-hidden="true">
            →
          </span>
          <span className={`font-semibold truncate min-w-0 ${isDarkMode ? 'text-indigo-200' : 'text-indigo-900'}`}>
            {safeActionLabel}
          </span>
        </div>
      );
    }

    if (isRedundant(displayActionLabel)) {
      return null;
    }

    return (
      <div
        title={actionTooltipTitle || displayActionLabel}
        className={`text-[13px] font-medium leading-snug flex items-center gap-1.5 min-w-0 max-w-full overflow-hidden whitespace-nowrap ${className}`}
      >
        <span className={`font-bold shrink-0 select-none ${cardArrowColorClass}`} aria-hidden="true">
          →
        </span>
        <span className={`font-medium truncate min-w-0 ${cardTextColorClass}`}>
          {displayActionLabel}
        </span>
      </div>
    );
  }

  // ============================================================================
  // CASE 3: CRAFTING MATERIALS & ORCHESTRION SCORES (Bomb Ash, Faded Copy, etc.)
  // ============================================================================
  if (classification.authenticCategory === 'Crafting Material') {
    const isOrchestrionCopy = nameLower.includes('faded copy');
    const isReagentOrAsh =
      nameLower.includes('ash') ||
      nameLower.includes('alkahest') ||
      nameLower.includes('aethersand') ||
      nameLower.includes('reagent') ||
      nameLower.includes('water');

    let tagLabel: string | null = null;
    if (isOrchestrionCopy) tagLabel = 'ALC Roll';
    else if (nameLower.includes('bomb ash')) tagLabel = 'BSM / ALC';
    else if (nameLower.includes('leather') || nameLower.includes('hide') || nameLower.includes('skin')) tagLabel = 'LTW Mat';
    else if (nameLower.includes('lumber') || nameLower.includes('log')) tagLabel = 'CRP Mat';
    else if (nameLower.includes('ingot') || nameLower.includes('ore') || nameLower.includes('nugget')) tagLabel = 'BSM / ARM';
    else if (nameLower.includes('cloth') || nameLower.includes('thread') || nameLower.includes('silk')) tagLabel = 'WVR Mat';

    if (variant === 'tooltip') {
      if (isRedundant(safeActionLabel)) {
        return null;
      }
      return (
        <div className={`text-[13px] font-medium leading-snug flex items-center justify-between gap-2 max-w-full ${className}`}>
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <span className={`font-bold shrink-0 select-none ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} aria-hidden="true">
              →
            </span>
            <span className={`font-semibold truncate ${isDarkMode ? 'text-amber-200' : 'text-amber-900'}`}>
              {safeActionLabel}
            </span>
          </div>
          {tagLabel && (
            <span
              className={`text-[11px] font-semibold flex-shrink-0 ${
                isDarkMode ? 'text-amber-300/90' : 'text-amber-800'
              }`}
            >
              {tagLabel}
            </span>
          )}
        </div>
      );
    }

    if (isRedundant(displayActionLabel)) {
      return null;
    }

    return (
      <div
        title={actionTooltipTitle || displayActionLabel}
        className={`text-[13px] font-medium leading-snug flex items-center gap-1.5 min-w-0 max-w-full overflow-hidden whitespace-nowrap ${className}`}
      >
        <span className={`font-bold shrink-0 select-none ${cardArrowColorClass}`} aria-hidden="true">
          →
        </span>
        <span className={`font-medium truncate min-w-0 ${cardTextColorClass}`}>
          {displayActionLabel}
        </span>
      </div>
    );
  }

  // ============================================================================
  // CASE 4: FOOD, POTIONS & MEDICINES (Phoenix Down, Ponzecake, Boiled Egg, etc.)
  // ============================================================================
  if (classification.authenticCategory === 'Food & Tincture') {
    const isMedicineOrPotion =
      nameLower.includes('phoenix down') ||
      nameLower.includes('draught') ||
      nameLower.includes('tonic') ||
      nameLower.includes('potion') ||
      nameLower.includes('tincture') ||
      nameLower.includes('gemdraught') ||
      nameLower.includes('elixir') ||
      nameLower.includes('cordial');

    const tagLabel = isMedicineOrPotion ? null : '30m +3% EXP';

    if (variant === 'tooltip') {
      const tooltipConsumableText =
        !isRedundant(safeActionLabel)
          ? safeActionLabel
          : !isMedicineOrPotion
          ? '30m +3% EXP'
          : '';
      if (!tooltipConsumableText) {
        return null;
      }
      return (
        <div className={`text-[13px] font-medium leading-snug flex items-center justify-between gap-2 max-w-full ${className}`}>
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <span className={`font-bold shrink-0 select-none ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`} aria-hidden="true">
              →
            </span>
            <span className={`font-semibold truncate ${isDarkMode ? 'text-emerald-200' : 'text-emerald-900'}`}>
              {tooltipConsumableText}
            </span>
          </div>
          {tagLabel && tooltipConsumableText !== tagLabel && (
            <span
              className={`text-[11px] font-semibold flex-shrink-0 ${
                isDarkMode ? 'text-emerald-300/90' : 'text-emerald-800'
              }`}
            >
              {tagLabel}
            </span>
          )}
        </div>
      );
    }

    const inlineConsumableText = !isMedicineOrPotion
      ? '30m +3% EXP'
      : isRedundant(displayActionLabel)
      ? ''
      : displayActionLabel;

    if (!inlineConsumableText) {
      return null;
    }

    return (
      <div
        title={actionTooltipTitle || safeActionLabel}
        className={`text-[13px] font-medium leading-snug flex items-center gap-1.5 min-w-0 max-w-full overflow-hidden whitespace-nowrap ${className}`}
      >
        <span className={`font-bold shrink-0 select-none ${cardArrowColorClass}`} aria-hidden="true">
          →
        </span>
        <span className={`font-medium truncate min-w-0 ${cardTextColorClass}`}>
          {inlineConsumableText}
        </span>
      </div>
    );
  }

  // ============================================================================
  // CASE 5: ALL OTHER CATEGORIES (Gear, Raid Totems, Relic Mats, Housing, Manuals)
  // ============================================================================
  const isManualOrScroll = nameLower.includes('manual') || nameLower.includes('scroll') || nameLower.includes('card');
  const isDye =
    classification.sourceCategory === 'dye' ||
    (/\bdye\b/i.test(itemName || '') && !nameLower.includes('undyed'));
  const actionLower = safeActionLabel.toLowerCase();

  const renderDispositionIcon = () => {
    if (safeActionLabel === 'Glamour Dresser / Armoire' || classification.sourceCategory === 'glamour') {
      return <Shirt className="w-3.5 h-3.5 flex-shrink-0 text-pink-400" />;
    }
    if (
      safeActionLabel === 'GC Turn-in / Glamour Dresser' ||
      safeActionLabel === 'Equip / Expert Delivery (GC)'
    ) {
      return <Award className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />;
    }
    if (safeActionLabel === 'Equip / Expert Delivery / Glamour') {
      return <Swords className="w-3.5 h-3.5 flex-shrink-0 text-indigo-400" />;
    }
    if (classification.sourceBadge === 'Soul Crystal') {
      return <Gem className="w-3.5 h-3.5 flex-shrink-0 text-indigo-400" />;
    }
    if (classification.sourceCategory === 'raid') {
      return <Swords className="w-3.5 h-3.5 flex-shrink-0 text-cyan-400" />;
    }
    if (classification.sourceCategory === 'relic') {
      return <Award className="w-3.5 h-3.5 flex-shrink-0 text-purple-400" />;
    }
    if (classification.sourceCategory === 'crafting') {
      return <Hammer className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />;
    }
    if (classification.sourceCategory === 'housing') {
      return <Home className="w-3.5 h-3.5 flex-shrink-0 text-rose-400" />;
    }
    if (classification.sourceCategory === 'music') {
      return <Music className="w-3.5 h-3.5 flex-shrink-0 text-violet-400" />;
    }
    if (classification.sourceCategory === 'dungeon') {
      return <Shield className="w-3.5 h-3.5 flex-shrink-0 text-indigo-400" />;
    }
    if (classification.sourceCategory === 'tomestone') {
      return <Coins className="w-3.5 h-3.5 flex-shrink-0 text-sky-400" />;
    }
    if (isDye) {
      return <Palette className="w-3.5 h-3.5 flex-shrink-0 text-pink-400" />;
    }
    if (isManualOrScroll || classification.sourceCategory === 'squadron') {
      return <ScrollText className="w-3.5 h-3.5 flex-shrink-0 text-teal-400" />;
    }
    if (
      actionLower.includes('vendor') ||
      actionLower.includes('market') ||
      actionLower.includes('trade') ||
      actionLower.includes('exchange')
    ) {
      return <Coins className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />;
    }
    if (actionLower.includes('appraise') || actionLower.includes('unlock')) {
      return <PackageOpen className="w-3.5 h-3.5 flex-shrink-0 text-cyan-400" />;
    }
    if (actionLower.includes('equip')) {
      return <Swords className="w-3.5 h-3.5 flex-shrink-0 text-indigo-400" />;
    }
    return <Package className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />;
  };

  if (variant === 'tooltip') {
    if (isRedundant(safeActionLabel)) {
      return null;
    }
    return (
      <div className={`text-[13px] font-medium leading-snug flex items-center gap-1.5 min-w-0 max-w-full ${className}`}>
        <span className={`font-bold shrink-0 select-none ${cardArrowColorClass}`} aria-hidden="true">
          →
        </span>
        <span
          className={`font-semibold truncate ${
            classification.sourceCategory === 'music'
              ? (isDarkMode ? 'text-violet-200' : 'text-violet-800')
              : classification.sourceCategory === 'housing'
              ? (isDarkMode ? 'text-rose-200' : 'text-rose-800')
              : (isDarkMode ? 'text-slate-100' : 'text-slate-800')
          }`}
        >
          {safeActionLabel}
        </span>
      </div>
    );
  }

  if (isRedundant(displayActionLabel)) {
    return null;
  }

  return (
    <div
      title={actionTooltipTitle || displayActionLabel}
      className={`text-[13px] font-medium leading-snug flex items-center gap-1.5 min-w-0 max-w-full overflow-hidden whitespace-nowrap ${className}`}
    >
      <span className={`font-bold shrink-0 select-none ${cardArrowColorClass}`} aria-hidden="true">
        →
      </span>
      <span className={`font-medium truncate min-w-0 ${cardTextColorClass}`}>
        {displayActionLabel}
      </span>
    </div>
  );
});

ItemUsageIndicator.displayName = 'ItemUsageIndicator';
