import { VendorPurchaseUtility } from '../types/ffxiv';

export const COMMON_FFXIV_PLACE_NAMES: Record<number, string> = {
  28: 'Limsa Lominsa Upper Decks',
  29: 'Limsa Lominsa Lower Decks',
  40: "Ul'dah - Steps of Nald",
  41: "Ul'dah - Steps of Thal",
  52: 'New Gridania',
  53: 'Old Gridania',
  67: 'Mor Dhona',
  478: 'Idyllshire',
  564: 'Ebony Stalls',
  646: 'Sapphire Avenue Exchange',
  1677: "Rhalgr's Reach",
  2082: 'Idyllshire',
  2107: 'Foundation',
  2301: 'The Pillars',
  2317: 'The Jeweled Crozier',
  2403: "Rhalgr's Reach",
  2404: 'Kugane',
  2405: 'Eulmore',
  2414: 'Eureka Anemos',
  2415: 'Port Surgate',
  2462: 'Eureka Pagos',
  2463: 'Icepoint',
  2530: 'Eureka Pyros',
  2532: 'Flurry',
  2545: 'Eureka Hydatos',
  2876: 'Central Point',
  2951: 'The Crystarium',
  2952: 'Eulmore',
  3145: 'The Crystarium',
  3264: 'Nightsoil Pots',
  3371: 'The Gangway',
  3534: 'Bozjan Southern Front',
  3536: 'Southern Entrenchment',
  3562: 'Old Sharlayan',
  3662: 'Zadnor',
  3664: 'Camp Vrdelnis',
  3706: 'Old Sharlayan',
  3707: 'Radz-at-Han',
  3801: 'Phenomenon',
  3815: 'The Agora',
  3873: 'East Balshahn Bazaar',
  4158: 'Tuliyollal',
  4503: 'Solution Nine',
  4504: 'Tuliyollal',
  4537: "Xbalyav Ty'e",
  4647: 'Nexus Arcade',
  4927: 'Expedition Base Camp',
  4932: 'South Horn',
  5571: 'North Horn Base Camp',
  5577: 'North Horn',
};

export const PHOENIX_DOWN_STARTING_VENDORS: VendorPurchaseUtility[] = [
  {
    npc: 'Bango Zango',
    shopName: 'Merchant & Mender',
    zone: 'Limsa Lominsa Lower Decks',
    coords: '(X: 9.9, Y: 11.4)',
    location: 'Limsa Lominsa Lower Decks (X: 9.9, Y: 11.4)',
    gilCost: 250,
  },
  {
    npc: 'Maisenta',
    shopName: 'Merchant & Mender',
    zone: 'New Gridania',
    coords: '(X: 11.5, Y: 11.2)',
    location: 'New Gridania (X: 11.5, Y: 11.2)',
    gilCost: 250,
  },
  {
    npc: 'Roarich',
    shopName: 'Merchant & Mender',
    zone: "Ul'dah - Steps of Nald",
    coords: '(X: 10.6, Y: 9.5)',
    location: "Ul'dah - Steps of Nald (X: 10.6, Y: 9.5)",
    gilCost: 250,
  },
];

export type FFXIVExpansionCode = 'ARR' | 'HW' | 'SB' | 'ShB' | 'EW' | 'DT';

export interface VendorSectionGroup {
  id: string;
  title: string;
  vendors: VendorPurchaseUtility[];
}

export function isFieldOperationZone(zoneName: string): boolean {
  const z = (zoneName || '').toLowerCase().trim();
  if (!z) return false;
  return (
    z === 'bozjan southern front' ||
    z === 'zadnor' ||
    z === 'gangos' ||
    z.startsWith('eureka ') ||
    z === 'north horn' ||
    z === 'south horn' ||
    z.includes('occult crescent') ||
    z === 'the diadem' ||
    z === 'sinus ardorum' ||
    z === 'phaenna' ||
    z === 'oizys' ||
    z === 'auxesia'
  );
}

export function getVendorZoneExpansion(zoneName: string): FFXIVExpansionCode | null {
  const z = (zoneName || '').toLowerCase().trim();
  if (!z || z === 'unknown zone' || z === 'city & field vendors') return null;

  // Dawntrail (7.x)
  if (
    z === 'tuliyollal' ||
    z === 'solution nine' ||
    z === 'north horn' ||
    z === 'south horn' ||
    z.includes('occult crescent') ||
    z === 'urqopacha' ||
    z === "kozama'uka" ||
    z === "yak t'el" ||
    z === 'shaaloani' ||
    z === 'heritage found' ||
    z === 'living memory' ||
    z === 'sinus ardorum' ||
    z === 'phaenna' ||
    z === 'oizys' ||
    z === 'auxesia'
  ) {
    return 'DT';
  }

  // Endwalker (6.x)
  if (
    z === 'old sharlayan' ||
    z === 'radz-at-han' ||
    z === 'labyrinthos' ||
    z === 'thavnair' ||
    z === 'garlemald' ||
    z === 'mare lamentorum' ||
    z === 'elpis' ||
    z === 'ultima thule' ||
    z === 'empyreum' ||
    z.includes('ingleside')
  ) {
    return 'EW';
  }

  // Shadowbringers (5.x)
  if (
    z === 'the crystarium' ||
    z === 'eulmore' ||
    z === 'lakeland' ||
    z === 'kholusia' ||
    z === 'amh araeng' ||
    z === 'il mheg' ||
    z === "the rak'tika greatwood" ||
    z === 'the tempest' ||
    z === 'bozjan southern front' ||
    z === 'zadnor' ||
    z === 'gangos' ||
    z === 'the firmament' ||
    z === 'the endeavor'
  ) {
    return 'ShB';
  }

  // Stormblood (4.x)
  if (
    z === 'kugane' ||
    z === "rhalgr's reach" ||
    z === 'the fringes' ||
    z === 'the peaks' ||
    z === 'the lochs' ||
    z === 'the ruby sea' ||
    z === 'yanxia' ||
    z === 'the azim steppe' ||
    z.startsWith('eureka ') ||
    z === 'shirogane' ||
    z.includes('kobai goten')
  ) {
    return 'SB';
  }

  // Heavensward (3.x)
  if (
    z === 'foundation' ||
    z === 'the pillars' ||
    z === 'idyllshire' ||
    z === 'coerthas western highlands' ||
    z === 'the sea of clouds' ||
    z === 'azys lla' ||
    z === 'the dravanian forelands' ||
    z === 'the dravanian hinterlands' ||
    z === 'the churning mists' ||
    z === 'the diadem'
  ) {
    return 'HW';
  }

  // A Realm Reborn (2.x)
  if (
    z.startsWith('limsa lominsa') ||
    z.includes('gridania') ||
    z.includes("ul'dah") ||
    z === 'steps of nald' ||
    z === 'steps of thal' ||
    z === 'mor dhona' ||
    z === "revenant's toll" ||
    z.includes('la noscea') ||
    z.includes('shroud') ||
    z.includes('thanalan') ||
    z === 'coerthas central highlands' ||
    z === 'the gold saucer' ||
    z === 'the waking sands' ||
    z === "wolves' den pier" ||
    z === 'mist' ||
    z.includes('lavender beds') ||
    z.includes('the goblet') ||
    z.includes('topmast') ||
    z.includes('lily hills') ||
    z.includes("sultana's breath") ||
    z === 'starlight stalls'
  ) {
    return 'ARR';
  }

  return null;
}

export function getVendorHubTier(zoneName: string): number {
  const z = (zoneName || '').toLowerCase().trim();
  if (!z || z === 'unknown zone' || z === 'city & field vendors') return 9;

  // Tier 0: Starting Cities (ARR Major Hubs)
  if (
    z.startsWith('limsa lominsa') ||
    z.includes('gridania') ||
    z.includes("ul'dah") ||
    z === 'steps of nald' ||
    z === 'steps of thal'
  ) {
    return 0;
  }

  // Tier 1: Dawntrail Major Hubs
  if (z === 'tuliyollal' || z === 'solution nine') return 1;

  // Tier 2: Endwalker Major Hubs
  if (z === 'old sharlayan' || z === 'radz-at-han') return 2;

  // Tier 3: Shadowbringers Major Hubs
  if (z === 'the crystarium' || z === 'eulmore') return 3;

  // Tier 4: Stormblood Major Hubs
  if (z === 'kugane' || z === "rhalgr's reach") return 4;

  // Tier 5: Heavensward Major Hubs
  if (z === 'foundation' || z === 'the pillars' || z === 'idyllshire') return 5;

  // Tier 6: ARR Endgame Hub
  if (z === 'mor dhona' || z === "revenant's toll") return 6;

  // Tier 7: Field Operations (Eureka, Bozja/Zadnor, Occult Crescent, Diadem, Cosmic Exploration)
  if (isFieldOperationZone(z)) return 7;

  // Tier 8: Residential Districts & Housing Wards
  if (
    z === 'mist' ||
    z.includes('lavender beds') ||
    z.includes('the goblet') ||
    z === 'shirogane' ||
    z === 'empyreum' ||
    z.includes('topmast') ||
    z.includes('lily hills') ||
    z.includes("sultana's breath") ||
    z.includes('kobai goten') ||
    z.includes('ingleside') ||
    z.includes('apartment') ||
    z.includes('housing')
  ) {
    return 8;
  }

  // Tier 7.5: General Field Zones & Outposts
  return 7.5;
}

export function getVendorSectionMeta(zoneName: string): { id: string; title: string } {
  const tier = getVendorHubTier(zoneName);
  if (tier === 0) return { id: 'starting-cities', title: 'Starting Cities' };
  if (tier >= 1 && tier <= 6) return { id: 'expansion-hubs', title: 'Expansion Hubs' };
  if (tier === 7) return { id: 'field-operations', title: 'Field Operations' };
  if (tier === 7.5) return { id: 'field-zones', title: 'Field Zones & Outposts' };
  if (tier === 8) return { id: 'residential-districts', title: 'Residential Districts' };
  return { id: 'other-locations', title: 'Other Locations' };
}

export function groupSortedVendors(vendors: VendorPurchaseUtility[]): VendorSectionGroup[] {
  const groups = new Map<string, VendorSectionGroup>();
  for (const vendor of vendors) {
    const parts = splitVendorLocationParts(vendor);
    const meta = getVendorSectionMeta(parts.zone);
    let group = groups.get(meta.id);
    if (!group) {
      group = { id: meta.id, title: meta.title, vendors: [] };
      groups.set(meta.id, group);
    }
    group.vendors.push(vendor);
  }
  return Array.from(groups.values());
}

export function splitVendorLocationParts(v: VendorPurchaseUtility): {
  zone: string;
  subArea?: string;
  coords?: string;
} {
  if (v.zone && v.zone.trim()) {
    return {
      zone: v.zone.trim(),
      subArea: v.subArea?.trim() || undefined,
      coords: v.coords?.trim() || undefined,
    };
  }

  let rest = (v.location || '').trim();
  let coords: string | undefined;
  const coordsMatch = rest.match(/(\(X:\s*[\d.]+,\s*Y:\s*[\d.]+\))\s*$/i);
  if (coordsMatch) {
    coords = coordsMatch[1];
    rest = rest.slice(0, coordsMatch.index).trim();
  }

  let subArea: string | undefined;
  const subMatch = rest.match(/\(([^)]+)\)\s*$/);
  if (subMatch && !/^X:/i.test(subMatch[1])) {
    subArea = subMatch[1].trim();
    rest = rest.slice(0, subMatch.index).trim();
  }

  return {
    zone: rest || 'Unknown Zone',
    subArea,
    coords,
  };
}

function normalizeZoneKey(zone: string): string {
  return zone
    .toLowerCase()
    .replace(/ul'dah:\s*/g, "ul'dah - ")
    .replace(/\s+/g, ' ')
    .trim();
}

export function mergeAndSortVendors(
  ...lists: Array<VendorPurchaseUtility[] | undefined>
): VendorPurchaseUtility[] {
  const byKey = new Map<string, VendorPurchaseUtility>();

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      if (!raw || !raw.npc) continue;
      const parts = splitVendorLocationParts(raw);
      const zoneNorm = normalizeZoneKey(parts.zone);
      const npcNorm = raw.npc.trim().toLowerCase();
      const coordsNorm = (parts.coords || '').toLowerCase();
      // If NPC name is generic (e.g. "Junkmonger"), include coords in key so multiple wards/outposts stay distinct
      const isGenericNpc =
        npcNorm === 'junkmonger' ||
        npcNorm === 'merchant & mender' ||
        npcNorm === 'independent merchant' ||
        npcNorm === 'housing merchant' ||
        npcNorm === 'expedition provisioner' ||
        npcNorm === 'resistance provisioner' ||
        npcNorm === 'expedition supplier';
      const dedupeKey = isGenericNpc
        ? `${npcNorm}|${zoneNorm}|${coordsNorm}`
        : `${npcNorm}|${zoneNorm}`;

      const normalized: VendorPurchaseUtility = {
        npc: raw.npc.trim(),
        ...(raw.shopName?.trim() ? { shopName: raw.shopName.trim() } : {}),
        zone: parts.zone,
        ...(parts.subArea ? { subArea: parts.subArea } : {}),
        ...(parts.coords ? { coords: parts.coords } : {}),
        location: [parts.zone, parts.subArea ? `(${parts.subArea})` : '', parts.coords || '']
          .filter(Boolean)
          .join(' '),
        gilCost: Number(raw.gilCost || 0),
      };

      const existing = byKey.get(dedupeKey);
      if (!existing) {
        byKey.set(dedupeKey, normalized);
      } else {
        byKey.set(dedupeKey, {
          ...existing,
          shopName: existing.shopName || normalized.shopName,
          subArea: existing.subArea || normalized.subArea,
          coords: existing.coords || normalized.coords,
          location: existing.coords ? existing.location : normalized.location,
          gilCost: normalized.gilCost > 0 ? normalized.gilCost : existing.gilCost,
        });
      }
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const zoneA = a.zone || 'Unknown Zone';
    const zoneB = b.zone || 'Unknown Zone';
    const tierDiff = getVendorHubTier(zoneA) - getVendorHubTier(zoneB);
    if (tierDiff !== 0) return tierDiff;
    const zoneDiff = zoneA.localeCompare(zoneB);
    if (zoneDiff !== 0) return zoneDiff;
    const subDiff = (a.subArea || '').localeCompare(b.subArea || '');
    if (subDiff !== 0) return subDiff;
    return a.npc.localeCompare(b.npc);
  });
}
