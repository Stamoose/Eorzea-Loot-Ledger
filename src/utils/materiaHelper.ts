// FFXIV Materia lookup and calculation utility
// Handles accurate stat resolution, tiers (I to XII), and realistic stat boosts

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

// Materia Stat Boosts by Grade (Grades 0 to 11 -> I to XII)
// Standard Combat Substats: Crit, DH, Det, SkS, SpS, Tenacity, Piety
const GRADE_VALUES_STANDARD: number[] = [2, 4, 6, 9, 12, 16, 20, 24, 36, 36, 54, 54];
// Determination / Gathering / Crafting can have slight variations
const GRADE_VALUES_DET: number[] = [2, 4, 6, 9, 12, 16, 20, 24, 36, 36, 54, 54];

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function resolveMateriaInfo(raw: any): ResolvedMateria | null {
  if (!raw) return null;

  let name = typeof raw === 'string' ? raw : (raw.name || raw.ItemName || raw.itemName || '');
  let stat = raw.stat || raw.Stat || '';
  let val = Number(raw.value ?? raw.Value ?? raw.val);
  let gradeIdx = typeof raw.grade === 'number' ? raw.grade : (typeof raw.gradeNumber === 'number' ? raw.gradeNumber : -1);

  // If name exists, try to extract tier and stat
  const lowerName = name.toLowerCase();

  // Extract Roman numeral from name if present
  if (gradeIdx < 0) {
    for (let i = ROMAN_NUMERALS.length - 1; i >= 0; i--) {
      const rom = ROMAN_NUMERALS[i];
      if (new RegExp(`\\b${rom}\\b`, 'i').test(name) || lowerName.endsWith(` ${rom.toLowerCase()}`)) {
        gradeIdx = i;
        break;
      }
    }
  }

  if (gradeIdx < 0) gradeIdx = 10; // Default to Grade XI if unspecified

  const tierRoman = ROMAN_NUMERALS[Math.min(gradeIdx, ROMAN_NUMERALS.length - 1)] || 'XI';

  // Determine Stat if not explicitly provided
  if (!stat) {
    if (lowerName.includes("savage aim") || lowerName.includes("crit")) {
      stat = 'Critical Hit';
    } else if (lowerName.includes("heavens' eye") || lowerName.includes("heavens eye") || lowerName.includes("direct hit")) {
      stat = 'Direct Hit Rate';
    } else if (lowerName.includes("savage might") || lowerName.includes("determination") || lowerName.includes("det")) {
      stat = 'Determination';
    } else if (lowerName.includes("quickarm") || lowerName.includes("skill speed")) {
      stat = 'Skill Speed';
    } else if (lowerName.includes("quicktongue") || lowerName.includes("spell speed")) {
      stat = 'Spell Speed';
    } else if (lowerName.includes("battledance") || lowerName.includes("tenacity")) {
      stat = 'Tenacity';
    } else if (lowerName.includes("piety")) {
      stat = 'Piety';
    } else if (lowerName.includes("craftsman") || lowerName.includes("competence") || lowerName.includes("craftsmanship")) {
      stat = 'Craftsmanship';
    } else if (lowerName.includes("gatherer") || lowerName.includes("gathering")) {
      stat = 'Gathering';
    } else {
      stat = 'Direct Hit Rate';
    }
  }

  // Calculate actual numeric value
  if (isNaN(val) || val <= 0) {
    if (stat === 'Determination') {
      val = GRADE_VALUES_DET[Math.min(gradeIdx, GRADE_VALUES_DET.length - 1)] || 54;
    } else {
      val = GRADE_VALUES_STANDARD[Math.min(gradeIdx, GRADE_VALUES_STANDARD.length - 1)] || 54;
    }
  }

  // Build clean name if missing
  if (!name || name === 'Materia') {
    if (stat.includes('Critical')) name = `Savage Aim Materia ${tierRoman}`;
    else if (stat.includes('Direct')) name = `Heavens' Eye Materia ${tierRoman}`;
    else if (stat.includes('Determination')) name = `Savage Might Materia ${tierRoman}`;
    else if (stat.includes('Skill Speed')) name = `Quickarm Materia ${tierRoman}`;
    else if (stat.includes('Spell Speed')) name = `Quicktongue Materia ${tierRoman}`;
    else if (stat.includes('Tenacity')) name = `Battledance Materia ${tierRoman}`;
    else if (stat.includes('Piety')) name = `Piety Materia ${tierRoman}`;
    else name = `${stat} Materia ${tierRoman}`;
  }

  // Short Stat Abbreviation for pills
  let statAbbr = 'DH';
  if (stat.includes('Critical')) statAbbr = 'Crit';
  else if (stat.includes('Direct')) statAbbr = 'DH';
  else if (stat.includes('Determination')) statAbbr = 'Det';
  else if (stat.includes('Skill Speed')) statAbbr = 'SkS';
  else if (stat.includes('Spell Speed')) statAbbr = 'SpS';
  else if (stat.includes('Tenacity')) statAbbr = 'Ten';
  else if (stat.includes('Piety')) statAbbr = 'Pie';

  // Styling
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
  }

  return {
    name,
    stat,
    value: val,
    tier: tierRoman,
    gradeNumber: gradeIdx + 1,
    statAbbr,
    colorClass,
  };
}
