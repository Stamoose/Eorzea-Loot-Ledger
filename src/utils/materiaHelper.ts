// FFXIV Materia lookup and calculation utility
// Handles accurate stat resolution from Lumina Materia IDs + grades (0..11 => I..XII)

export interface ResolvedMateria {
  name: string;
  stat: string;
  value: number;
  tier: string;
  gradeNumber: number;
  statAbbr: string;
  colorClass: {
    bg: string;
    border: string;
    text: string;
    glow: string;
  };
}

// Authentic FFXIV Materia Excel sheet rows (XIVAPI v2 /api/sheet/Materia)
// Grades 0..11 map to Materia I..XII
const FFXIV_MATERIA_SHEET: Record<
  number,
  { prefix: string; stat: string; statAbbr: string; values: number[] }
> = {
  7: {
    prefix: 'Piety Materia',
    stat: 'Piety',
    statAbbr: 'Pie',
    values: [1, 2, 3, 4, 6, 16, 8, 24, 12, 36, 18, 54],
  },
  14: {
    prefix: "Heavens' Eye Materia",
    stat: 'Direct Hit Rate',
    statAbbr: 'DH',
    values: [1, 2, 3, 4, 6, 16, 8, 24, 12, 36, 18, 54],
  },
  15: {
    prefix: 'Savage Aim Materia',
    stat: 'Critical Hit',
    statAbbr: 'Crit',
    values: [1, 2, 3, 4, 6, 16, 8, 24, 12, 36, 18, 54],
  },
  16: {
    prefix: 'Savage Might Materia',
    stat: 'Determination',
    statAbbr: 'Det',
    values: [1, 2, 3, 4, 6, 16, 8, 24, 12, 36, 18, 54],
  },
  17: {
    prefix: 'Battledance Materia',
    stat: 'Tenacity',
    statAbbr: 'Ten',
    values: [1, 2, 3, 4, 6, 16, 8, 24, 12, 36, 18, 54],
  },
  18: {
    prefix: "Gatherer's Guerdon Materia",
    stat: 'Gathering',
    statAbbr: 'Gath',
    values: [3, 4, 5, 6, 10, 15, 12, 20, 14, 25, 20, 36],
  },
  19: {
    prefix: "Gatherer's Guile Materia",
    stat: 'Perception',
    statAbbr: 'Perc',
    values: [3, 4, 5, 6, 10, 15, 12, 20, 14, 25, 20, 36],
  },
  20: {
    prefix: "Gatherer's Grasp Materia",
    stat: 'GP',
    statAbbr: 'GP',
    values: [1, 2, 3, 4, 6, 8, 7, 9, 8, 10, 9, 11],
  },
  21: {
    prefix: "Craftsman's Competence Materia",
    stat: 'Craftsmanship',
    statAbbr: 'Craft',
    values: [3, 4, 5, 6, 11, 16, 14, 21, 18, 27, 22, 33],
  },
  22: {
    prefix: "Craftsman's Cunning Materia",
    stat: 'CP',
    statAbbr: 'CP',
    values: [1, 2, 3, 4, 6, 8, 7, 9, 8, 10, 9, 11],
  },
  23: {
    prefix: "Craftsman's Command Materia",
    stat: 'Control',
    statAbbr: 'Ctrl',
    values: [1, 2, 3, 4, 7, 10, 9, 13, 12, 18, 15, 23],
  },
  24: {
    prefix: 'Quickarm Materia',
    stat: 'Skill Speed',
    statAbbr: 'SkS',
    values: [1, 2, 3, 4, 6, 16, 8, 24, 12, 36, 18, 54],
  },
  25: {
    prefix: 'Quicktongue Materia',
    stat: 'Spell Speed',
    statAbbr: 'SpS',
    values: [1, 2, 3, 4, 6, 16, 8, 24, 12, 36, 18, 54],
  },
};

// Standard Combat Substats by Grade (0..11 => I..XII)
const GRADE_VALUES_STANDARD: number[] = [1, 2, 3, 4, 6, 16, 8, 24, 12, 36, 18, 54];

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function resolveMateriaInfo(raw: any): ResolvedMateria | null {
  if (!raw) return null;

  const materiaId = Number(raw.materiaId ?? raw.MateriaId ?? raw.id ?? 0);
  const sheetRow = materiaId > 0 ? FFXIV_MATERIA_SHEET[materiaId] : undefined;

  let name = typeof raw === 'string' ? raw : (raw.name || raw.ItemName || raw.itemName || '');
  let stat = raw.stat || raw.Stat || sheetRow?.stat || '';
  let val = Number(raw.value ?? raw.Value ?? raw.val);
  let gradeIdx =
    typeof raw.grade === 'number'
      ? raw.grade
      : typeof raw.gradeNumber === 'number'
      ? Math.max(0, raw.gradeNumber - 1)
      : -1;

  // Extract Roman numeral from name or tier if grade wasn't explicitly provided
  const tierHint = String(raw.tier || raw.Tier || '').trim();
  if (gradeIdx < 0 && tierHint) {
    const idx = ROMAN_NUMERALS.findIndex((r) => r.toLowerCase() === tierHint.toLowerCase());
    if (idx >= 0) gradeIdx = idx;
  }

  const lowerName = name.toLowerCase();
  if (gradeIdx < 0 && name) {
    for (let i = ROMAN_NUMERALS.length - 1; i >= 0; i--) {
      const rom = ROMAN_NUMERALS[i];
      if (new RegExp(`\\b${rom}\\b`, 'i').test(name) || lowerName.endsWith(` ${rom.toLowerCase()}`)) {
        gradeIdx = i;
        break;
      }
    }
  }

  if (gradeIdx < 0) gradeIdx = 10; // Default to Grade XI if unspecified
  const clampedGrade = Math.max(0, Math.min(ROMAN_NUMERALS.length - 1, gradeIdx));
  const tierRoman = ROMAN_NUMERALS[clampedGrade] || 'XI';

  // Determine Stat if not explicitly provided
  if (!stat) {
    if (lowerName.includes('savage aim') || lowerName.includes('crit')) {
      stat = 'Critical Hit';
    } else if (lowerName.includes("heavens' eye") || lowerName.includes('heavens eye') || lowerName.includes('direct hit')) {
      stat = 'Direct Hit Rate';
    } else if (lowerName.includes('savage might') || lowerName.includes('determination') || lowerName.includes('det')) {
      stat = 'Determination';
    } else if (lowerName.includes('quickarm') || lowerName.includes('skill speed')) {
      stat = 'Skill Speed';
    } else if (lowerName.includes('quicktongue') || lowerName.includes('spell speed')) {
      stat = 'Spell Speed';
    } else if (lowerName.includes('battledance') || lowerName.includes('tenacity')) {
      stat = 'Tenacity';
    } else if (lowerName.includes('piety')) {
      stat = 'Piety';
    } else if (lowerName.includes("craftsman's competence") || lowerName.includes('competence') || lowerName.includes('craftsmanship')) {
      stat = 'Craftsmanship';
    } else if (lowerName.includes("craftsman's command") || lowerName.includes('control')) {
      stat = 'Control';
    } else if (lowerName.includes("craftsman's cunning") || /\bcp\b/i.test(lowerName)) {
      stat = 'CP';
    } else if (lowerName.includes("gatherer's guerdon") || lowerName.includes('gathering')) {
      stat = 'Gathering';
    } else if (lowerName.includes("gatherer's guile") || lowerName.includes('perception')) {
      stat = 'Perception';
    } else if (lowerName.includes("gatherer's grasp") || /\bgp\b/i.test(lowerName)) {
      stat = 'GP';
    } else {
      stat = 'Direct Hit Rate';
    }
  }

  // Calculate actual numeric value
  if (isNaN(val) || val <= 0) {
    if (sheetRow) {
      val = sheetRow.values[clampedGrade] ?? sheetRow.values[sheetRow.values.length - 1];
    } else {
      const matchedRow = Object.values(FFXIV_MATERIA_SHEET).find((entry) => entry.stat === stat);
      val = matchedRow
        ? (matchedRow.values[clampedGrade] ?? matchedRow.values[matchedRow.values.length - 1])
        : (GRADE_VALUES_STANDARD[clampedGrade] ?? 54);
    }
  }

  // Build clean authentic materia name if missing or generic
  if (!name || name === 'Materia' || /^materia\s*#?\d*$/i.test(name.trim())) {
    if (sheetRow) {
      name = `${sheetRow.prefix} ${tierRoman}`;
    } else if (stat.includes('Critical')) name = `Savage Aim Materia ${tierRoman}`;
    else if (stat.includes('Direct')) name = `Heavens' Eye Materia ${tierRoman}`;
    else if (stat.includes('Determination')) name = `Savage Might Materia ${tierRoman}`;
    else if (stat.includes('Skill Speed')) name = `Quickarm Materia ${tierRoman}`;
    else if (stat.includes('Spell Speed')) name = `Quicktongue Materia ${tierRoman}`;
    else if (stat.includes('Tenacity')) name = `Battledance Materia ${tierRoman}`;
    else if (stat.includes('Piety')) name = `Piety Materia ${tierRoman}`;
    else if (stat.includes('Craftsmanship')) name = `Craftsman's Competence Materia ${tierRoman}`;
    else if (stat.includes('Control')) name = `Craftsman's Command Materia ${tierRoman}`;
    else if (stat === 'CP') name = `Craftsman's Cunning Materia ${tierRoman}`;
    else if (stat.includes('Gathering')) name = `Gatherer's Guerdon Materia ${tierRoman}`;
    else if (stat.includes('Perception')) name = `Gatherer's Guile Materia ${tierRoman}`;
    else if (stat === 'GP') name = `Gatherer's Grasp Materia ${tierRoman}`;
    else name = `${stat} Materia ${tierRoman}`;
  }

  // Short Stat Abbreviation for compact pills
  let statAbbr = sheetRow?.statAbbr || 'DH';
  if (!sheetRow) {
    if (stat.includes('Critical')) statAbbr = 'Crit';
    else if (stat.includes('Direct')) statAbbr = 'DH';
    else if (stat.includes('Determination')) statAbbr = 'Det';
    else if (stat.includes('Skill Speed')) statAbbr = 'SkS';
    else if (stat.includes('Spell Speed')) statAbbr = 'SpS';
    else if (stat.includes('Tenacity')) statAbbr = 'Ten';
    else if (stat.includes('Piety')) statAbbr = 'Pie';
    else if (stat.includes('Craftsmanship')) statAbbr = 'Craft';
    else if (stat.includes('Control')) statAbbr = 'Ctrl';
    else if (stat === 'CP') statAbbr = 'CP';
    else if (stat.includes('Gathering')) statAbbr = 'Gath';
    else if (stat.includes('Perception')) statAbbr = 'Perc';
    else if (stat === 'GP') statAbbr = 'GP';
  }

  // Styling by stat family
  let colorClass = {
    bg: 'bg-cyan-500',
    border: 'border-cyan-400/50',
    text: 'text-cyan-300',
    glow: 'shadow-[0_0_8px_rgba(6,182,212,0.4)]',
  };

  if (stat.includes('Critical')) {
    colorClass = {
      bg: 'bg-amber-500',
      border: 'border-amber-400/50',
      text: 'text-amber-300',
      glow: 'shadow-[0_0_8px_rgba(245,158,11,0.4)]',
    };
  } else if (stat.includes('Determination')) {
    colorClass = {
      bg: 'bg-emerald-500',
      border: 'border-emerald-400/50',
      text: 'text-emerald-300',
      glow: 'shadow-[0_0_8px_rgba(16,185,129,0.4)]',
    };
  } else if (stat.includes('Speed')) {
    colorClass = {
      bg: 'bg-purple-500',
      border: 'border-purple-400/50',
      text: 'text-purple-300',
      glow: 'shadow-[0_0_8px_rgba(168,85,247,0.4)]',
    };
  } else if (stat.includes('Tenacity') || stat.includes('Piety')) {
    colorClass = {
      bg: 'bg-sky-500',
      border: 'border-sky-400/50',
      text: 'text-sky-300',
      glow: 'shadow-[0_0_8px_rgba(14,165,233,0.4)]',
    };
  }

  return {
    name,
    stat,
    value: val,
    tier: tierRoman,
    gradeNumber: clampedGrade + 1,
    statAbbr,
    colorClass,
  };
}
