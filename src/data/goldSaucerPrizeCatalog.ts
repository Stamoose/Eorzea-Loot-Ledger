export type GoldSaucerPrizeCategory =
  | 'Mount'
  | 'Minion'
  | 'Hairstyle'
  | 'Glamour'
  | 'Fashion Accessory'
  | 'Emote'
  | 'Barding'
  | "Framer's Kit"
  | 'Orchestrion'
  | 'Furnishing';

export interface GoldSaucerPrizePiece {
  itemName: string;
  slot: string;
  mgpCost: number | null;
  costNote?: string;
  itemId: number;
  icon: string;
}

export interface GoldSaucerPrizeDef {
  id: string;
  name: string;
  itemName: string;
  category: GoldSaucerPrizeCategory;
  mgpCost: number | null;
  costNote?: string;
  vendor: string;
  coords: string;
  shopTab?: string;
  unlockNote?: string;
  itemId?: number;
  mountId?: number;
  outfitItemId?: number;
  outfitName?: string;
  icon?: string;
  pieces?: GoldSaucerPrizePiece[];
}

export const GOLD_SAUCER_PRIZE_CATALOG: GoldSaucerPrizeDef[] = [
  {
    "id": "prize_blackjack",
    "name": "Blackjack",
    "itemName": "Blackjack Identification Key",
    "category": "Mount",
    "mgpCost": 4000000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "unlockNote": "4-seater airship mount (FFVI). Highest MGP mount prize in the Gold Saucer.",
    "itemId": 39489,
    "mountId": 312,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026014_hr1.tex&format=png"
  },
  {
    "id": "prize_sabotender",
    "name": "Sabotender Emperador",
    "itemName": "Sabotender Emperador Horn",
    "category": "Mount",
    "mgpCost": 2000000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "unlockNote": "Iconic Gold Saucer golden Sabotender mount.",
    "itemId": 24628,
    "mountId": 180,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026038_hr1.tex&format=png"
  },
  {
    "id": "prize_fenrir",
    "name": "Fenrir",
    "itemName": "Fenrir Horn",
    "category": "Mount",
    "mgpCost": 1000000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "unlockNote": "Flying wolf mount of ice.",
    "itemId": 10079,
    "mountId": 49,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026038_hr1.tex&format=png"
  },
  {
    "id": "prize_archon_throne",
    "name": "Archon Throne",
    "itemName": "Archon Throne",
    "category": "Mount",
    "mgpCost": 750000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 17012,
    "mountId": 110,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026107_hr1.tex&format=png"
  },
  {
    "id": "prize_korpokkur",
    "name": "Korpokkur Kolossus",
    "itemName": "Korpokkur Kolossus Horn",
    "category": "Mount",
    "mgpCost": 750000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 21054,
    "mountId": 142,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026038_hr1.tex&format=png"
  },
  {
    "id": "prize_typhon",
    "name": "Typhon",
    "itemName": "Typhon Horn",
    "category": "Mount",
    "mgpCost": 750000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 21910,
    "mountId": 154,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026038_hr1.tex&format=png"
  },
  {
    "id": "prize_pod_602",
    "name": "Pod 602",
    "itemName": "Pod 602 Identification Key",
    "category": "Mount",
    "mgpCost": 300000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "unlockNote": "YoRHa support unit mount added to Prize Claim.",
    "itemId": 36910,
    "mountId": 284,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026014_hr1.tex&format=png"
  },
  {
    "id": "prize_adamantoise",
    "name": "Adamantoise",
    "itemName": "Adamantoise Whistle",
    "category": "Mount",
    "mgpCost": 200000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "unlockNote": "Spinning flying turtle mount.",
    "itemId": 10078,
    "mountId": 46,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026039_hr1.tex&format=png"
  },
  {
    "id": "prize_regalia_type_g",
    "name": "Regalia Type-G",
    "itemName": "Regalia Type-G Title",
    "category": "Mount",
    "mgpCost": 200000,
    "costNote": "200,000 MGP during A Nocturne for Heroes (FFXV Crossover)",
    "vendor": "Ironworks Vendor (A Nocturne for Heroes)",
    "coords": "The Gold Saucer (X:5.3, Y:6.3)",
    "shopTab": "Shop",
    "unlockNote": "4-seater car mount. Requires completion of FFXV collaboration quest \"Messenger of the Winds\".",
    "itemId": 24624,
    "mountId": 151,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026059_hr1.tex&format=png"
  },
  {
    "id": "prize_cardian",
    "name": "Magicked Card (Cardian)",
    "itemName": "Magicked Card",
    "category": "Mount",
    "mgpCost": null,
    "costNote": "Quest / Achievement Reward · 312 Unique Triple Triad Cards",
    "vendor": "Achievement: A Card in the Hand",
    "coords": "The Gold Saucer (X:4.2, Y:7.4)",
    "shopTab": "Triple Triad Milestone",
    "unlockNote": "Automatically unlocked via the quest \"All in the Cards\" after obtaining cards #001–#312.",
    "itemId": 33689,
    "mountId": 254,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F027000%2F027672_hr1.tex&format=png"
  },
  {
    "id": "prize_chrysomallos",
    "name": "Chrysomallos",
    "itemName": "Chrysomallos Horn",
    "category": "Mount",
    "mgpCost": null,
    "costNote": "50,000,000 Gil · Luxury Trader (Alternative high-roller golden mount)",
    "vendor": "Edelina (Luxury Trader)",
    "coords": "Mor Dhona (X:22.2, Y:4.9)",
    "shopTab": "Luxury Gil Vendor",
    "unlockNote": "Sold by Edelina in Revenant's Toll for 50,000,000 Gil (listed alongside Gold Saucer high-roller mounts).",
    "itemId": 39494,
    "mountId": 317,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026038_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_39477",
    "name": "Mama Automaton",
    "itemName": "Mama Automaton",
    "category": "Minion",
    "mgpCost": 30000,
    "vendor": "Minion Trader / Prize Claim",
    "coords": "Minion Square (X:7.8, Y:7.0) · Prize Claim (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 39477,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059870_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_30101",
    "name": "Unlucky Rabbit",
    "itemName": "Unlucky Rabbit",
    "category": "Minion",
    "mgpCost": 30000,
    "vendor": "Minion Trader / Prize Claim",
    "coords": "Minion Square (X:7.8, Y:7.0) · Prize Claim (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 30101,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059779_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_15438",
    "name": "Piggy",
    "itemName": "Piggy",
    "category": "Minion",
    "mgpCost": 30000,
    "vendor": "Minion Trader / Prize Claim",
    "coords": "Minion Square (X:7.8, Y:7.0) · Prize Claim (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 15438,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059600_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_14096",
    "name": "Wind-up Nero tol Scaeva",
    "itemName": "Wind-up Nero tol Scaeva",
    "category": "Minion",
    "mgpCost": 30000,
    "vendor": "Minion Trader / Prize Claim",
    "coords": "Minion Square (X:7.8, Y:7.0) · Prize Claim (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 14096,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059575_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_9346",
    "name": "Heavy Hatchling",
    "itemName": "Heavy Hatchling",
    "category": "Minion",
    "mgpCost": 20000,
    "vendor": "Minion Trader / Prize Claim",
    "coords": "Minion Square (X:7.8, Y:7.0) · Prize Claim (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 9346,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059506_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_6181",
    "name": "Black Coeurl",
    "itemName": "Black Coeurl",
    "category": "Minion",
    "mgpCost": 20000,
    "vendor": "Minion Trader / Prize Claim",
    "coords": "Minion Square (X:7.8, Y:7.0) · Prize Claim (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 6181,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059514_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_7565",
    "name": "Zu Hatchling",
    "itemName": "Zu Hatchling",
    "category": "Minion",
    "mgpCost": 10000,
    "vendor": "Minion Trader / Prize Claim",
    "coords": "Minion Square (X:7.8, Y:7.0) · Prize Claim (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 7565,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059473_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_9351",
    "name": "Water Imp",
    "itemName": "Water Imp",
    "category": "Minion",
    "mgpCost": 10000,
    "vendor": "Minion Trader / Prize Claim",
    "coords": "Minion Square (X:7.8, Y:7.0) · Prize Claim (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 9351,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059511_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_senorita_sabotender",
    "name": "Senorita Sabotender",
    "itemName": "Senorita Sabotender",
    "category": "Minion",
    "mgpCost": null,
    "costNote": "Make It Rain Campaign Event Reward / Online Store",
    "vendor": "Campaign Attendant (Seasonal)",
    "coords": "The Gold Saucer (X:5.3, Y:6.3)",
    "shopTab": "Seasonal Event",
    "unlockNote": "Originally rewarded from the 2020 Make It Rain Campaign questline in the Gold Saucer.",
    "itemId": 33694,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059812_hr1.tex&format=png"
  },
  {
    "id": "prize_minion_hobgoblin",
    "name": "Wind-up Hobgoblin",
    "itemName": "Wind-up Hobgoblin",
    "category": "Minion",
    "mgpCost": null,
    "costNote": "The Puppets' Bunker Drop / Market Board",
    "vendor": "Alliance Raid / Market Board",
    "coords": "The Puppets' Bunker · Final Coffer",
    "shopTab": "Duty Drop / Tradeable",
    "unlockNote": "Tradeable minion dropped in The Puppets' Bunker (frequently hunted alongside Pod 602 Gold Saucer YoRHa prizes).",
    "itemId": 28627,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F059000%2F059762_hr1.tex&format=png"
  },
  {
    "id": "prize_lexen_tails",
    "name": "Modern Aesthetics - Lexen-tails",
    "itemName": "Modern Aesthetics - Lexen-tails",
    "category": "Hairstyle",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "unlockNote": "Requires Return to Ivalice quest \"The City of Lost Angels\".",
    "itemId": 24801,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026178_hr1.tex&format=png"
  },
  {
    "id": "prize_great_lengths",
    "name": "Modern Aesthetics - Great Lengths",
    "itemName": "Modern Aesthetics - Great Lengths",
    "category": "Hairstyle",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 27970,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026178_hr1.tex&format=png"
  },
  {
    "id": "prize_lucian_locks",
    "name": "Modern Aesthetics - Lucian Locks",
    "itemName": "Modern Aesthetics - Lucian Locks",
    "category": "Hairstyle",
    "mgpCost": 20000,
    "costNote": "20,000 MGP during A Nocturne for Heroes (FFXV Crossover)",
    "vendor": "Ironworks Vendor (A Nocturne for Heroes)",
    "coords": "The Gold Saucer (X:5.3, Y:6.3)",
    "shopTab": "Shop",
    "unlockNote": "Sold by Ironworks Vendor after completing the FFXV collaboration event.",
    "itemId": 24802,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026178_hr1.tex&format=png"
  },
  {
    "id": "prize_curls",
    "name": "Modern Aesthetics - Curls",
    "itemName": "Modern Aesthetics - Curls",
    "category": "Hairstyle",
    "mgpCost": 9600,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 13704,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026178_hr1.tex&format=png"
  },
  {
    "id": "prize_ponytails",
    "name": "Modern Aesthetics - Ponytails",
    "itemName": "Modern Aesthetics - Ponytails",
    "category": "Hairstyle",
    "mgpCost": 8000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 10084,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026178_hr1.tex&format=png"
  },
  {
    "id": "prize_rainmaker",
    "name": "Modern Aesthetics - Rainmaker",
    "itemName": "Modern Aesthetics - Rainmaker",
    "category": "Hairstyle",
    "mgpCost": 5000,
    "vendor": "Modern Aesthetics Saleswoman",
    "coords": "The Gold Saucer (X:5.4, Y:6.6)",
    "shopTab": "Hair Catalogs",
    "itemId": 17471,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026178_hr1.tex&format=png"
  },
  {
    "id": "prize_adventure",
    "name": "Modern Aesthetics - Adventure",
    "itemName": "Modern Aesthetics - Adventure",
    "category": "Hairstyle",
    "mgpCost": 14,
    "vendor": "Modern Aesthetics Saleswoman",
    "coords": "The Gold Saucer (X:5.4, Y:6.6)",
    "shopTab": "Hair Catalogs",
    "unlockNote": "Starter Gold Saucer hairstyle catalog.",
    "itemId": 13705,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026178_hr1.tex&format=png"
  },
  {
    "id": "prize_styled_for_hire",
    "name": "Modern Aesthetics - Styled for Hire",
    "itemName": "Modern Aesthetics - Styled for Hire",
    "category": "Hairstyle",
    "mgpCost": null,
    "costNote": "18,000 Wolf Marks or 50 Irregular Tomestones",
    "vendor": "PvP Wolf Marks / Moogle Treasure Trove",
    "coords": "Wolves' Den Pier (X:4.4, Y:6.1)",
    "shopTab": "PvP & Irregular Tomestone Exchange",
    "unlockNote": "Acquired from PvP Wolf Marks Quartermaster or Itinerant Moogle events (frequently confused with Prize Claim hairstyles).",
    "itemId": 24234,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026178_hr1.tex&format=png"
  },
  {
    "id": "prize_gambler_set",
    "name": "Gambler's Attire (Set)",
    "itemName": "Gambler's Trenchcoat",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "100k Trenchcoat · 30k Gloves · 40k Trousers · 30k Boots",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 10005,
    "outfitItemId": 45150,
    "outfitName": "Gambler's Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043662_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Gambler's Trenchcoat",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 10005,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043662_hr1.tex&format=png"
      },
      {
        "itemName": "Gambler's Gloves",
        "slot": "Hands",
        "mgpCost": 30000,
        "itemId": 10006,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044303_hr1.tex&format=png"
      },
      {
        "itemName": "Gambler's Trousers",
        "slot": "Legs",
        "mgpCost": 40000,
        "itemId": 10007,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045532_hr1.tex&format=png"
      },
      {
        "itemName": "Gambler's Boots",
        "slot": "Feet",
        "mgpCost": 30000,
        "itemId": 10008,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046443_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_bunny_chief_set",
    "name": "Bunny Chief Attire (Set)",
    "itemName": "Bunny Chief Bustier",
    "category": "Glamour",
    "mgpCost": 240000,
    "costNote": "24k Crown · 120k Bustier · 30k Loops · 36k Tights · 30k Pumps",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 13252,
    "outfitItemId": 45170,
    "outfitName": "Bunny Chief Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042493_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Bunny Chief Crown",
        "slot": "Head",
        "mgpCost": 24000,
        "itemId": 13251,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041304_hr1.tex&format=png"
      },
      {
        "itemName": "Bunny Chief Bustier",
        "slot": "Body",
        "mgpCost": 120000,
        "itemId": 13252,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042493_hr1.tex&format=png"
      },
      {
        "itemName": "Bunny Chief Loops",
        "slot": "Hands",
        "mgpCost": 30000,
        "itemId": 13253,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048266_hr1.tex&format=png"
      },
      {
        "itemName": "Bunny Chief Tights",
        "slot": "Legs",
        "mgpCost": 36000,
        "itemId": 13254,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045729_hr1.tex&format=png"
      },
      {
        "itemName": "Bunny Chief Pumps",
        "slot": "Feet",
        "mgpCost": 30000,
        "itemId": 13255,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046577_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_bunny_set",
    "name": "Bunny Attire (Set)",
    "itemName": "Bunny Bustier",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "20k Crown · 100k Bustier · 25k Loops · 30k Tights · 25k Pumps",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 10010,
    "outfitItemId": 45151,
    "outfitName": "Bunny Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042415_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Bunny Crown",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 10009,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041226_hr1.tex&format=png"
      },
      {
        "itemName": "Bunny Bustier",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 10010,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042415_hr1.tex&format=png"
      },
      {
        "itemName": "Bunny Loops",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 10011,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048259_hr1.tex&format=png"
      },
      {
        "itemName": "Bunny Tights",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 10012,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045533_hr1.tex&format=png"
      },
      {
        "itemName": "Bunny Pumps",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 10013,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046444_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_riviera_set",
    "name": "Riviera Attire (Set)",
    "itemName": "Riviera Doublet",
    "category": "Glamour",
    "mgpCost": 7000,
    "costNote": "3k Doublet · 3k Dress · 1k Slops (4,000 MGP per look)",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 10014,
    "outfitItemId": 45152,
    "outfitName": "Riviera Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042417_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Riviera Doublet",
        "slot": "Body",
        "mgpCost": 3000,
        "itemId": 10014,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042417_hr1.tex&format=png"
      },
      {
        "itemName": "Riviera Dress",
        "slot": "Body (Dress)",
        "mgpCost": 3000,
        "itemId": 10016,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042418_hr1.tex&format=png"
      },
      {
        "itemName": "Riviera Slops",
        "slot": "Legs",
        "mgpCost": 1000,
        "itemId": 10015,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045535_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_oasis_set",
    "name": "Oasis Attire (Set)",
    "itemName": "Oasis Doublet",
    "category": "Glamour",
    "mgpCost": 8000,
    "costNote": "3k Doublet · 1k Halftrews · 3k Tunic · 1k Sarouel",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 10017,
    "outfitItemId": 45153,
    "outfitName": "Oasis Attire (Doublet)",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042419_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Oasis Doublet",
        "slot": "Body (Doublet)",
        "mgpCost": 3000,
        "itemId": 10017,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042419_hr1.tex&format=png"
      },
      {
        "itemName": "Oasis Halftrews",
        "slot": "Legs (Halftrews)",
        "mgpCost": 1000,
        "itemId": 10018,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045536_hr1.tex&format=png"
      },
      {
        "itemName": "Oasis Tunic",
        "slot": "Body (Tunic)",
        "mgpCost": 3000,
        "itemId": 10019,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042420_hr1.tex&format=png"
      },
      {
        "itemName": "Oasis Sarouel",
        "slot": "Legs (Sarouel)",
        "mgpCost": 1000,
        "itemId": 10020,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045537_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_glade_set",
    "name": "Glade Attire (Set)",
    "itemName": "Glade Tunic",
    "category": "Glamour",
    "mgpCost": 5000,
    "costNote": "3k Tunic · 1k Slops · 1k Shoes",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 10021,
    "outfitItemId": 45155,
    "outfitName": "Glade Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042421_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Glade Tunic",
        "slot": "Body",
        "mgpCost": 3000,
        "itemId": 10021,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042421_hr1.tex&format=png"
      },
      {
        "itemName": "Glade Slops",
        "slot": "Legs",
        "mgpCost": 1000,
        "itemId": 10022,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045538_hr1.tex&format=png"
      },
      {
        "itemName": "Glade Shoes",
        "slot": "Feet",
        "mgpCost": 1000,
        "itemId": 10023,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046445_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_swine_set",
    "name": "Swine Costume (Set)",
    "itemName": "Swine Body",
    "category": "Glamour",
    "mgpCost": 144000,
    "costNote": "24k Swine Head · 120k Swine Body",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 15479,
    "outfitItemId": 45230,
    "outfitName": "Swine Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042523_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Swine Head",
        "slot": "Head",
        "mgpCost": 24000,
        "itemId": 15478,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041657_hr1.tex&format=png"
      },
      {
        "itemName": "Swine Body",
        "slot": "Body",
        "mgpCost": 120000,
        "itemId": 15479,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042523_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_moogle_neotunic_set",
    "name": "Moogle Neotunic Collection (Set)",
    "itemName": "Moogle Neotunic",
    "category": "Glamour",
    "mgpCost": 15000,
    "costNote": "5,000 MGP each · Standard, Oversized & Form-fitting variants",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 48995,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057286_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Moogle Neotunic",
        "slot": "Body (Standard)",
        "mgpCost": 5000,
        "itemId": 48995,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057286_hr1.tex&format=png"
      },
      {
        "itemName": "Oversized Moogle Neotunic",
        "slot": "Body (Oversized)",
        "mgpCost": 5000,
        "itemId": 49000,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057276_hr1.tex&format=png"
      },
      {
        "itemName": "Form-fitting Moogle Neotunic",
        "slot": "Body (Form-fitting)",
        "mgpCost": 5000,
        "itemId": 49005,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057281_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_chocobo_neotunic_set",
    "name": "Chocobo Neotunic Collection (Set)",
    "itemName": "Chocobo Neotunic",
    "category": "Glamour",
    "mgpCost": 15000,
    "costNote": "5,000 MGP each · Standard, Oversized & Form-fitting variants",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 48996,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057284_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Chocobo Neotunic",
        "slot": "Body (Standard)",
        "mgpCost": 5000,
        "itemId": 48996,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057284_hr1.tex&format=png"
      },
      {
        "itemName": "Oversized Chocobo Neotunic",
        "slot": "Body (Oversized)",
        "mgpCost": 5000,
        "itemId": 49001,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057274_hr1.tex&format=png"
      },
      {
        "itemName": "Form-fitting Chocobo Neotunic",
        "slot": "Body (Form-fitting)",
        "mgpCost": 5000,
        "itemId": 49006,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057279_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_cactuar_neotunic_set",
    "name": "Cactuar Neotunic Collection (Set)",
    "itemName": "Cactuar Neotunic",
    "category": "Glamour",
    "mgpCost": 15000,
    "costNote": "5,000 MGP each · Standard, Oversized & Form-fitting variants",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 48997,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057283_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Cactuar Neotunic",
        "slot": "Body (Standard)",
        "mgpCost": 5000,
        "itemId": 48997,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057283_hr1.tex&format=png"
      },
      {
        "itemName": "Oversized Cactuar Neotunic",
        "slot": "Body (Oversized)",
        "mgpCost": 5000,
        "itemId": 49002,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057273_hr1.tex&format=png"
      },
      {
        "itemName": "Form-fitting Cactuar Neotunic",
        "slot": "Body (Form-fitting)",
        "mgpCost": 5000,
        "itemId": 49007,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057278_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_glamour_24338",
    "name": "Arch Demon Horns",
    "itemName": "Arch Demon Horns",
    "category": "Glamour",
    "mgpCost": 100000,
    "costNote": "Head Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 24338,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040818_hr1.tex&format=png"
  },
  {
    "id": "prize_glamour_10046",
    "name": "Claws of the Beast",
    "itemName": "Claws of the Beast",
    "category": "Glamour",
    "mgpCost": 30000,
    "costNote": "Hands Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 10046,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044304_hr1.tex&format=png"
  },
  {
    "id": "prize_glamour_25010",
    "name": "Ishgardian Gown",
    "itemName": "Ishgardian Gown",
    "category": "Glamour",
    "mgpCost": 30000,
    "costNote": "Body Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 25010,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043865_hr1.tex&format=png"
  },
  {
    "id": "prize_glamour_25011",
    "name": "Far Eastern Smock",
    "itemName": "Far Eastern Smock",
    "category": "Glamour",
    "mgpCost": 30000,
    "costNote": "Body Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 25011,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043864_hr1.tex&format=png"
  },
  {
    "id": "prize_glamour_27992",
    "name": "Ishgardian Thighboots",
    "itemName": "Ishgardian Thighboots",
    "category": "Glamour",
    "mgpCost": 30000,
    "costNote": "Feet Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 27992,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F049000%2F049083_hr1.tex&format=png"
  },
  {
    "id": "prize_glamour_13265",
    "name": "Cockscomb",
    "itemName": "Cockscomb",
    "category": "Glamour",
    "mgpCost": 24000,
    "costNote": "Head Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 13265,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041295_hr1.tex&format=png"
  },
  {
    "id": "prize_glamour_13628",
    "name": "Coeurl Mask",
    "itemName": "Coeurl Mask",
    "category": "Glamour",
    "mgpCost": 24000,
    "costNote": "Head Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 13628,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040473_hr1.tex&format=png"
  },
  {
    "id": "prize_glamour_13629",
    "name": "Succubus Horns",
    "itemName": "Succubus Horns",
    "category": "Glamour",
    "mgpCost": 24000,
    "costNote": "Head Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 13629,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040707_hr1.tex&format=png"
  },
  {
    "id": "prize_glamour_10051",
    "name": "Sharlayan Goggles",
    "itemName": "Sharlayan Goggles",
    "category": "Glamour",
    "mgpCost": 20000,
    "costNote": "Head Glamour Piece",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Gear)",
    "itemId": 10051,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040942_hr1.tex&format=png"
  },
  {
    "id": "prize_senor_sabotender_weapons",
    "name": "Senor Sabotender Weapon Collection (Set)",
    "itemName": "Senor Sabotender's Blade",
    "category": "Glamour",
    "mgpCost": 1500000,
    "costNote": "100k per 2H weapon · 70k PLD Blade · 30k PLD Shield (16 pieces)",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Weapons)",
    "itemId": 20499,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030567_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Senor Sabotender's Blade",
        "slot": "Gladiator's Arm",
        "mgpCost": 70000,
        "itemId": 20499,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030567_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Headbutters",
        "slot": "Pugilist's Arm",
        "mgpCost": 100000,
        "itemId": 20500,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031133_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Labrys",
        "slot": "Marauder's Arm",
        "mgpCost": 100000,
        "itemId": 20501,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031549_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Trident",
        "slot": "Lancer's Arm",
        "mgpCost": 100000,
        "itemId": 20502,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031940_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Longbow",
        "slot": "Archer's Arm",
        "mgpCost": 100000,
        "itemId": 20503,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F032000%2F032330_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Fans",
        "slot": "Rogue's Arm",
        "mgpCost": 100000,
        "itemId": 20504,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033919_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Spiked Rod",
        "slot": "Dark Knight's Arm",
        "mgpCost": 100000,
        "itemId": 20505,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F034000%2F034304_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Pistola",
        "slot": "Machinist's Arm",
        "mgpCost": 100000,
        "itemId": 20506,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F034000%2F034426_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Cane",
        "slot": "Two–handed Conjurer's Arm",
        "mgpCost": 100000,
        "itemId": 20507,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F032000%2F032720_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Rod",
        "slot": "Two–handed Thaumaturge's Arm",
        "mgpCost": 100000,
        "itemId": 20508,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033082_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Grimoire",
        "slot": "Arcanist's Grimoire",
        "mgpCost": 100000,
        "itemId": 20509,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033584_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Codex",
        "slot": "Scholar's Arm",
        "mgpCost": 100000,
        "itemId": 20510,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033585_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Planisphere",
        "slot": "Astrologian's Arm",
        "mgpCost": 100000,
        "itemId": 20511,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F034000%2F034892_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Bushido Blade",
        "slot": "Samurai's Arm",
        "mgpCost": 100000,
        "itemId": 20512,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F036000%2F036414_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Rapier",
        "slot": "Red Mage's Arm",
        "mgpCost": 100000,
        "itemId": 20513,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F036000%2F036731_hr1.tex&format=png"
      },
      {
        "itemName": "Senor Sabotender's Shield",
        "slot": "Shield",
        "mgpCost": 30000,
        "itemId": 20514,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030160_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_gold_saucer_class_weapons",
    "name": "Gold Saucer Classic Weapon Arsenal (Set)",
    "itemName": "Blood Sword",
    "category": "Glamour",
    "mgpCost": 110000,
    "costNote": "10,000 MGP per weapon (11 pieces: Blood Sword, Cross Pattee, etc.)",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Weapons)",
    "itemId": 10024,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030516_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Blood Sword",
        "slot": "Gladiator's Arm",
        "mgpCost": 10000,
        "itemId": 10024,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030516_hr1.tex&format=png"
      },
      {
        "itemName": "Skjoldr",
        "slot": "Shield",
        "mgpCost": 10000,
        "itemId": 2307,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030110_hr1.tex&format=png"
      },
      {
        "itemName": "Ai Apaec",
        "slot": "Pugilist's Arm",
        "mgpCost": 10000,
        "itemId": 10026,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031083_hr1.tex&format=png"
      },
      {
        "itemName": "Gigas Axe",
        "slot": "Marauder's Arm",
        "mgpCost": 10000,
        "itemId": 13260,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031509_hr1.tex&format=png"
      },
      {
        "itemName": "Trench Harpoon",
        "slot": "Lancer's Arm",
        "mgpCost": 10000,
        "itemId": 10027,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031888_hr1.tex&format=png"
      },
      {
        "itemName": "Crescent Bow",
        "slot": "Archer's Arm",
        "mgpCost": 10000,
        "itemId": 10028,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F032000%2F032284_hr1.tex&format=png"
      },
      {
        "itemName": "Khanjars",
        "slot": "Rogue's Arm",
        "mgpCost": 10000,
        "itemId": 10031,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033871_hr1.tex&format=png"
      },
      {
        "itemName": "Cross Pattee",
        "slot": "Dark Knight's Arm",
        "mgpCost": 10000,
        "itemId": 10025,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030517_hr1.tex&format=png"
      },
      {
        "itemName": "Colibri Cannon",
        "slot": "Machinist's Arm",
        "mgpCost": 10000,
        "itemId": 13261,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F034000%2F034665_hr1.tex&format=png"
      },
      {
        "itemName": "Mindbreaker",
        "slot": "Two–handed Conjurer's Arm",
        "mgpCost": 10000,
        "itemId": 10029,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F032000%2F032664_hr1.tex&format=png"
      },
      {
        "itemName": "Heartless",
        "slot": "Two–handed Thaumaturge's Arm",
        "mgpCost": 10000,
        "itemId": 10030,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033032_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_gigas_halicarnassus_weapons",
    "name": "Halicarnassus & Gigas Weapon Collection (Set)",
    "itemName": "Halicarnassus Sword",
    "category": "Glamour",
    "mgpCost": 700000,
    "costNote": "100,000 MGP per weapon (7 pieces: Halicarnassus, Bokuto, Colossus)",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Weapons)",
    "itemId": 25014,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030599_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Gigas Shield",
        "slot": "Shield",
        "mgpCost": 100000,
        "itemId": 25013,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030189_hr1.tex&format=png"
      },
      {
        "itemName": "Halicarnassus Sword",
        "slot": "Gladiator's Arm",
        "mgpCost": 100000,
        "itemId": 25014,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030599_hr1.tex&format=png"
      },
      {
        "itemName": "Giant Axe",
        "slot": "Marauder's Arm",
        "mgpCost": 100000,
        "itemId": 25015,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031573_hr1.tex&format=png"
      },
      {
        "itemName": "Faust Lance",
        "slot": "Lancer's Arm",
        "mgpCost": 100000,
        "itemId": 25016,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031975_hr1.tex&format=png"
      },
      {
        "itemName": "Kum Kum Staff",
        "slot": "Two–handed Thaumaturge's Arm",
        "mgpCost": 100000,
        "itemId": 25017,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033117_hr1.tex&format=png"
      },
      {
        "itemName": "Bokuto",
        "slot": "Samurai's Arm",
        "mgpCost": 100000,
        "itemId": 25018,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F036000%2F036482_hr1.tex&format=png"
      },
      {
        "itemName": "Colossus Guillotine",
        "slot": "Dark Knight's Arm",
        "mgpCost": 100000,
        "itemId": 25019,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F034000%2F034329_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_golden_wolf",
    "name": "Tarnished Golden Wolf Set (PLD)",
    "itemName": "Tarnished Body of the Golden Wolf",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17180,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048129_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Tarnished Face of the Golden Wolf",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17179,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040257_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Body of the Golden Wolf",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17180,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048129_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Hands of the Golden Wolf",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17181,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048590_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Legs of the Golden Wolf",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17182,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045893_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Feet of the Golden Wolf",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17183,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F047000%2F047087_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_silver_wolf",
    "name": "Tarnished Silver Wolf Set (WAR)",
    "itemName": "Tarnished Body of the Silver Wolf",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17200,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048130_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Tarnished Face of the Silver Wolf",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17199,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040258_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Body of the Silver Wolf",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17200,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048130_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Hands of the Silver Wolf",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17201,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048591_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Legs of the Silver Wolf",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17202,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045894_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Feet of the Silver Wolf",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17203,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F047000%2F047088_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_white_night",
    "name": "Tarnished White Night Set (DRK)",
    "itemName": "Tarnished Body of the White Night",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17195,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048131_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Tarnished Face of the White Night",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17194,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040259_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Body of the White Night",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17195,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048131_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Hands of the White Night",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17196,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048592_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Legs of the White Night",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17197,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045895_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Feet of the White Night",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17198,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F047000%2F047089_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_undying_twilight",
    "name": "Tarnished Undying Twilight Set (DRG)",
    "itemName": "Tarnished Body of Undying Twilight",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17185,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048132_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Tarnished Face of Undying Twilight",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17184,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040260_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Body of Undying Twilight",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17185,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048132_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Hands of Undying Twilight",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17186,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048593_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Legs of Undying Twilight",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17187,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045896_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Feet of Undying Twilight",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17188,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F047000%2F047090_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_pressing_darkness",
    "name": "Tarnished Pressing Darkness Set (NIN)",
    "itemName": "Tarnished Body of Pressing Darkness",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17190,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048132_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Tarnished Face of Pressing Darkness",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17189,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040260_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Body of Pressing Darkness",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17190,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048132_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Hands of Pressing Darkness",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17191,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048593_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Legs of Pressing Darkness",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17192,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045896_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Feet of Pressing Darkness",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17193,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F047000%2F047090_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_mauler",
    "name": "Common Makai Mauler's Set (Striking)",
    "itemName": "Common Makai Mauler's Oilskin",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17205,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043764_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Mauler's Facemask",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17204,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040501_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Mauler's Oilskin",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17205,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043764_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Mauler's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17206,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044502_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Mauler's Leggings",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17207,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045879_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Mauler's Boots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17208,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046679_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_manhandler",
    "name": "Common Makai Manhandler's Set (Striking F)",
    "itemName": "Common Makai Manhandler's Jerkin",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17210,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043762_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Manhandler's Facemask",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17209,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040501_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Manhandler's Jerkin",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17210,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043762_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Manhandler's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17211,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044508_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Manhandler's Quartertights",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17212,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045881_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Manhandler's Longboots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17213,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046681_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_marksman",
    "name": "Common Makai Marksman's Set (Aiming)",
    "itemName": "Common Makai Marksman's Battlegarb",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17215,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043768_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Marksman's Eyepatch",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17214,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040964_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Marksman's Battlegarb",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17215,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043768_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Marksman's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17216,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044510_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Marksman's Slops",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17217,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045879_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Marksman's Boots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17218,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046679_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_markswoman",
    "name": "Common Makai Markswoman's Set (Aiming F)",
    "itemName": "Common Makai Markswoman's Battledress",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17220,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043766_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Markswoman's Ribbon",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17219,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041667_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Markswoman's Battledress",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17220,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043766_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Markswoman's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17221,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044508_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Markswoman's Quartertights",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17222,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045881_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Markswoman's Longboots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17223,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046681_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_vanguard",
    "name": "Common Makai Vanguard's Set (Scouting)",
    "itemName": "Common Makai Vanguard's Battlegarb",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange II",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 37463,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043768_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Vanguard's Monocle",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 37462,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040964_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Vanguard's Battlegarb",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 37463,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043768_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Vanguard's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 37464,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044510_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Vanguard's Leggings",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 37465,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045879_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Vanguard's Boots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 37466,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046679_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_vanbreaker",
    "name": "Common Makai Vanbreaker's Set (Scouting F)",
    "itemName": "Common Makai Vanbreaker's Battledress",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange II",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 37468,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043766_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Vanbreaker's Ribbon",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 37467,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041667_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Vanbreaker's Battledress",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 37468,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043766_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Vanbreaker's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 37469,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044508_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Vanbreaker's Quartertights",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 37470,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045881_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Vanbreaker's Longboots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 37471,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046681_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_harbinger",
    "name": "Common Makai Harbinger's Set (Maiming)",
    "itemName": "Common Makai Harbinger's Battlegarb",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange II",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 37473,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043764_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Harbinger's Facemask",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 37472,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040501_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Harbinger's Battlegarb",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 37473,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043764_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Harbinger's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 37474,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044502_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Harbinger's Leggings",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 37475,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045879_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Harbinger's Boots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 37476,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046679_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_harrower",
    "name": "Common Makai Harrower's Set (Maiming F)",
    "itemName": "Common Makai Harrower's Jerkin",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange II",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 37478,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043762_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Harrower's Facemask",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 37477,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040501_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Harrower's Jerkin",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 37478,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043762_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Harrower's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 37479,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044508_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Harrower's Quartertights",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 37480,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045881_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Harrower's Longboots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 37481,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046681_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_sun_guide",
    "name": "Common Makai Sun Guide's Set (Casting)",
    "itemName": "Common Makai Sun Guide's Oilskin",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange III",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17225,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043760_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Sun Guide's Circlet",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17224,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040739_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Sun Guide's Oilskin",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17225,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043760_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Sun Guide's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17226,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044506_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Sun Guide's Slops",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17227,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045879_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Sun Guide's Boots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17228,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046679_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_moon_guide",
    "name": "Common Makai Moon Guide's Set (Casting F)",
    "itemName": "Common Makai Moon Guide's Gown",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange III",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17230,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043758_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Moon Guide's Circlet",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17229,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041665_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Moon Guide's Gown",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17230,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043758_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Moon Guide's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17231,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044504_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Moon Guide's Quartertights",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17232,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045881_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Moon Guide's Longboots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17233,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046681_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_priest",
    "name": "Common Makai Priest's Set (Healing)",
    "itemName": "Common Makai Priest's Doublet Robe",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange III",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17235,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043756_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Priest's Coronet",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17234,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040737_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Priest's Doublet Robe",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17235,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043756_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Priest's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17236,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044502_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Priest's Slops",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17237,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045879_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Priest's Boots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17238,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046679_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_priestess",
    "name": "Common Makai Priestess's Set (Healing F)",
    "itemName": "Common Makai Priestess's Jerkin",
    "category": "Glamour",
    "mgpCost": 200000,
    "costNote": "GARO MGP Set · 20k Head · 100k Body · 25k Hands · 30k Legs · 25k Feet",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange III",
    "unlockNote": "Undyeable MGP versions of the GARO collaboration gear (do not count toward Disreputable Priest title achievements).",
    "itemId": 17240,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043754_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Common Makai Priestess's Headdress",
        "slot": "Head",
        "mgpCost": 20000,
        "itemId": 17239,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040737_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Priestess's Jerkin",
        "slot": "Body",
        "mgpCost": 100000,
        "itemId": 17240,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043754_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Priestess's Fingerless Gloves",
        "slot": "Hands",
        "mgpCost": 25000,
        "itemId": 17241,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044508_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Priestess's Skirt",
        "slot": "Legs",
        "mgpCost": 30000,
        "itemId": 17242,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045881_hr1.tex&format=png"
      },
      {
        "itemName": "Common Makai Priestess's Longboots",
        "slot": "Feet",
        "mgpCost": 25000,
        "itemId": 17243,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046677_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_makai_tarnished_weapons",
    "name": "Tarnished Makai Weapons & Shield (Set)",
    "itemName": "Tarnished Fanged Wolf",
    "category": "Glamour",
    "mgpCost": 1400000,
    "costNote": "100,000 MGP per weapon (14 GARO weapons & Divine Beast Shield)",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.4, Y:6.7)",
    "shopTab": "Prize Exchange I & III",
    "unlockNote": "Undyeable MGP versions of GARO weapons sold at Prize Claim.",
    "itemId": 17165,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030557_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Tarnished Fanged Wolf",
        "slot": "Gladiator's Arm",
        "mgpCost": 100000,
        "itemId": 17165,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030557_hr1.tex&format=png"
      },
      {
        "itemName": "Divine Beast Shield",
        "slot": "Shield",
        "mgpCost": 100000,
        "itemId": 17178,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030150_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Makai Fists",
        "slot": "Pugilist's Arm",
        "mgpCost": 100000,
        "itemId": 17166,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031123_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Darkness",
        "slot": "Marauder's Arm",
        "mgpCost": 100000,
        "itemId": 17167,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031530_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished White Night",
        "slot": "Lancer's Arm",
        "mgpCost": 100000,
        "itemId": 17168,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031930_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Makai Bow",
        "slot": "Archer's Arm",
        "mgpCost": 100000,
        "itemId": 17169,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F032000%2F032322_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Silver Wolves",
        "slot": "Rogue's Arm",
        "mgpCost": 100000,
        "itemId": 17170,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033909_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Hell Light",
        "slot": "Dark Knight's Arm",
        "mgpCost": 100000,
        "itemId": 17171,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F034000%2F034283_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Makai Hand Mortar",
        "slot": "Machinist's Arm",
        "mgpCost": 100000,
        "itemId": 17172,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F034000%2F034683_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Mado Staff",
        "slot": "Two–handed Conjurer's Arm",
        "mgpCost": 100000,
        "itemId": 17173,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F032000%2F032705_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Mado Brush",
        "slot": "Two–handed Thaumaturge's Arm",
        "mgpCost": 100000,
        "itemId": 17174,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033073_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Mado Chronicle",
        "slot": "Arcanist's Grimoire",
        "mgpCost": 100000,
        "itemId": 17175,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033574_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Makai Chronicle",
        "slot": "Scholar's Arm",
        "mgpCost": 100000,
        "itemId": 17176,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F033000%2F033575_hr1.tex&format=png"
      },
      {
        "itemName": "Tarnished Mado Sphere",
        "slot": "Astrologian's Arm",
        "mgpCost": 100000,
        "itemId": 17177,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F034000%2F034882_hr1.tex&format=png"
      }
    ]
  },
  {
    "id": "prize_spring_boutique_set",
    "name": "Spring Boutique Attire (Set)",
    "itemName": "Spring Shirt",
    "category": "Glamour",
    "mgpCost": null,
    "costNote": "23,166 Gil total · Fashion Report Boutique Unlock (Kasumi)",
    "vendor": "Kasumi (Boutique Vendor)",
    "coords": "The Gold Saucer (X:7.3, Y:7.4)",
    "shopTab": "Enter Boutique",
    "unlockNote": "Unlocked at Kasumi's Boutique by accumulating Fashion Report cumulative points.",
    "itemId": 21938,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042598_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Spring Shirt",
        "slot": "Body",
        "mgpCost": null,
        "itemId": 21938,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042598_hr1.tex&format=png",
        "costNote": "8,910 Gil"
      },
      {
        "itemName": "Spring Bottoms",
        "slot": "Legs",
        "mgpCost": null,
        "itemId": 21939,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F047000%2F047412_hr1.tex&format=png",
        "costNote": "8,910 Gil"
      },
      {
        "itemName": "Spring Shoes",
        "slot": "Feet",
        "mgpCost": null,
        "itemId": 21940,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F049000%2F049162_hr1.tex&format=png",
        "costNote": "5,346 Gil"
      }
    ]
  },
  {
    "id": "prize_cactuar_pajamas",
    "name": "Cactuar Pajamas (Set)",
    "itemName": "Cactuar Pajama Shirt",
    "category": "Glamour",
    "mgpCost": null,
    "costNote": "Crafted (WVR) / Market Board · Popular Fashion Report Staple",
    "vendor": "Weaver Master Craft / Treasure Map Cloth",
    "coords": "Gold Saucer / Market Board",
    "shopTab": "Crafted / Tradeable",
    "unlockNote": "Checks inventory, Glamour Dresser, and Armoire for all 4 Cactuar Pajama pieces (and the Patch 7.1 Outfit box).",
    "itemId": 40409,
    "outfitItemId": 45519,
    "outfitName": "Cactuar Pajamas",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042973_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Cactuar Pajama Eye Mask",
        "slot": "Head",
        "mgpCost": null,
        "itemId": 40408,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F056000%2F056592_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Cactuar Pajama Shirt",
        "slot": "Body",
        "mgpCost": null,
        "itemId": 40409,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042973_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Cactuar Pajama Bottoms",
        "slot": "Legs",
        "mgpCost": null,
        "itemId": 40410,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F057000%2F057501_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Cactuar Pajama Slippers",
        "slot": "Feet",
        "mgpCost": null,
        "itemId": 40411,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F049000%2F049595_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      }
    ]
  },
  {
    "id": "prize_high_house_set",
    "name": "High House Attire (Set)",
    "itemName": "High House Justaucorps",
    "category": "Glamour",
    "mgpCost": null,
    "costNote": "Crafted (WVR/LTW) / Market Board · Frequent Fashion Report Theme",
    "vendor": "Crafted / Market Board",
    "coords": "Market Board / Fashion Report Staple",
    "shopTab": "Crafted / Tradeable",
    "itemId": 13266,
    "outfitItemId": 45171,
    "outfitName": "High House Attire (Justaucorps)",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042483_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "High House Cloche",
        "slot": "Head",
        "mgpCost": null,
        "itemId": 13269,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041299_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "High House Justaucorps",
        "slot": "Body (Justaucorps)",
        "mgpCost": null,
        "itemId": 13266,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042483_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "High House Bustle",
        "slot": "Body (Bustle)",
        "mgpCost": null,
        "itemId": 13270,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042484_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "High House Breeches",
        "slot": "Legs",
        "mgpCost": null,
        "itemId": 13267,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045721_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "High House Boots",
        "slot": "Feet (Boots)",
        "mgpCost": null,
        "itemId": 13268,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046566_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "High House Halfboots",
        "slot": "Feet (Halfboots)",
        "mgpCost": null,
        "itemId": 13271,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046567_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      }
    ]
  },
  {
    "id": "prize_thavnairian_set",
    "name": "Thavnairian Attire (Set)",
    "itemName": "Thavnairian Bustier",
    "category": "Glamour",
    "mgpCost": null,
    "costNote": "Crafted (WVR/LTW) / Market Board · Classic Fashion Report Staple",
    "vendor": "Crafted / Market Board",
    "coords": "Market Board / Fashion Report Staple",
    "shopTab": "Crafted / Tradeable",
    "itemId": 10393,
    "outfitItemId": 45164,
    "outfitName": "Thavnairian Attire (Bustier)",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042441_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Thavnairian Turban",
        "slot": "Head (Turban)",
        "mgpCost": null,
        "itemId": 10387,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041243_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Headdress",
        "slot": "Head (Headdress)",
        "mgpCost": null,
        "itemId": 10392,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F040000%2F040693_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Bolero",
        "slot": "Body (Bolero)",
        "mgpCost": null,
        "itemId": 10388,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042440_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Bustier",
        "slot": "Body (Bustier)",
        "mgpCost": null,
        "itemId": 10393,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042441_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Gloves",
        "slot": "Hands (Gloves)",
        "mgpCost": null,
        "itemId": 10389,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044332_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Armlets",
        "slot": "Hands (Armlets)",
        "mgpCost": null,
        "itemId": 10394,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048263_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Sarouel",
        "slot": "Legs (Sarouel)",
        "mgpCost": null,
        "itemId": 10390,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045596_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Tights",
        "slot": "Legs (Tights)",
        "mgpCost": null,
        "itemId": 10395,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045597_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Babouches",
        "slot": "Feet (Babouches)",
        "mgpCost": null,
        "itemId": 10391,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046475_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      },
      {
        "itemName": "Thavnairian Sandals",
        "slot": "Feet (Sandals)",
        "mgpCost": null,
        "itemId": 10396,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F049000%2F049844_hr1.tex&format=png",
        "costNote": "Crafted / Market Board"
      }
    ]
  },
  {
    "id": "prize_lucian_prince_set",
    "name": "Lucian Prince's Attire (Set)",
    "itemName": "Lucian Prince's Jacket",
    "category": "Glamour",
    "mgpCost": null,
    "costNote": "FFXV Collaboration Quest (\"A Nocturne for Heroes\" / Gold Saucer Event)",
    "vendor": "Event Quest Reward / Calamity Salvager",
    "coords": "Ul'dah / The Gold Saucer (X:5.3, Y:6.3)",
    "shopTab": "Event Crossover",
    "unlockNote": "Awarded by completing the FFXV collaboration questline alongside the Regalia Type-G MGP mount.",
    "itemId": 24608,
    "outfitItemId": 45336,
    "outfitName": "Lucian Prince's Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043848_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Lucian Prince's Jacket",
        "slot": "Body",
        "mgpCost": null,
        "itemId": 24608,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043848_hr1.tex&format=png",
        "costNote": "Quest Reward"
      },
      {
        "itemName": "Lucian Prince's Fingerless Glove",
        "slot": "Hands",
        "mgpCost": null,
        "itemId": 24609,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044658_hr1.tex&format=png",
        "costNote": "Quest Reward"
      },
      {
        "itemName": "Lucian Prince's Bottoms",
        "slot": "Legs",
        "mgpCost": null,
        "itemId": 24610,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045772_hr1.tex&format=png",
        "costNote": "Quest Reward"
      },
      {
        "itemName": "Lucian Prince's Boots",
        "slot": "Feet",
        "mgpCost": null,
        "itemId": 24611,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F049000%2F049195_hr1.tex&format=png",
        "costNote": "Quest Reward"
      }
    ]
  },
  {
    "id": "prize_leonhart_set",
    "name": "Leonhart Attire (Set)",
    "itemName": "Leonhart Jacket",
    "category": "Glamour",
    "mgpCost": null,
    "costNote": "Veteran Rewards / Achievement Certificates (Not MGP)",
    "vendor": "Jonathas (Achievement Certificates)",
    "coords": "Old Gridania (X:10.6, Y:6.3)",
    "shopTab": "Achievement Certificates",
    "unlockNote": "Unlocked via Achievement Certificates or Legacy Veteran Rewards (listed here for Fashion Report & set inspection).",
    "itemId": 17496,
    "outfitItemId": 45270,
    "outfitName": "Leonhart Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043744_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Leonhart Jacket",
        "slot": "Body",
        "mgpCost": null,
        "itemId": 17496,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F043000%2F043744_hr1.tex&format=png",
        "costNote": "Achievement Certificate / Veteran"
      },
      {
        "itemName": "Leonhart Gloves",
        "slot": "Hands",
        "mgpCost": null,
        "itemId": 17497,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044493_hr1.tex&format=png",
        "costNote": "Achievement Certificate / Veteran"
      },
      {
        "itemName": "Leonhart Bottoms",
        "slot": "Legs",
        "mgpCost": null,
        "itemId": 17498,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045852_hr1.tex&format=png",
        "costNote": "Achievement Certificate / Veteran"
      },
      {
        "itemName": "Leonhart Boots",
        "slot": "Feet",
        "mgpCost": null,
        "itemId": 17499,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046670_hr1.tex&format=png",
        "costNote": "Achievement Certificate / Veteran"
      }
    ]
  },
  {
    "id": "prize_strife_set",
    "name": "Strife Attire (Set)",
    "itemName": "Strife Vest",
    "category": "Glamour",
    "mgpCost": null,
    "costNote": "Veteran Rewards (330 Days) / Achievement Certificates (Not MGP)",
    "vendor": "Jonathas (Achievement Certificates)",
    "coords": "Old Gridania (X:10.6, Y:6.3)",
    "shopTab": "Achievement Certificates",
    "unlockNote": "Cloud Strife's attire unlocked via Veteran Rewards (listed here for Fashion Report & set inspection).",
    "itemId": 10042,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042414_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "Strife Vest",
        "slot": "Body",
        "mgpCost": null,
        "itemId": 10042,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042414_hr1.tex&format=png",
        "costNote": "Veteran Reward"
      },
      {
        "itemName": "Strife Gloves",
        "slot": "Hands",
        "mgpCost": null,
        "itemId": 10043,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044299_hr1.tex&format=png",
        "costNote": "Veteran Reward"
      },
      {
        "itemName": "Strife Bags",
        "slot": "Legs",
        "mgpCost": null,
        "itemId": 10044,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045524_hr1.tex&format=png",
        "costNote": "Veteran Reward"
      },
      {
        "itemName": "Strife Boots",
        "slot": "Feet",
        "mgpCost": null,
        "itemId": 10045,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046441_hr1.tex&format=png",
        "costNote": "Veteran Reward"
      }
    ]
  },
  {
    "id": "prize_angel_wings",
    "name": "Angel Wings",
    "itemName": "Angel Wings",
    "category": "Fashion Accessory",
    "mgpCost": 500000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "unlockNote": "Gold Saucer fashion accessory wings.",
    "itemId": 33041,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F058000%2F058013_hr1.tex&format=png"
  },
  {
    "id": "prize_gold_paper_parasol",
    "name": "Gold Paper Parasol",
    "itemName": "Gold Paper Parasol",
    "category": "Fashion Accessory",
    "mgpCost": 200000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "unlockNote": "Elegant gilded parasol fashion accessory.",
    "itemId": 31323,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F058000%2F058005_hr1.tex&format=png"
  },
  {
    "id": "prize_face_oval_spectacles",
    "name": "The Faces We Wear - Oval Spectacles",
    "itemName": "The Faces We Wear - Oval Spectacles",
    "category": "Fashion Accessory",
    "mgpCost": 100000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 44259,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_minstrel_spectacles",
    "name": "The Faces We Wear - Minstrel's Spectacles",
    "itemName": "The Faces We Wear - Minstrel's Spectacles",
    "category": "Fashion Accessory",
    "mgpCost": 90000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 44268,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_elegant_rimless",
    "name": "The Faces We Wear - Elegant Rimless Glasses",
    "itemName": "The Faces We Wear - Elegant Rimless Glasses",
    "category": "Fashion Accessory",
    "mgpCost": 90000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 45004,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_rimless",
    "name": "The Faces We Wear - Rimless Glasses",
    "itemName": "The Faces We Wear - Rimless Glasses",
    "category": "Fashion Accessory",
    "mgpCost": 70000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 44266,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_oval_reading",
    "name": "The Faces We Wear - Oval Reading Glasses",
    "itemName": "The Faces We Wear - Oval Reading Glasses",
    "category": "Fashion Accessory",
    "mgpCost": 70000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 45003,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_shaded_visor",
    "name": "The Faces We Wear - Shaded Visor",
    "itemName": "The Faces We Wear - Shaded Visor",
    "category": "Fashion Accessory",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 46843,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_pince_nez",
    "name": "The Faces We Wear - Contemporary Pince-nez",
    "itemName": "The Faces We Wear - Contemporary Pince-nez",
    "category": "Fashion Accessory",
    "mgpCost": 40000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 44265,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_magnifiers",
    "name": "The Faces We Wear - Magnifiers",
    "itemName": "The Faces We Wear - Magnifiers",
    "category": "Fashion Accessory",
    "mgpCost": 40000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 45000,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_thick_rimmed",
    "name": "The Faces We Wear - Thick-rimmed Glasses",
    "itemName": "The Faces We Wear - Thick-rimmed Glasses",
    "category": "Fashion Accessory",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 44267,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_eyepatch_left",
    "name": "The Faces We Wear - Metallic Eyepatch (Left)",
    "itemName": "The Faces We Wear - Metallic Eyepatch (Left)",
    "category": "Fashion Accessory",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 48151,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_face_eyepatch_right",
    "name": "The Faces We Wear - Metallic Eyepatch (Right)",
    "itemName": "The Faces We Wear - Metallic Eyepatch (Right)",
    "category": "Fashion Accessory",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 48730,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026074_hr1.tex&format=png"
  },
  {
    "id": "prize_emperors_new_set",
    "name": "The Emperor's New Set (Invisible Glamour)",
    "itemName": "The Emperor's New Shield",
    "category": "Fashion Accessory",
    "mgpCost": 100000,
    "costNote": "100,000 MGP (Shield at Prize Claim) · Armor & Jewelry sold for Gil at Tataroga",
    "vendor": "Gold Saucer Prize Claim & Tataroga",
    "coords": "The Gold Saucer (X:5.1, Y:6.7) · Mor Dhona (X:22.2, Y:6.8)",
    "shopTab": "Prize Exchange (Weapons) / Purveyor of Prisms",
    "unlockNote": "The Emperor's New Shield is a 100,000 MGP Gold Saucer exclusive; all other invisible pieces are sold by Tataroga in Mor Dhona (after 'A Self-improving Man').",
    "itemId": 30067,
    "outfitItemId": 45156,
    "outfitName": "The Emperor's New Attire",
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030150_hr1.tex&format=png",
    "pieces": [
      {
        "itemName": "The Emperor's New Shield",
        "slot": "Off Hand (Shield)",
        "mgpCost": 100000,
        "itemId": 30067,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F030000%2F030150_hr1.tex&format=png"
      },
      {
        "itemName": "The Emperor's New Fists",
        "slot": "Main Hand (PGL/MNK)",
        "mgpCost": null,
        "itemId": 13775,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F031000%2F031104_hr1.tex&format=png",
        "costNote": "363 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Hat",
        "slot": "Head",
        "mgpCost": null,
        "itemId": 10032,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F041000%2F041227_hr1.tex&format=png",
        "costNote": "65 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Robe",
        "slot": "Body",
        "mgpCost": null,
        "itemId": 10033,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F042000%2F042422_hr1.tex&format=png",
        "costNote": "94 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Gloves",
        "slot": "Hands",
        "mgpCost": null,
        "itemId": 10034,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F044000%2F044305_hr1.tex&format=png",
        "costNote": "65 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Breeches",
        "slot": "Legs",
        "mgpCost": null,
        "itemId": 10035,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F045000%2F045539_hr1.tex&format=png",
        "costNote": "94 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Boots",
        "slot": "Feet",
        "mgpCost": null,
        "itemId": 10036,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F046000%2F046446_hr1.tex&format=png",
        "costNote": "65 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Earrings",
        "slot": "Earrings",
        "mgpCost": null,
        "itemId": 9293,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F055000%2F055316_hr1.tex&format=png",
        "costNote": "65 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Necklace",
        "slot": "Necklace",
        "mgpCost": null,
        "itemId": 9292,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F054000%2F054909_hr1.tex&format=png",
        "costNote": "65 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Bracelet",
        "slot": "Bracelets",
        "mgpCost": null,
        "itemId": 9294,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F055000%2F055714_hr1.tex&format=png",
        "costNote": "65 Gil · Tataroga"
      },
      {
        "itemName": "The Emperor's New Ring",
        "slot": "Ring",
        "mgpCost": null,
        "itemId": 9295,
        "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F054000%2F054561_hr1.tex&format=png",
        "costNote": "65 Gil · Tataroga"
      }
    ]
  },
  {
    "id": "prize_false_nails",
    "name": "False Nails",
    "itemName": "False Nails",
    "category": "Fashion Accessory",
    "mgpCost": null,
    "costNote": "15,000 Gil / Ananta Tribal Quests (Trusted) · Fashion Report Staple",
    "vendor": "Madhura (Ananta Quartermaster)",
    "coords": "The Fringes (X:21.0, Y:26.2)",
    "shopTab": "Ananta Dreamstaff / Gil",
    "unlockNote": "Dyeable manicure hand-slot glamour frequently featured in Fashion Report.",
    "itemId": 22361,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F048000%2F048278_hr1.tex&format=png"
  },
  {
    "id": "prize_calming_parasol",
    "name": "Calming Checkered Parasol",
    "itemName": "Calming Checkered Parasol",
    "category": "Fashion Accessory",
    "mgpCost": null,
    "costNote": "900 Skybuilders' Scrips / Market Board",
    "vendor": "Enie (Skybuilders' Scrip Exchange)",
    "coords": "The Firmament (X:12.0, Y:14.0)",
    "shopTab": "Skybuilders' Scrips",
    "itemId": 31324,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F058000%2F058006_hr1.tex&format=png"
  },
  {
    "id": "prize_emote_36919",
    "name": "Easily at Ease",
    "itemName": "Ballroom Etiquette - Easily at Ease",
    "category": "Emote",
    "mgpCost": 100000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 36919,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026435_hr1.tex&format=png"
  },
  {
    "id": "prize_emote_36918",
    "name": "Forearmed Is Well Armed",
    "itemName": "Ballroom Etiquette - Forearmed Is Well Armed",
    "category": "Emote",
    "mgpCost": 100000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 36918,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026435_hr1.tex&format=png"
  },
  {
    "id": "prize_emote_13706",
    "name": "The Thavnairian Dance",
    "itemName": "Ballroom Etiquette - The Thavnairian Dance",
    "category": "Emote",
    "mgpCost": 80000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 13706,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026435_hr1.tex&format=png"
  },
  {
    "id": "prize_emote_13707",
    "name": "The Gold Dance",
    "itemName": "Ballroom Etiquette - The Gold Dance",
    "category": "Emote",
    "mgpCost": 80000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 13707,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026435_hr1.tex&format=png"
  },
  {
    "id": "prize_emote_31404",
    "name": "The Bee's Knees",
    "itemName": "Ballroom Etiquette - The Bee's Knees",
    "category": "Emote",
    "mgpCost": 80000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 31404,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026435_hr1.tex&format=png"
  },
  {
    "id": "prize_emote_44510",
    "name": "Fancy Beverages",
    "itemName": "Ballroom Etiquette - Fancy Beverages",
    "category": "Emote",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 44510,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026435_hr1.tex&format=png"
  },
  {
    "id": "prize_emote_22497",
    "name": "Pursuing Happiness",
    "itemName": "Ballroom Etiquette - Pursuing Happiness",
    "category": "Emote",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 22497,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026435_hr1.tex&format=png"
  },
  {
    "id": "prize_emote_bewilderment",
    "name": "Bewilderment (/aback)",
    "itemName": "Ballroom Etiquette - Bewilderment",
    "category": "Emote",
    "mgpCost": null,
    "costNote": "5,000 Gil · Fashion Report Boutique Unlock (Kasumi)",
    "vendor": "Kasumi (Boutique Vendor)",
    "coords": "The Gold Saucer (X:7.3, Y:7.4)",
    "shopTab": "Enter Boutique",
    "itemId": 22496,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026435_hr1.tex&format=png"
  },
  {
    "id": "prize_barding_16926",
    "name": "Mandervillian Barding",
    "itemName": "Mandervillian Barding",
    "category": "Barding",
    "mgpCost": 150000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 16926,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F058000%2F058650_hr1.tex&format=png"
  },
  {
    "id": "prize_barding_10083",
    "name": "Gambler Barding",
    "itemName": "Gambler Barding",
    "category": "Barding",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 10083,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F058000%2F058592_hr1.tex&format=png"
  },
  {
    "id": "prize_framer_50836",
    "name": "Simple Pink Framer's Kit",
    "itemName": "Simple Pink Framer's Kit",
    "category": "Framer's Kit",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 50836,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026625_hr1.tex&format=png"
  },
  {
    "id": "prize_framer_50837",
    "name": "Simple Violet Framer's Kit",
    "itemName": "Simple Violet Framer's Kit",
    "category": "Framer's Kit",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 50837,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026625_hr1.tex&format=png"
  },
  {
    "id": "prize_framer_50838",
    "name": "Simple Pale Blue Framer's Kit",
    "itemName": "Simple Pale Blue Framer's Kit",
    "category": "Framer's Kit",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 50838,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026625_hr1.tex&format=png"
  },
  {
    "id": "prize_framer_50839",
    "name": "Simple Peach Framer's Kit",
    "itemName": "Simple Peach Framer's Kit",
    "category": "Framer's Kit",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 50839,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026625_hr1.tex&format=png"
  },
  {
    "id": "prize_framer_50840",
    "name": "Simple Lime Framer's Kit",
    "itemName": "Simple Lime Framer's Kit",
    "category": "Framer's Kit",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 50840,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026625_hr1.tex&format=png"
  },
  {
    "id": "prize_framer_50841",
    "name": "Simple Pale Teal Framer's Kit",
    "itemName": "Simple Pale Teal Framer's Kit",
    "category": "Framer's Kit",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 50841,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026625_hr1.tex&format=png"
  },
  {
    "id": "prize_framer_50842",
    "name": "Simple Pale Yellow Framer's Kit",
    "itemName": "Simple Pale Yellow Framer's Kit",
    "category": "Framer's Kit",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 50842,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026625_hr1.tex&format=png"
  },
  {
    "id": "prize_framer_50843",
    "name": "Simple Yellow Framer's Kit",
    "itemName": "Simple Yellow Framer's Kit",
    "category": "Framer's Kit",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Registrable Miscellany)",
    "itemId": 50843,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F026000%2F026625_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_33129",
    "name": "A Fine Death Orchestrion Roll",
    "itemName": "A Fine Death Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 33129,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_30258",
    "name": "Vamo' alla Flamenco Orchestrion Roll",
    "itemName": "Vamo' alla Flamenco Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 30258,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_22485",
    "name": "Triumph Orchestrion Roll",
    "itemName": "Triumph Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 22485,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_22488",
    "name": "Revenge Twofold Orchestrion Roll",
    "itemName": "Revenge Twofold Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 22488,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_24343",
    "name": "Rise of Heroes (Chiptune Version) Orchestrion Roll",
    "itemName": "Rise of Heroes (Chiptune Version) Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 24343,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_14248",
    "name": "Torn from the Heavens Orchestrion Roll",
    "itemName": "Torn from the Heavens Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 14248,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_37436",
    "name": "Gateway to Paradise Orchestrion Roll",
    "itemName": "Gateway to Paradise Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 37436,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_38654",
    "name": "Shuffle or Boogie Orchestrion Roll",
    "itemName": "Shuffle or Boogie Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 50000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 38654,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_25060",
    "name": "Game Theory Orchestrion Roll",
    "itemName": "Game Theory Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 25060,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_14233",
    "name": "Agent of Inquiry Orchestrion Roll",
    "itemName": "Agent of Inquiry Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 14233,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_17642",
    "name": "Tempest Orchestrion Roll",
    "itemName": "Tempest Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 17642,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_17643",
    "name": "Spiral Orchestrion Roll",
    "itemName": "Spiral Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 17643,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_50784",
    "name": "A Fell Air Falleth Orchestrion Roll",
    "itemName": "A Fell Air Falleth Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 50784,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_50785",
    "name": "Persistence Orchestrion Roll",
    "itemName": "Persistence Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 50785,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_50786",
    "name": "Wrath of the Eikons Orchestrion Roll",
    "itemName": "Wrath of the Eikons Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 30000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 50786,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_15824",
    "name": "Battle to the Death - Heavensward Orchestrion Roll",
    "itemName": "Battle to the Death - Heavensward Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 15824,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_16811",
    "name": "Battle Theme 1.x Orchestrion Roll",
    "itemName": "Battle Theme 1.x Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 16811,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41619",
    "name": "Tonitrua ex Machina Orchestrion Roll",
    "itemName": "Tonitrua ex Machina Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41619,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41620",
    "name": "Idylls of the Empire Orchestrion Roll",
    "itemName": "Idylls of the Empire Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41620,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41621",
    "name": "Forevermore - The Grand Duchy of Rosaria Orchestrion Roll",
    "itemName": "Forevermore - The Grand Duchy of Rosaria Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41621,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41622",
    "name": "Before the Storm - Caer Norvent Orchestrion Roll",
    "itemName": "Before the Storm - Caer Norvent Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41622,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41701",
    "name": "The State of the Realm Orchestrion Roll",
    "itemName": "The State of the Realm Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41701,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41702",
    "name": "Who I Really Am Orchestrion Roll",
    "itemName": "Who I Really Am Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41702,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41703",
    "name": "Away (Refrain) Orchestrion Roll",
    "itemName": "Away (Refrain) Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41703,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41704",
    "name": "To Sail Forbidden Seas Orchestrion Roll",
    "itemName": "To Sail Forbidden Seas Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41704,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41705",
    "name": "Find the Flame Orchestrion Roll",
    "itemName": "Find the Flame Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41705,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_41706",
    "name": "Land of Eikons Orchestrion Roll",
    "itemName": "Land of Eikons Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 41706,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_52362",
    "name": "FINAL FANTASY IX: Battle 2 Orchestrion Roll",
    "itemName": "FINAL FANTASY IX: Battle 2 Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 20000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 52362,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_14228",
    "name": "Sport of Kings Orchestrion Roll",
    "itemName": "Sport of Kings Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 15000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 14228,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_14227",
    "name": "Four-sided Circle Orchestrion Roll",
    "itemName": "Four-sided Circle Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 10000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 14227,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_14221",
    "name": "A Cold Wind Orchestrion Roll",
    "itemName": "A Cold Wind Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": 5000,
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 14221,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_orch_daring_dalliances",
    "name": "Daring Dalliances Orchestrion Roll",
    "itemName": "Daring Dalliances Orchestrion Roll",
    "category": "Orchestrion",
    "mgpCost": null,
    "costNote": "5,000 Gil · Fashion Report Boutique Unlock (Kasumi)",
    "vendor": "Kasumi (Boutique Vendor)",
    "coords": "The Gold Saucer (X:7.3, Y:7.4)",
    "shopTab": "Enter Boutique",
    "itemId": 22471,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F025000%2F025945_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_22521",
    "name": "Crystal Tower Striker",
    "itemName": "Crystal Tower Striker",
    "category": "Furnishing",
    "mgpCost": 300000,
    "costNote": "Playable Gold Saucer Mini-Game Housing Furnishing",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 22521,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F052000%2F052631_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_22577",
    "name": "Monster Toss Machine",
    "itemName": "Monster Toss Machine",
    "category": "Furnishing",
    "mgpCost": 300000,
    "costNote": "Playable Gold Saucer Mini-Game Housing Furnishing",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 22577,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F052000%2F052632_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_22578",
    "name": "Cuff-a-Cur Machine",
    "itemName": "Cuff-a-Cur Machine",
    "category": "Furnishing",
    "mgpCost": 300000,
    "costNote": "Playable Gold Saucer Mini-Game Housing Furnishing",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 22578,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F052000%2F052630_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_30424",
    "name": "The Moogle's Paw Machine",
    "itemName": "The Moogle's Paw Machine",
    "category": "Furnishing",
    "mgpCost": 300000,
    "costNote": "Playable Gold Saucer Mini-Game Housing Furnishing",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 30424,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F052000%2F052684_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_30425",
    "name": "Out on a Limb Machine",
    "itemName": "Out on a Limb Machine",
    "category": "Furnishing",
    "mgpCost": 300000,
    "costNote": "Playable Gold Saucer Mini-Game Housing Furnishing",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 30425,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F052000%2F052680_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_30426",
    "name": "The Finer Miner Machine",
    "itemName": "The Finer Miner Machine",
    "category": "Furnishing",
    "mgpCost": 300000,
    "costNote": "Playable Gold Saucer Mini-Game Housing Furnishing",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 30426,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F052000%2F052683_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_44896",
    "name": "Billiard Table",
    "itemName": "Billiard Table",
    "category": "Furnishing",
    "mgpCost": 15000,
    "costNote": "Furnishing Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 44896,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F051000%2F051738_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_44899",
    "name": "Dartboard Cabinet",
    "itemName": "Dartboard Cabinet",
    "category": "Furnishing",
    "mgpCost": 8000,
    "costNote": "Wall-mounted Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 44899,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F051000%2F051568_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_37368",
    "name": "Indoor Climbing Frame",
    "itemName": "Indoor Climbing Frame",
    "category": "Furnishing",
    "mgpCost": 7000,
    "costNote": "Table Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 37368,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F051000%2F051711_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_48106",
    "name": "No-entry Door Partition",
    "itemName": "No-entry Door Partition",
    "category": "Furnishing",
    "mgpCost": 6000,
    "costNote": "Furnishing Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 48106,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F052000%2F052828_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_40650",
    "name": "Cactuar Colony Planter",
    "itemName": "Cactuar Colony Planter",
    "category": "Furnishing",
    "mgpCost": 5000,
    "costNote": "Tabletop Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 40650,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F053000%2F053455_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_15166",
    "name": "Gold Saucer Chandelier",
    "itemName": "Gold Saucer Chandelier",
    "category": "Furnishing",
    "mgpCost": 3000,
    "costNote": "Ceiling Light Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 15166,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F051000%2F051125_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_33265",
    "name": "Aetherolectric Guitar",
    "itemName": "Aetherolectric Guitar",
    "category": "Furnishing",
    "mgpCost": 3000,
    "costNote": "Wall-mounted Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 33265,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F051000%2F051446_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_35572",
    "name": "Dance Pole",
    "itemName": "Dance Pole",
    "category": "Furnishing",
    "mgpCost": 2000,
    "costNote": "Furnishing Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 35572,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F052000%2F052728_hr1.tex&format=png"
  },
  {
    "id": "prize_furn_17575",
    "name": "Stuffed Sabotender",
    "itemName": "Stuffed Sabotender",
    "category": "Furnishing",
    "mgpCost": 2000,
    "costNote": "Tabletop Housing Item",
    "vendor": "Gold Saucer Attendant (Prize Claim)",
    "coords": "The Gold Saucer (X:5.1, Y:6.7)",
    "shopTab": "Prize Exchange (Music/Furnishings)",
    "itemId": 17575,
    "icon": "https://v2.xivapi.com/api/asset?path=ui%2Ficon%2F053000%2F053142_hr1.tex&format=png"
  }
];
