import { FFXIVItem, QuestUtility, TradeInUtility } from '../types/ffxiv';
import { RAID_TIER_CATALOG } from '../data/raidGearData';
import { CURRENCY_CHEAT_SHEET_DATA } from '../data/currencyCheatSheetData';
import { ALL_REPLIC_PROJECTS } from '../data/relicProjectsData';
import { DOH_DOL_RELIC_SERIES } from '../data/completionistMatrixData';

export interface CatalogCrossRef {
  sourceLabel: string;
  utilityReason: string;
  descriptionFallback?: string;
  tradeIns?: TradeInUtility[];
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

  let cleaned = rawText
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

      const expMap: Record<string, FFXIVItem['utility']['expansion']> = {
        Dawntrail: 'Dawntrail',
        Endwalker: 'Endwalker',
        Shadowbringers: 'Shadowbringers',
        Stormblood: 'Stormblood',
        Heavensward: 'Heavensward',
        'A Realm Reborn': 'A Realm Reborn',
      };

      const ref: CatalogCrossRef = {
        sourceLabel: `${cat.shortName} · ${ex.vendorName}`,
        utilityReason: `Exchange ${ex.costQuantity.toLocaleString()} ${ex.currencyName} with ${ex.vendorName} in ${ex.zone} (${ex.coordinates}).${ex.notes ? ` ${ex.notes}` : ''}`,
        descriptionFallback: ex.description || undefined,
        tradeIns: [
          {
            shopName: cat.name,
            npc: ex.vendorName,
            location: `${ex.zone} (${ex.coordinates})`,
            costsCount: ex.costQuantity,
            costCurrency: ex.currencyName || cat.name,
            rewardItem: ex.name,
            category: tradeCategory,
          },
        ],
        expansion: expMap[ex.expansion],
      };

      register(ex.id, ex.name, ref);
      if (ex.representativeItemId || ex.representativeItemName) {
        register(ex.representativeItemId, ex.representativeItemName, ref);
      }
    }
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
