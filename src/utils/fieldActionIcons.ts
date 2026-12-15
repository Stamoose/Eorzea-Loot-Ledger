import { getApiUrl } from '../services/apiConfig';
import { getLocalIconUrl } from './iconUrlResolver';

// Authentic FFXIV XIVAPI v2 Action & Fragment/Logogram/Material Icon IDs
// Verified against https://v2.xivapi.com/api/search?sheets=Action|Item

export const FIELD_ACTION_ICON_IDS: Record<string, number> = {
  // Bozja & Zadnor Lost Actions (all 99 MYCTemporaryItem actions)
  lost_paralyze_iii: 64657,
  lost_banish_iii: 64658,
  lost_manawall: 64659,
  lost_dispel: 64660,
  lost_stealth: 64661,
  lost_spellforge: 64662,
  lost_steelsting: 64663,
  lost_swift: 64664,
  lost_protect: 64665,
  lost_shell: 64666,
  lost_reflect: 64667,
  lost_stoneskin: 64668,
  lost_bravery: 64669,
  lost_focus: 64670,
  lost_font_magic: 64671,
  lost_font_skill: 64672,
  lost_font_power: 64673,
  lost_slash: 64674,
  lost_death: 64675,
  banner_noble_ends: 64676,
  banner_honored_sacrifice: 64677,
  banner_tireless_conviction: 64678,
  banner_firm_resolve: 64679,
  banner_solemn_clarity: 64680,
  banner_honed_acuity: 64681,
  lost_cure: 64682,
  lost_cure_ii: 64683,
  lost_cure_iii: 64684,
  lost_cure_iv: 64685,
  lost_arise: 64686,
  lost_incense: 64687,
  lost_fair_trade: 64688,
  mimic: 64689,
  dynamis_dice: 64690,
  resistance_phoenix: 64691,
  resistance_reraiser: 64692,
  resistance_potion_kit: 64693,
  resistance_ether_kit: 64694,
  resistance_medikit: 64695,
  resistance_potion: 64696,
  essence_aetherweaver: 64697,
  essence_martialist: 64698,
  essence_savior: 64699,
  essence_veteran: 64700,
  essence_platebearer: 64701,
  essence_guardian: 64702,
  essence_ordained: 64703,
  essence_skirmisher: 64704,
  essence_watcher: 64705,
  essence_profane: 64706,
  essence_irregular: 64707,
  essence_breathtaker: 64708,
  essence_bloodsucker: 64709,
  essence_beast: 64710,
  essence_templar: 64711,
  deep_essence_aetherweaver: 64712,
  deep_essence_martialist: 64713,
  deep_essence_savior: 64714,
  deep_essence_veteran: 64715,
  deep_essence_platebearer: 64716,
  deep_essence_guardian: 64717,
  deep_essence_ordained: 64718,
  deep_essence_skirmisher: 64719,
  deep_essence_watcher: 64720,
  deep_essence_profane: 64721,
  deep_essence_irregular: 64722,
  deep_essence_breathtaker: 64723,
  deep_essence_bloodsucker: 64724,
  deep_essence_beast: 64725,
  deep_essence_templar: 64726,
  lost_perception: 64733,
  lost_sacrifice: 64734,
  pure_essence_gambler: 64727,
  pure_essence_elder: 64728,
  pure_essence_duelist: 64729,
  pure_essence_fiendhunter: 64730,
  pure_essence_indomitable: 64731,
  pure_essence_divine: 64732,
  lost_flare_star: 64735,
  lost_rend_armor: 64736,
  lost_seraph_strike: 64737,
  lost_aethershield: 64738,
  lost_dervish: 64739,
  lodestone_bozja: 64740,
  lost_stoneskin_ii: 64741,
  lost_burst: 64742,
  lost_rampage: 64743,
  light_curtain: 64744,
  lost_reraise: 64745,
  lost_chainspell: 64746,
  lost_assassination: 64747,
  lost_protect_ii: 64748,
  lost_shell_ii: 64749,
  lost_bubble: 64750,
  lost_impetus: 64751,
  lost_excellence: 64752,
  lost_full_cure: 64753,
  lost_blood_rage: 64754,
  resistance_elixir: 64755,


  // Eureka Logos Actions (56)
  logos_01: 64601,
  logos_02: 64602,
  logos_03: 64603,
  logos_04: 64629,
  logos_05: 64614,
  logos_06: 64623,
  logos_07: 64644,
  logos_08: 64612,
  logos_09: 64634,
  logos_10: 64645,
  logos_11: 64620,
  logos_12: 64624,
  logos_13: 64605,
  logos_14: 64630,
  logos_15: 64617,
  logos_16: 64619,
  logos_17: 64613,
  logos_18: 64631,
  logos_19: 64604,
  logos_20: 64611,
  logos_21: 64616,
  logos_22: 64621,
  logos_23: 64606,
  logos_24: 64625,
  logos_25: 64610,
  logos_26: 64648,
  logos_27: 64650,
  logos_28: 64649,
  logos_29: 64609,
  logos_30: 64608,
  logos_31: 64655,
  logos_32: 64654,
  logos_33: 64653,
  logos_34: 64652,
  logos_35: 64607,
  logos_36: 64632,
  logos_37: 64633,
  logos_38: 64656,
  logos_39: 64636,
  logos_40: 64637,
  logos_41: 64646,
  logos_42: 64635,
  logos_43: 64647,
  logos_44: 64641,
  logos_45: 64615,
  logos_46: 64642,
  logos_47: 64622,
  logos_48: 64638,
  logos_49: 64639,
  logos_50: 64640,
  logos_51: 64618,
  logos_52: 64651,
  logos_53: 64626,
  logos_54: 64627,
  logos_55: 64628,
  logos_56: 64643,
};

export interface FieldMaterialIconMeta {
  itemId: number;
  iconId: number;
}

export const FIELD_MATERIAL_ICON_META: Record<string, FieldMaterialIconMeta> = {
  // Occult Crescent (Dawntrail 7.25+)
  'Enlightenment Silver Piece': { itemId: 45043, iconId: 65119 },
  'Enlightenment Gold Piece': { itemId: 45044, iconId: 65118 },
  Sanguinite: { itemId: 47868, iconId: 21467 },
  'Occult Coffer': { itemId: 47740, iconId: 26527 },
  'Aetherspun Silver': { itemId: 47864, iconId: 21656 },
  'Aetherspun Gold': { itemId: 47866, iconId: 21657 },
  'Aetherial Fixative': { itemId: 47865, iconId: 22653 },
  'X-Fixative': { itemId: 47867, iconId: 22659 },
  'Verdigris Demiatma': { itemId: 47745, iconId: 26035 },
  'Azurite Demiatma': { itemId: 47744, iconId: 26025 },
  'Malachite Demiatma': { itemId: 47746, iconId: 26034 },
  'Realgar Demiatma': { itemId: 47747, iconId: 26026 },
  'Orpiment Demiatma': { itemId: 47749, iconId: 26029 },
  'Caput Mortuum Demiatma': { itemId: 47748, iconId: 26027 },

  // Bozja & Zadnor Currencies & Resistance Relic Memories
  'Bozjan Cluster': { itemId: 31135, iconId: 65082 },
  'Bozjan Silver Coin': { itemId: 32179, iconId: 26326 },
  'Bozjan Gold Coin': { itemId: 32180, iconId: 26325 },
  'Bozjan Mythril Coin': { itemId: 33886, iconId: 26330 },
  'Bozjan Platinum Coin': { itemId: 33796, iconId: 26329 },
  'Tortured Memory of the Dying': { itemId: 31573, iconId: 20038 },
  'Sorrowful Memory of the Dying': { itemId: 31574, iconId: 20039 },
  'Harrowing Memory of the Dying': { itemId: 31575, iconId: 20040 },
  'Bitter Memory of the Dying': { itemId: 31576, iconId: 20041 },
  'Loathsome Memory of the Dying': { itemId: 32956, iconId: 20020 },
  'Timeworn Artifact': { itemId: 32959, iconId: 26597 },
  'Haunting Memory of the Dying': { itemId: 32957, iconId: 20017 },
  'Vexatious Memory of the Dying': { itemId: 32958, iconId: 20042 },
  'Raw Emotion': { itemId: 33767, iconId: 20027 },

  // Bozja Forgotten Fragments (all 36)
  'Forgotten Fragment of Caution': { itemId: 30884, iconId: 20043 },
  'Forgotten Fragment of Preparation': { itemId: 30885, iconId: 20043 },
  'Forgotten Fragment of Skill': { itemId: 30886, iconId: 20043 },
  'Forgotten Fragment of Ingenuity': { itemId: 30887, iconId: 20043 },
  'Forgotten Fragment of Care': { itemId: 30888, iconId: 20043 },
  'Forgotten Fragment of Awakening': { itemId: 30889, iconId: 20043 },
  'Forgotten Fragment of Support': { itemId: 30890, iconId: 20043 },
  'Forgotten Fragment of Violence': { itemId: 30891, iconId: 20043 },
  'Forgotten Fragment of Resolve': { itemId: 30892, iconId: 20043 },
  'Forgotten Fragment of Compassion': { itemId: 30893, iconId: 20043 },
  'Forgotten Fragment of Superstition': { itemId: 30894, iconId: 20043 },
  'Forgotten Fragment of Mastery': { itemId: 30895, iconId: 20043 },
  'Forgotten Fragment of Sagacity': { itemId: 30896, iconId: 20043 },
  'Forgotten Fragment of Becoming': { itemId: 30897, iconId: 20043 },
  'Forgotten Fragment of Transcendence': { itemId: 30898, iconId: 20043 },
  'Forgotten Fragment of Caprice': { itemId: 30899, iconId: 20043 },
  'Forgotten Fragment of Observation': { itemId: 32162, iconId: 20044 },
  'Forgotten Fragment of Deception': { itemId: 32163, iconId: 20044 },
  'Forgotten Fragment of Loss': { itemId: 32164, iconId: 20044 },
  'Forgotten Fragment of Clarity': { itemId: 32165, iconId: 20044 },
  'Forgotten Fragment of Contention': { itemId: 32831, iconId: 20044 },
  'Forgotten Fragment of Finesse': { itemId: 32832, iconId: 20044 },
  'Forgotten Fragment of Fortitude': { itemId: 32833, iconId: 20044 },
  'Forgotten Fragment of Divinity': { itemId: 32834, iconId: 20044 },
  'Forgotten Fragment of History': { itemId: 33768, iconId: 20045 },
  'Forgotten Fragment of Rage': { itemId: 33769, iconId: 20045 },
  'Forgotten Fragment of Ferocity': { itemId: 33770, iconId: 20045 },
  'Forgotten Fragment of Moonlight': { itemId: 33771, iconId: 20045 },
  'Forgotten Fragment of Hope': { itemId: 33772, iconId: 20045 },
  'Forgotten Fragment of Artistry': { itemId: 33773, iconId: 20045 },
  'Forgotten Fragment of Desperation': { itemId: 33774, iconId: 20045 },
  'Forgotten Fragment of Tenacity': { itemId: 33775, iconId: 20045 },
  'Forgotten Fragment of Inspiration': { itemId: 33776, iconId: 20045 },
  'Forgotten Fragment of Heroism': { itemId: 33777, iconId: 20045 },
  'Forgotten Fragment of Revelation': { itemId: 33778, iconId: 20045 },
  'Forgotten Fragment of Cunning': { itemId: 33779, iconId: 20045 },

  // Eureka Crystals, Boss Drops & Lockboxes
  'Protean Crystal': { itemId: 21801, iconId: 20029 },
  'Anemos Crystal': { itemId: 21803, iconId: 20028 },
  'Pagos Crystal': { itemId: 22976, iconId: 20030 },
  'Frosted Protean Crystal': { itemId: 23309, iconId: 20031 },
  "Louhi's Ice": { itemId: 22975, iconId: 21266 },
  'Pyros Crystal': { itemId: 24124, iconId: 20032 },
  "Penthesilea's Flame": { itemId: 24123, iconId: 25911 },
  'Hydatos Crystal': { itemId: 24807, iconId: 20037 },
  'Crystalline Scale': { itemId: 24806, iconId: 22265 },
  'Eureka Fragment': { itemId: 24808, iconId: 26544 },
  'Anemos Lockbox': { itemId: 22508, iconId: 25997 },
  'Pagos Lockbox': { itemId: 23142, iconId: 25997 },
  'Cold-warped Lockbox': { itemId: 23379, iconId: 26531 },
  'Pyros Lockbox': { itemId: 24141, iconId: 25997 },
  'Heat-warped Lockbox': { itemId: 24142, iconId: 26531 },
  'Hydatos Lockbox': { itemId: 24848, iconId: 25997 },
  'Moisture-warped Lockbox': { itemId: 24849, iconId: 26531 },

  // Eureka Unidentified Logograms (all 9)
  'Conceptual Logogram': { itemId: 24007, iconId: 20034 },
  'Fundamental Logogram': { itemId: 24008, iconId: 20035 },
  'Curative Logogram': { itemId: 24009, iconId: 20036 },
  'Offensive Logogram': { itemId: 24010, iconId: 20036 },
  'Protective Logogram': { itemId: 24011, iconId: 20036 },
  'Tactical Logogram': { itemId: 24012, iconId: 20036 },
  'Mitigative Logogram': { itemId: 24013, iconId: 20036 },
  'Inimical Logogram': { itemId: 24014, iconId: 20036 },
  'Obscure Logogram': { itemId: 24809, iconId: 20036 },
};

const FIELD_MATERIAL_META_BY_LOWER = new Map<string, FieldMaterialIconMeta>();
for (const [matName, meta] of Object.entries(FIELD_MATERIAL_ICON_META)) {
  FIELD_MATERIAL_META_BY_LOWER.set(matName.trim().toLowerCase(), meta);
}

export function getFieldMaterialMetaByName(materialName?: string | null): FieldMaterialIconMeta | null {
  if (!materialName) return null;
  return FIELD_MATERIAL_META_BY_LOWER.get(materialName.trim().toLowerCase()) || null;
}

export function buildXivIconUrlChain(iconId: number): string[] {
  if (!iconId || iconId <= 0) return [];
  const folder = String(Math.floor(iconId / 1000) * 1000).padStart(6, '0');
  const padded = String(iconId).padStart(6, '0');
  const localUrl = getLocalIconUrl(iconId);
  return [
    ...(localUrl ? [localUrl] : []),
    `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}_hr1.tex`)}&format=png`,
    getApiUrl(`/api/icon?id=${iconId}`),
    `https://v2.xivapi.com/api/asset?path=${encodeURIComponent(`ui/icon/${folder}/${padded}.tex`)}&format=png`,
    `https://xivapi.com/i/${folder}/${padded}.png`,
  ];
}

export function getPrimaryFieldActionIconUrl(actionId: string): string | null {
  const iconId = FIELD_ACTION_ICON_IDS[actionId];
  return iconId ? buildXivIconUrlChain(iconId)[0] : null;
}

export function getPrimaryFieldMaterialIconUrl(materialName: string): string | null {
  const meta = getFieldMaterialMetaByName(materialName);
  return meta ? buildXivIconUrlChain(meta.iconId)[0] : null;
}

const statusBaseIconCache = new Map<string, { iconId: number; fallbackPath?: string }>();
const statusBaseIconPending = new Map<
  string,
  Promise<{ iconId: number; fallbackPath?: string }>
>();

function extractIconIdFromPath(path?: string | null): number {
  if (!path) return 0;
  const match = path.match(/\/(\d{6})(?:_hr1)?\.(?:png|tex)$/i);
  return match ? Number(match[1]) : 0;
}

function getStackIconOffset(stacks?: number | null): number {
  if (typeof stacks !== 'number' || !Number.isFinite(stacks) || stacks <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(9, Math.floor(stacks) - 1));
}

async function resolveXivStatusBaseIcon(
  statusName: string
): Promise<{ iconId: number; fallbackPath?: string }> {
  const trimmed = statusName.trim();
  const normalized = trimmed.toLowerCase();
  if (!normalized) return { iconId: 0 };

  const cached = statusBaseIconCache.get(normalized);
  if (cached) return cached;

  const existing = statusBaseIconPending.get(normalized);
  if (existing) return existing;

  const task = (async (): Promise<{ iconId: number; fallbackPath?: string }> => {
    let anySucceeded = false;

    // 1. Query XIVAPI Status search endpoint by exact name
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(
          `https://xivapi.com/search?indexes=Status&string=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          anySucceeded = true;
          const data = (await res.json()) as {
            Results?: Array<{ Name?: string; Icon?: string; IconID?: number }>;
          };
          const exact = (data.Results || []).find(
            (entry) => entry.Name?.trim().toLowerCase() === normalized
          );
          if (exact) {
            const numericId =
              typeof exact.IconID === 'number' && exact.IconID > 0
                ? exact.IconID
                : extractIconIdFromPath(exact.Icon);
            if (numericId > 0) {
              const resolved = { iconId: numericId };
              statusBaseIconCache.set(normalized, resolved);
              return resolved;
            }
            if (typeof exact.Icon === 'string' && exact.Icon.startsWith('/')) {
              const resolved = { iconId: 0, fallbackPath: `https://xivapi.com${exact.Icon}` };
              statusBaseIconCache.set(normalized, resolved);
              return resolved;
            }
          }
        }
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      // Fall through to XIVAPI v2 Status search
    }

    // 2. Fallback to XIVAPI v2 Status sheet exact query
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      try {
        const query = `Name="${trimmed}"`;
        const res = await fetch(
          `https://v2.xivapi.com/api/search?sheets=Status&query=${encodeURIComponent(query)}&fields=Name,Icon`,
          { signal: controller.signal }
        );
        if (res.ok) {
          anySucceeded = true;
          const data = (await res.json()) as {
            results?: Array<{
              fields?: {
                Name?: string;
                Icon?: { id?: number; path?: string; path_hr1?: string };
              };
            }>;
          };
          const exact = (data.results || []).find(
            (entry) => entry.fields?.Name?.trim().toLowerCase() === normalized
          );
          const iconObj = exact?.fields?.Icon;
          const numericId =
            typeof iconObj?.id === 'number' && iconObj.id > 0
              ? iconObj.id
              : extractIconIdFromPath(iconObj?.path_hr1 || iconObj?.path);
          if (numericId > 0) {
            const resolved = { iconId: numericId };
            statusBaseIconCache.set(normalized, resolved);
            return resolved;
          }
        }
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      // Return empty result so custom inline Ray SVG emblem displays cleanly
    }

    if (anySucceeded) {
      statusBaseIconCache.set(normalized, { iconId: 0 });
    }
    return { iconId: 0 };
  })().finally(() => {
    statusBaseIconPending.delete(normalized);
  });

  statusBaseIconPending.set(normalized, task);
  return task;
}

export async function fetchXivStatusIconUrlsByExactName(
  statusName: string,
  stacks?: number | null
): Promise<string[]> {
  const base = await resolveXivStatusBaseIcon(statusName);
  if (base.iconId > 0) {
    const offset = getStackIconOffset(stacks);
    return buildXivIconUrlChain(base.iconId + offset);
  }
  return base.fallbackPath ? [base.fallbackPath] : [];
}
