import { FFXIVItem, QuestUtility, TradeInUtility, VendorPurchaseUtility } from '../types/ffxiv';
import { RAID_TIER_CATALOG } from '../data/raidGearData';
import { CURRENCY_CHEAT_SHEET_DATA } from '../data/currencyCheatSheetData';
import { ALL_REPLIC_PROJECTS } from '../data/relicProjectsData';
import { DOH_DOL_RELIC_SERIES, EX_TRIAL_TOTEMS } from '../data/completionistMatrixData';
import { PHOENIX_DOWN_STARTING_VENDORS } from './vendorSortHelper';

export interface CatalogCrossRef {
  sourceLabel: string;
  utilityReason: string;
  descriptionFallback?: string;
  tradeIns?: TradeInUtility[];
  vendors?: VendorPurchaseUtility[];
  quests?: QuestUtility[];
  isUntradable?: boolean;
  expansion?: FFXIVItem['utility']['expansion'];
  patchVersion?: string;
}

/**
 * Strips FFXIV UI markup tags (such as <SoftHyphen/>, <Highlight>, <UIForeground>,
 * <UIGlow>, <If(...)>, <br/>, etc.) and normalizes whitespace into clean plain text.
 */
export function stripFFXIVDescriptionMarkup(rawText?: string | null): string {
  if (!rawText || typeof rawText !== 'string') return '';

  const cleaned = rawText
    // Soft hyphens join split syllables without adding a space or dash
    .replace(/<\s*SoftHyphen\s*\/?\s*>/gi, '')
    // Non-breaking space / indent tags become a space
    .replace(/<\s*(NonBreakingSpace|Indent|Tab)\s*\/?\s*>/gi, ' ')
    // Explicit line breaks become spaces for clean card display
    .replace(/<\s*br\s*\/?\s*>/gi, ' ')
    // Strip any remaining FFXIV / XML markup tags while keeping inner text
    .replace(/<[^>]+>/g, '')
    // Decode common HTML entities
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&apos;|&#0?39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    // Normalize escaped or raw newlines and excessive whitespace
    .replace(/\\r?\\n/g, ' ')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return cleaned;
}

let byIdIndex: Map<number, CatalogCrossRef> | null = null;
let byNameIndex: Map<string, CatalogCrossRef> | null = null;

function ensureCrossRefIndexes(): {
  byId: Map<number, CatalogCrossRef>;
  byName: Map<string, CatalogCrossRef>;
} {
  if (byIdIndex && byNameIndex) {
    return { byId: byIdIndex, byName: byNameIndex };
  }

  const byId = new Map<number, CatalogCrossRef>();
  const byName = new Map<string, CatalogCrossRef>();

  const register = (
    id: number | undefined,
    name: string | undefined,
    ref: CatalogCrossRef
  ) => {
    if (id && id > 0 && !byId.has(id)) {
      byId.set(id, ref);
    }
    const norm = (name || '').trim().toLowerCase();
    if (norm && !byName.has(norm)) {
      byName.set(norm, ref);
    }
  };

  // 1. Raid Tokens & Turn-In Gear
  for (const tier of RAID_TIER_CATALOG) {
    for (const currency of tier.currencies) {
      const topTurnIn = currency.turnIns[0];
      const rewardSummary = topTurnIn
        ? `Exchanges for ${topTurnIn.gearName}${topTurnIn.rewardIlvl > 0 ? ` (ilvl ${topTurnIn.rewardIlvl})` : ''}`
        : `Exchanges for ${tier.title} rewards`;
      const tradeIns: TradeInUtility[] = currency.turnIns.slice(0, 6).map((t) => ({
        shopName: tier.title,
        npc: tier.vendorNpc,
        location: tier.vendorLocation,
        costsCount: t.costPerTurnIn,
        costCurrency: currency.name,
        rewardItem: t.gearName,
        category: t.slotType === 'Mount / Misc' ? 'Mount' : 'Gear',
      }));

      register(currency.itemId, currency.name, {
        sourceLabel: `${tier.raidType === 'Alliance Raid' ? 'Alliance Raid Coin' : 'Raid Token Exchange'} · ${currency.sourceFloor}`,
        utilityReason: `Drops in ${currency.sourceFloor} (${tier.title}). Trade with ${tier.vendorNpc} at ${tier.vendorLocation} — ${rewardSummary}.`,
        tradeIns,
        isUntradable: true,
        expansion: tier.expansion,
        patchVersion: tier.patchRange,
      });

      for (const t of currency.turnIns) {
        register(undefined, t.gearName, {
          sourceLabel: `${tier.title} Reward`,
          utilityReason: `Trade ${t.costPerTurnIn}x ${currency.name} (${currency.sourceFloor}) with ${tier.vendorNpc} at ${tier.vendorLocation}.`,
          tradeIns: [
            {
              shopName: tier.title,
              npc: tier.vendorNpc,
              location: tier.vendorLocation,
              costsCount: t.costPerTurnIn,
              costCurrency: currency.name,
              rewardItem: t.gearName,
              category: t.slotType === 'Mount / Misc' ? 'Mount' : 'Gear',
            },
          ],
          isUntradable: true,
          expansion: tier.expansion,
          patchVersion: tier.patchRange,
        });
      }
    }
  }

  // 2. Currency Exchange Catalog (Poetics, Scrips, Gemstones, Nuts, Totems, MGP, PvP, Allied Society)
  const expMap: Record<string, FFXIVItem['utility']['expansion']> = {
    Dawntrail: 'Dawntrail',
    Endwalker: 'Endwalker',
    Shadowbringers: 'Shadowbringers',
    Stormblood: 'Stormblood',
    Heavensward: 'Heavensward',
    'A Realm Reborn': 'A Realm Reborn',
  };
  const currencyTokenTrades = new Map<
    string,
    {
      tokenId?: number;
      currencyName: string;
      catName: string;
      shortName: string;
      expansion?: FFXIVItem['utility']['expansion'];
      tradeIns: TradeInUtility[];
    }
  >();

  for (const cat of CURRENCY_CHEAT_SHEET_DATA) {
    for (const ex of cat.exchanges) {
      const tradeCategory: TradeInUtility['category'] =
        ex.category === 'Mount'
          ? 'Mount'
          : ex.category === 'Minion'
          ? 'Minion'
          : ex.category === 'Orchestrion Roll'
          ? 'Orchestrion'
          : ex.category === 'Materia'
          ? 'Materia'
          : ex.category === 'Armor' || ex.category === 'Accessory' || ex.category === 'Weapon'
          ? 'Gear'
          : 'Other';

      const tradeEntry: TradeInUtility = {
        shopName: cat.name,
        npc: ex.vendorName,
        location: `${ex.zone} (${ex.coordinates})`,
        costsCount: ex.costQuantity,
        costCurrency: ex.currencyName || cat.name,
        rewardItem: ex.name,
        category: tradeCategory,
      };

      const ref: CatalogCrossRef = {
        sourceLabel: `${cat.shortName} · ${ex.vendorName}`,
        utilityReason: `Exchange ${ex.costQuantity.toLocaleString()} ${ex.currencyName} with ${ex.vendorName} in ${ex.zone} (${ex.coordinates}).${ex.notes ? ` ${ex.notes}` : ''}`,
        descriptionFallback: ex.description || undefined,
        tradeIns: [tradeEntry],
        expansion: expMap[ex.expansion],
      };

      register(ex.id, ex.name, ref);
      if (ex.representativeItemId || ex.representativeItemName) {
        register(ex.representativeItemId, ex.representativeItemName, ref);
      }

      // Accumulate reverse trade-ins for the currency token itself
      const currName = (ex.currencyName || '').trim();
      if (currName) {
        const currKey = currName.toLowerCase();
        const existing = currencyTokenTrades.get(currKey) || {
          tokenId: ex.currencyTokenId,
          currencyName: currName,
          catName: cat.name,
          shortName: cat.shortName,
          expansion: expMap[ex.expansion],
          tradeIns: [],
        };
        if (!existing.tokenId && ex.currencyTokenId) {
          existing.tokenId = ex.currencyTokenId;
        }
        if (
          existing.tradeIns.length < 12 &&
          !existing.tradeIns.some(
            (t) => t.rewardItem.toLowerCase() === tradeEntry.rewardItem.toLowerCase()
          )
        ) {
          existing.tradeIns.push(tradeEntry);
        }
        currencyTokenTrades.set(currKey, existing);
      }
    }
  }

  for (const [, bucket] of currencyTokenTrades) {
    if (bucket.tradeIns.length === 0) continue;
    const lead = bucket.tradeIns[0];
    register(bucket.tokenId, bucket.currencyName, {
      sourceLabel: `${bucket.shortName} · ${lead.npc}`,
      utilityReason: `Exchange ${bucket.currencyName} with ${lead.npc} in ${lead.location} for rewards such as ${lead.rewardItem}.`,
      tradeIns: bucket.tradeIns,
      isUntradable: true,
      expansion: bucket.expansion,
    });
  }

  // 3. Relic Weapon Projects & Materials (Combat)
  for (const proj of ALL_REPLIC_PROJECTS) {
    for (const req of proj.requirements) {
      const obtainPart =
        req.howToObtain && req.howToObtain.length > 0
          ? `Obtain: ${req.howToObtain.slice(0, 2).join('; ')}. `
          : '';
      const turnInPart = proj.npc ? `Turn in to ${proj.npc} (${proj.location}).` : '';

      register(req.itemId, req.name, {
        sourceLabel: `${proj.category} · ${proj.npc}`,
        utilityReason: `${req.purpose}. ${obtainPart}${turnInPart}`.trim(),
        descriptionFallback: req.description || undefined,
        quests: [
          {
            questName: proj.title,
            type: 'RelicStep',
            npc: proj.npc,
            location: proj.location,
            countNeeded: req.needed,
            notes: req.usedFor || req.purpose,
          },
        ],
        expansion: proj.expansion,
        patchVersion: proj.patchVersion,
      });
    }
  }

  // 4. DoH / DoL Relic Series Requirements
  for (const series of DOH_DOL_RELIC_SERIES) {
    for (const step of series.steps) {
      for (const req of step.requirements) {
        register(req.itemId, req.name, {
          sourceLabel: `${series.title} · Step ${step.stepNumber}`,
          utilityReason: `${req.purpose}. Turn in to ${step.npc} (${step.location}).`,
          quests: [
            {
              questName: `${series.title} — ${step.title}`,
              type: 'RelicStep',
              npc: step.npc,
              location: step.location,
              countNeeded: req.needed,
              notes: req.purpose,
            },
          ],
          expansion: series.expansion,
        });
      }
    }
  }

  // 5. Bozjan Exchange Currencies, Extreme Trial Totems, Deep Dungeon & Special Currencies, and Vendor Staples
  const bozjanCurrencies: Array<{
    id: number;
    name: string;
    patch: string;
    summary: string;
    tradeIns: TradeInUtility[];
  }> = [
    {
      id: 31351,
      name: 'Bozjan Coin',
      patch: '5.35',
      summary: "Earned in Bozjan Southern Front & Castrum Lacus Litore. Trade at Resistance Quartermaster in Gangos (X: 5.5, Y: 5.4) or Bozja (X: 14.2, Y: 29.6) for Bozjan Armor.",
      tradeIns: [
        {
          shopName: 'Bozjan Coin Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Bozjan Southern Front (X: 14.2, Y: 29.6)',
          costsCount: 28,
          costCurrency: 'Bozjan Coin',
          rewardItem: 'Bozjan Coat / Armor Pieces',
          category: 'Gear',
        },
        {
          shopName: 'Bozjan Coin Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Bozjan Southern Front (X: 14.2, Y: 29.6)',
          costsCount: 100,
          costCurrency: 'Bozjan Coin',
          rewardItem: 'Bozjan Silver Coin',
          category: 'Other',
        },
      ],
    },
    {
      id: 32179,
      name: 'Bozjan Silver Coin',
      patch: '5.35',
      summary: 'Earned in Castrum Lacus Litore & Delubrum Reginae. Trade at Resistance Quartermaster in Gangos (X: 5.5, Y: 5.4) for Bozjan Runner armor or upgrade to Bozjan Gold Coins.',
      tradeIns: [
        {
          shopName: 'Bozjan Silver Coin Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Bozjan Southern Front (X: 14.2, Y: 29.6)',
          costsCount: 20,
          costCurrency: 'Bozjan Silver Coin',
          rewardItem: 'Bozjan Runner Armor Pieces',
          category: 'Gear',
        },
        {
          shopName: 'Bozjan Silver Coin Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4)',
          costsCount: 100,
          costCurrency: 'Bozjan Silver Coin',
          rewardItem: 'Bozjan Gold Coin',
          category: 'Other',
        },
      ],
    },
    {
      id: 32180,
      name: 'Bozjan Gold Coin',
      patch: '5.45',
      summary: "Earned in Delubrum Reginae & Castrum Lacus Litore. Trade at Resistance Quartermaster in Gangos (X: 5.5, Y: 5.4) for Augmented Bozjan gear and Modern Aesthetics - Early to Rise.",
      tradeIns: [
        {
          shopName: 'Bozjan Gold Coin Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Bozjan Southern Front (X: 14.2, Y: 29.6)',
          costsCount: 5,
          costCurrency: 'Bozjan Gold Coin',
          rewardItem: 'Augmented Bozjan Armor Coffer / Pieces',
          category: 'Gear',
        },
        {
          shopName: 'Bozjan Gold Coin Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4)',
          costsCount: 5,
          costCurrency: 'Bozjan Gold Coin',
          rewardItem: 'Modern Aesthetics - Early to Rise',
          category: 'Other',
        },
      ],
    },
    {
      id: 33886,
      name: 'Bozjan Mythril Coin',
      patch: '5.55',
      summary: "Earned in The Dalriada & Zadnor Critical Engagements. Trade at Resistance Quartermaster in Gangos (X: 5.5, Y: 5.4) or Zadnor (X: 35.4, Y: 34.9) for Blade's gear or Bozjan Platinum Coins.",
      tradeIns: [
        {
          shopName: 'Zadnor Coin Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Zadnor (X: 35.4, Y: 34.9)',
          costsCount: 15,
          costCurrency: 'Bozjan Mythril Coin',
          rewardItem: "Blade's Armor Pieces",
          category: 'Gear',
        },
        {
          shopName: 'Zadnor Coin Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Zadnor (X: 35.4, Y: 34.9)',
          costsCount: 100,
          costCurrency: 'Bozjan Mythril Coin',
          rewardItem: 'Bozjan Platinum Coin',
          category: 'Other',
        },
      ],
    },
    {
      id: 33796,
      name: 'Bozjan Platinum Coin',
      patch: '5.55',
      summary: "Earned in The Dalriada or upgraded from Mythril Coins. Trade at Resistance Quartermaster in Gangos (X: 5.5, Y: 5.4) or Zadnor (X: 35.4, Y: 34.9) for Augmented Blade's gear and Zadnor rewards.",
      tradeIns: [
        {
          shopName: 'Zadnor Platinum Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Zadnor (X: 35.4, Y: 34.9)',
          costsCount: 3,
          costCurrency: 'Bozjan Platinum Coin',
          rewardItem: "Augmented Blade's Armor Pieces",
          category: 'Gear',
        },
        {
          shopName: 'Zadnor Platinum Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Zadnor (X: 35.4, Y: 34.9)',
          costsCount: 3,
          costCurrency: 'Bozjan Platinum Coin',
          rewardItem: 'Zadnor Barding / Orchestrion / Field Notes Exchange',
          category: 'Other',
        },
      ],
    },
    {
      id: 31135,
      name: 'Bozjan Cluster',
      patch: '5.35',
      summary: 'Dropped by 4th Legion enemies in Bozja and Zadnor. Trade at Resistance Quartermaster in Gangos (X: 5.5, Y: 5.4) or Bozja (X: 14.2, Y: 29.6) for mounts, emotes, hairstyles, and fragments.',
      tradeIns: [
        {
          shopName: 'Bozjan Cluster Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Bozjan Southern Front (X: 14.2, Y: 29.6)',
          costsCount: 180,
          costCurrency: 'Bozjan Cluster',
          rewardItem: 'Gabriel α Identification Key (Mount)',
          category: 'Mount',
        },
        {
          shopName: 'Bozjan Cluster Exchange',
          npc: 'Resistance Quartermaster',
          location: 'Gangos (X: 5.5, Y: 5.4) / Bozjan Southern Front (X: 14.2, Y: 29.6)',
          costsCount: 50,
          costCurrency: 'Bozjan Cluster',
          rewardItem: 'Ballroom Etiquette - Emotes & Riding Maps',
          category: 'Other',
        },
      ],
    },
  ];

  for (const bz of bozjanCurrencies) {
    register(bz.id, bz.name, {
      sourceLabel: 'Bozjan Southern Front / Zadnor',
      utilityReason: bz.summary,
      tradeIns: bz.tradeIns,
      isUntradable: true,
      expansion: 'Shadowbringers',
      patchVersion: bz.patch,
    });
  }

  for (const totem of EX_TRIAL_TOTEMS) {
    register(totem.itemId, totem.totemName, {
      sourceLabel: `Extreme Trial Totem · ${totem.trialName}`,
      utilityReason: `Drops in ${totem.trialName}. Trade ${totem.totemsNeededForMount}x with ${totem.vendorNpc} at ${totem.vendorLocation} for the ${totem.mountName} mount (${totem.whistleItemName || totem.mountName}), or exchange for EX weapons/accessories.`,
      tradeIns: [
        {
          shopName: `${totem.trialName} Totem Exchange`,
          npc: totem.vendorNpc,
          location: totem.vendorLocation,
          costsCount: totem.totemsNeededForMount,
          costCurrency: totem.totemName,
          rewardItem: totem.whistleItemName || totem.mountName,
          category: 'Mount',
        },
        {
          shopName: `${totem.trialName} Totem Exchange`,
          npc: totem.vendorNpc,
          location: totem.vendorLocation,
          costsCount: 10,
          costCurrency: totem.totemName,
          rewardItem: `${totem.trialName.split('(')[0].trim()} Weapons`,
          category: 'Gear',
        },
      ],
      isUntradable: true,
      expansion: totem.expansion,
      patchVersion: totem.patch,
    });
  }

  // Deep Dungeon Potsherds & Aetherpool Grips
  register(15422, 'Gelmorran Potsherd', {
    sourceLabel: 'Palace of the Dead · E-Una-Kotor',
    utilityReason: 'Exchange with E-Una-Kotor in South Shroud (X: 25.0, Y: 20.6) for mounts, minions, materia, or Padjali/Kinna weapons.',
    tradeIns: [
      {
        shopName: 'Palace of the Dead Exchange',
        npc: 'E-Una-Kotor',
        location: 'South Shroud (X: 25.0, Y: 20.6)',
        costsCount: 10,
        costCurrency: 'Gelmorran Potsherd',
        rewardItem: 'Disembodied Head / Lesser Panda / Materia',
        category: 'Mount',
      },
    ],
    isUntradable: true,
    expansion: 'Heavensward',
    patchVersion: '3.35',
  });
  register(23163, 'Empyrean Potsherd', {
    sourceLabel: 'Heaven-on-High · Confederate Custodian',
    utilityReason: 'Exchange with Confederate Custodian in The Ruby Sea (X: 21.2, Y: 9.3) for Heaven-on-High mounts, minions, hair, and Empyrean weapons.',
    tradeIns: [
      {
        shopName: 'Heaven-on-High Exchange',
        npc: 'Confederate Custodian',
        location: 'The Ruby Sea (X: 21.2, Y: 9.3)',
        costsCount: 10,
        costCurrency: 'Empyrean Potsherd',
        rewardItem: 'Juedi / Dodo / Empyrean Weapons & Rewards',
        category: 'Mount',
      },
    ],
    isUntradable: true,
    expansion: 'Stormblood',
    patchVersion: '4.35',
  });
  register(38945, 'Orthos Aetherpool Grip', {
    sourceLabel: 'Eureka Orthos · Synthesis Node',
    utilityReason: 'Exchange with Synthesis Node in Mor Dhona (X: 34.9, Y: 19.1) for Enaretos weapons and Eureka Orthos rewards.',
    tradeIns: [
      {
        shopName: 'Eureka Orthos Exchange',
        npc: 'Synthesis Node',
        location: 'Mor Dhona (X: 34.9, Y: 19.1)',
        costsCount: 3,
        costCurrency: 'Orthos Aetherpool Grip',
        rewardItem: 'Enaretos Weapons',
        category: 'Gear',
      },
    ],
    isUntradable: true,
    expansion: 'Endwalker',
    patchVersion: '6.35',
  });
  register(38944, 'Orthos Potsherd', {
    sourceLabel: 'Eureka Orthos · Synthesis Node',
    utilityReason: 'Exchange with Synthesis Node in Mor Dhona (X: 34.9, Y: 19.1) for Eureka Orthos mounts, minions, framing kits, and materia.',
    tradeIns: [
      {
        shopName: 'Eureka Orthos Exchange',
        npc: 'Synthesis Node',
        location: 'Mor Dhona (X: 34.9, Y: 19.1)',
        costsCount: 6,
        costCurrency: 'Orthos Potsherd',
        rewardItem: 'Eureka Orthos Collectibles & Materia',
        category: 'Other',
      },
    ],
    isUntradable: true,
    expansion: 'Endwalker',
    patchVersion: '6.35',
  });

  // Wondrous Tails Certificates
  for (const wt of [
    { id: 28063, name: 'Bronze Certificate of Commendation', reward: 'MGP Cards / Materia / Crafting Vouchers' },
    { id: 28064, name: 'Silver Certificate of Commendation', reward: 'Ornamental Gear / Minions / Orchestrion Rolls' },
    { id: 28065, name: 'Gold Certificate of Commendation', reward: 'High-End Mounts & Rare Collectibles' },
  ]) {
    register(wt.id, wt.name, {
      sourceLabel: 'Wondrous Tails · Khloe Aliapoh',
      utilityReason: `Exchange with Khloe Aliapoh in Idyllshire (X: 5.7, Y: 6.1) for ${wt.reward}.`,
      tradeIns: [
        {
          shopName: 'Wondrous Tails Exchange',
          npc: 'Khloe Aliapoh',
          location: 'Idyllshire (X: 5.7, Y: 6.1)',
          costsCount: 1,
          costCurrency: wt.name,
          rewardItem: wt.reward,
          category: 'Other',
        },
      ],
      isUntradable: true,
      expansion: 'Heavensward',
      patchVersion: '3.4',
    });
  }

  // City Merchant & Mender Consumable Staples (Phoenix Down)
  register(4570, 'Phoenix Down', {
    sourceLabel: 'Vendor Purchase (250 Gil — City Merchants) · Deep Dungeon Sacks (PotD / HoH) · Treasure Chests · Ventures',
    utilityReason:
      'Purchased from city Merchant & Mender NPCs for 250 Gil or found in Deep Dungeon sacks, chests, and ventures. Stackable to 999 (Patch 7.3+).',
    descriptionFallback:
      'A sacred tuft of Phoenix plumage used to revive fallen allies.',
    vendors: PHOENIX_DOWN_STARTING_VENDORS,
    expansion: 'A Realm Reborn',
    patchVersion: '2.0',
  });

  byIdIndex = byId;
  byNameIndex = byName;
  return { byId, byName };
}

export function lookupCatalogCrossReference(
  itemId?: number,
  itemName?: string
): CatalogCrossRef | null {
  const { byId, byName } = ensureCrossRefIndexes();
  if (itemId && itemId > 0) {
    const byIdMatch = byId.get(itemId);
    if (byIdMatch) return byIdMatch;
  }
  const norm = (itemName || '').trim().toLowerCase();
  if (norm) {
    const byNameMatch = byName.get(norm);
    if (byNameMatch) return byNameMatch;
  }
  return null;
}
