import { FFXIVItem, InventorySlot } from '../types/ffxiv';
import type { AppTabId } from '../components/SideNav';

export type ModalGlowTone =
  | 'sky'
  | 'cyan'
  | 'teal'
  | 'purple'
  | 'indigo'
  | 'amber'
  | 'lime'
  | 'fuchsia'
  | 'rose'
  | 'orange'
  | 'emerald'
  | 'pink';

export interface ModalThemeGlowPreset {
  tone: ModalGlowTone;
  radialBgClass: string;
  cardBorderClass: string;
  cardShadowClass: string;
  headerBgClass: string;
  headerBorderClass: string;
  lightBorderClass: string;
  lightShadowClass: string;
}

export const MODAL_GLOW_PRESETS: Record<ModalGlowTone, ModalThemeGlowPreset> = {
  sky: {
    tone: 'sky',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.24)_0%,rgba(14,165,233,0.1)_48%,transparent_76%)]',
    cardBorderClass: 'border-sky-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_52px_rgba(56,189,248,0.16)]',
    headerBgClass: 'bg-[#0d121d] bg-gradient-to-r from-sky-950/40 via-[#101522] to-[#0B101B]',
    headerBorderClass: 'border-sky-500/25',
    lightBorderClass: 'border-sky-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(14,165,233,0.16)]',
  },
  cyan: {
    tone: 'cyan',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.24)_0%,rgba(6,182,212,0.1)_48%,transparent_76%)]',
    cardBorderClass: 'border-cyan-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_52px_rgba(34,211,238,0.16)]',
    headerBgClass: 'bg-[#0d121d] bg-gradient-to-r from-cyan-950/40 via-[#0f1522] to-[#0B101B]',
    headerBorderClass: 'border-cyan-500/25',
    lightBorderClass: 'border-cyan-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(6,182,212,0.16)]',
  },
  teal: {
    tone: 'teal',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.23)_0%,rgba(20,184,166,0.1)_48%,transparent_76%)]',
    cardBorderClass: 'border-teal-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_52px_rgba(45,212,191,0.16)]',
    headerBgClass: 'bg-[#0d131d] bg-gradient-to-r from-teal-950/40 via-[#0f1621] to-[#0B101B]',
    headerBorderClass: 'border-teal-500/25',
    lightBorderClass: 'border-teal-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(20,184,166,0.16)]',
  },
  purple: {
    tone: 'purple',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.25)_0%,rgba(147,51,234,0.11)_48%,transparent_76%)]',
    cardBorderClass: 'border-purple-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_54px_rgba(168,85,247,0.18)]',
    headerBgClass: 'bg-[#10101e] bg-gradient-to-r from-purple-950/45 via-[#131324] to-[#0B101B]',
    headerBorderClass: 'border-purple-500/25',
    lightBorderClass: 'border-purple-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(168,85,247,0.16)]',
  },
  indigo: {
    tone: 'indigo',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.25)_0%,rgba(79,70,229,0.11)_48%,transparent_76%)]',
    cardBorderClass: 'border-indigo-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_54px_rgba(99,102,241,0.18)]',
    headerBgClass: 'bg-[#0e101f] bg-gradient-to-r from-indigo-950/45 via-[#111424] to-[#0B101B]',
    headerBorderClass: 'border-indigo-500/25',
    lightBorderClass: 'border-indigo-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(99,102,241,0.16)]',
  },
  amber: {
    tone: 'amber',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(245,158,11,0.24)_0%,rgba(217,119,6,0.1)_48%,transparent_76%)]',
    cardBorderClass: 'border-amber-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_52px_rgba(245,158,11,0.16)]',
    headerBgClass: 'bg-[#121118] bg-gradient-to-r from-amber-950/40 via-[#141420] to-[#0B101B]',
    headerBorderClass: 'border-amber-500/25',
    lightBorderClass: 'border-amber-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(245,158,11,0.16)]',
  },
  lime: {
    tone: 'lime',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(132,204,22,0.22)_0%,rgba(101,163,13,0.1)_48%,transparent_76%)]',
    cardBorderClass: 'border-lime-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_52px_rgba(132,204,22,0.16)]',
    headerBgClass: 'bg-[#0e1217] bg-gradient-to-r from-lime-950/45 via-[#111520] to-[#0d1018]',
    headerBorderClass: 'border-lime-500/25',
    lightBorderClass: 'border-lime-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(132,204,22,0.16)]',
  },
  fuchsia: {
    tone: 'fuchsia',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(217,70,239,0.25)_0%,rgba(192,38,211,0.11)_48%,transparent_76%)]',
    cardBorderClass: 'border-fuchsia-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_54px_rgba(217,70,239,0.18)]',
    headerBgClass: 'bg-[#120f1c] bg-gradient-to-r from-fuchsia-950/40 via-[#101322] to-[#0B101B]',
    headerBorderClass: 'border-fuchsia-500/25',
    lightBorderClass: 'border-fuchsia-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(217,70,239,0.16)]',
  },
  rose: {
    tone: 'rose',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(244,63,94,0.24)_0%,rgba(225,29,72,0.1)_48%,transparent_76%)]',
    cardBorderClass: 'border-rose-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_52px_rgba(244,63,94,0.17)]',
    headerBgClass: 'bg-[#140f19] bg-gradient-to-r from-rose-950/40 via-[#131120] to-[#0B101B]',
    headerBorderClass: 'border-rose-500/25',
    lightBorderClass: 'border-rose-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(244,63,94,0.16)]',
  },
  orange: {
    tone: 'orange',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(249,115,22,0.24)_0%,rgba(234,88,12,0.1)_48%,transparent_76%)]',
    cardBorderClass: 'border-orange-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_52px_rgba(249,115,22,0.17)]',
    headerBgClass: 'bg-[#0d1018] bg-gradient-to-r from-orange-950/55 via-[#111520] to-[#0d1018]',
    headerBorderClass: 'border-orange-500/25',
    lightBorderClass: 'border-orange-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(249,115,22,0.16)]',
  },
  emerald: {
    tone: 'emerald',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.24)_0%,rgba(5,150,105,0.1)_48%,transparent_76%)]',
    cardBorderClass: 'border-emerald-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_52px_rgba(16,185,129,0.17)]',
    headerBgClass: 'bg-[#0b131b] bg-gradient-to-r from-emerald-950/40 via-[#0f1621] to-[#0B101B]',
    headerBorderClass: 'border-emerald-500/25',
    lightBorderClass: 'border-emerald-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(16,185,129,0.16)]',
  },
  pink: {
    tone: 'pink',
    radialBgClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(236,72,153,0.24)_0%,rgba(217,70,239,0.11)_48%,transparent_76%)]',
    cardBorderClass: 'border-pink-500/45',
    cardShadowClass:
      'shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_54px_rgba(236,72,153,0.18)]',
    headerBgClass: 'bg-[#140f1b] bg-gradient-to-r from-pink-950/40 via-[#121322] to-[#0B101B]',
    headerBorderClass: 'border-pink-500/25',
    lightBorderClass: 'border-pink-300',
    lightShadowClass: 'shadow-[0_20px_50px_rgba(236,72,153,0.16)]',
  },
};

const TAB_TO_GLOW_TONE: Record<AppTabId, ModalGlowTone> = {
  inventory: 'sky',
  gear: 'cyan',
  relic_planner: 'purple',
  raid_gear: 'indigo',
  encyclopedia: 'amber',
  compendium: 'teal',
  field_ops: 'lime',
  limited_jobs: 'amber',
  lifestyle: 'pink',
  gold_saucer: 'fuchsia',
  quests: 'sky',
  glamour: 'rose',
  titles: 'orange',
  analytics: 'emerald',
};

export function getTabModalGlowPreset(
  activeTab?: AppTabId,
  inventorySlot?: InventorySlot | null
): ModalThemeGlowPreset {
  if (
    activeTab === 'inventory' &&
    inventorySlot?.location &&
    (inventorySlot.location.startsWith('retainer_') || inventorySlot.location === 'saddlebag')
  ) {
    return inventorySlot.location.startsWith('retainer_')
      ? MODAL_GLOW_PRESETS.teal
      : MODAL_GLOW_PRESETS.sky;
  }
  const tone = (activeTab && TAB_TO_GLOW_TONE[activeTab]) || 'cyan';
  return MODAL_GLOW_PRESETS[tone];
}

export function getItemAccentModalGlowPreset(
  item: FFXIVItem | null | undefined,
  authenticCategory?: string,
  hasRelicInfo?: boolean
): ModalThemeGlowPreset {
  if (!item) return MODAL_GLOW_PRESETS.cyan;

  if (hasRelicInfo || item.rarity === 'relic') {
    return MODAL_GLOW_PRESETS.purple;
  }
  if (item.rarity === 'aetherial') {
    return MODAL_GLOW_PRESETS.fuchsia;
  }
  if (item.rarity === 'rare') {
    return MODAL_GLOW_PRESETS.indigo;
  }
  if (item.rarity === 'uncommon') {
    return MODAL_GLOW_PRESETS.emerald;
  }

  switch (authenticCategory || item.category) {
    case 'Relic Weapon Material':
      return MODAL_GLOW_PRESETS.purple;
    case 'Raid Totem & Token':
      return MODAL_GLOW_PRESETS.indigo;
    case 'Gear & Glamour':
      return MODAL_GLOW_PRESETS.rose;
    case 'Currency & Scrip':
    case 'Allied Society Token':
    case 'Crafting Material':
      return MODAL_GLOW_PRESETS.amber;
    case 'Food & Tincture':
    case 'Housing & Furnishing':
      return MODAL_GLOW_PRESETS.emerald;
    case 'Music & Orchestrion':
      return MODAL_GLOW_PRESETS.fuchsia;
    case 'Custom Delivery & Quest':
      return MODAL_GLOW_PRESETS.sky;
    case 'Materia & Catalyst':
      return MODAL_GLOW_PRESETS.cyan;
    case 'Miscellany & Salvage':
    default:
      return MODAL_GLOW_PRESETS.teal;
  }
}
