import { getApiUrl } from '../services/apiConfig';

// Authentic FFXIV XIVAPI v2 Action & Fragment/Logogram/Material Icon IDs
// Verified against https://v2.xivapi.com/api/search?sheets=Action|Item

export const FIELD_ACTION_ICON_IDS: Record<string, number> = {
  // Bozja & Zadnor Lost Actions (48)
  lost_slash: 64674,
  lost_death: 64675,
  lost_focus: 64670,
  lost_font_magic: 64671,
  lost_font_power: 64673,
  lost_font_skill: 64672,
  lost_flare_star: 64735,
  lost_chainspell: 64746,
  lost_assassination: 64747,
  lost_seraph_strike: 64737,
  lost_dervish: 64739,
  lost_rend_armor: 64736,
  lost_burst: 64742,
  lost_rampage: 64743,
  lost_blood_rage: 64754,
  lost_excellence: 64752,
  lost_banish_iii: 64658,
  lost_protect: 64665,
  lost_shell: 64666,
  lost_manawall: 64659,
  lost_reflect: 64667,
  lost_stoneskin: 64668,
  lost_incense: 64687,
  lost_protect_ii: 64748,
  lost_shell_ii: 64749,
  lost_bubble: 64750,
  lost_aethershield: 64738,
  lost_stoneskin_ii: 64741,
  banner_firm_resolve: 64679,
  lost_cure: 64682,
  lost_cure_ii: 64683,
  lost_cure_iii: 64684,
  lost_cure_iv: 64685,
  lost_arise: 64686,
  lost_sacrifice: 64734,
  lost_full_cure: 64753,
  essence_martialist: 64698,
  essence_skirmisher: 64704,
  essence_ordained: 64703,
  essence_beast: 64710,
  deep_essence_martialist: 64713,
  pure_essence_elder: 64728,
  pure_essence_duelist: 64729,
  pure_essence_fiendhunter: 64730,
  pure_essence_divine: 64732,
  resistance_reraiser: 64692,
  resistance_medikit: 64695,
  lodestone_bozja: 64740,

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
  return [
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
