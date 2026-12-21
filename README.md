# 🛡️ Eorzea Loot Ledger

*Eorzea Loot Ledger* is a desktop companion utility for *Final Fantasy XIV* (Dawntrail 7.5+) built to take the headache out of multi-retainer inventory management, gear progression, glamour storage, currency exchanges, and completionist tracking.

<img width="1492" height="1048" alt="Eorzea Loot Ledger Character Screen" src="https://github.com/user-attachments/assets/a18926ba-0ff1-4478-a5d9-a6f96d82a087" />



## ⚠️ Prerequisites

- **Windows PC with [XIVLauncher](https://goatcorp.github.io/) & Dalamud:** Live inventory, retainer, glamour dresser, and gear syncing requires running *Final Fantasy XIV* through XIVLauncher with Dalamud enabled. *(Lodestone character lookup works standalone without the plugin.)*

## 🌟 Key Highlights

- **🎒 Unified Bag, Armoury & Retainer Inspector:** Search, sort, and filter across your Player Bags, Chocobo Saddlebag, Armoury Chest, Glamour Dresser, Armoire, and up to 9 Retainers (including retainer-equipped gear) with Compact, Grid, and Card views.
- **🔍 Item Inspector & Triage Verdicts:** Hover tooltips and a full Item Inspector showing exact per-container stack locations, actionable keep/sell/desynth/GC delivery recommendations, and click-to-copy vendor coordinates.
- **👗 Glamour Dresser & Armoire Organizer:** Track stored outfits, spot `Ready to Store` items cluttering your bags/retainers, catch `Space Savers` that belong in the Armoire, and filter by `Outfit Set` or `1-Dye / 2-Dye Channel` support.
- **⚔️ Gear Upgrade Matrix & Raid Token Tracker:** Compare equipped gear against Tomestone, Crafted (HQ), Savage Raid, and Alliance Raid tiers with instant stat deltas and token buyout tracking.
- **🔮 Relic Weapon, Tool & Field Operations Planner:** Track material steps across major relic lines alongside dedicated Eureka, Bozja, and Zadnor progression and lockbox checklists.
- **📘 Limited Jobs Codex (Blue Mage Spellbook & Beastmaster):** Read-only progression codex for Blue Mage spells (#001–#124) and Beastmaster beasts (#01–#50) with official icons, Grid/Cards views, and click-to-inspect modals detailing acquisition sources, habitats, weather, and unlock notes.
- **🪙 Currency Exchange, Duty Loot & Completionist Checklists:** Track Tomestones, Allied Society currencies, Scrips, Triple Triad cards, Gold Saucer rewards, Quests, and Titles/Achievements—with retired items automatically flagged and excluded from completion percentages.
- **📈 Universalis Market Board Integration:** Live world and data center pricing paired with NPC vendor comparisons to help you decide what to sell, desynth, or turn in for Grand Company seals.
- **⚡ Hands-Free Dalamud Sync:** Automatic background syncing via the companion Dalamud plugin—no slash commands or manual exports required.

## 📦 Quick Start / Installation

1. Go to the [Latest Release](https://github.com/Stamoose/Eorzea-Loot-Ledger/releases/latest) and download **two** files under **Assets**:
   - **Desktop App (pick one):**
     - `Eorzea-Loot-Ledger-SETUP-Installer-<version>.exe` *(Recommended — includes automatic in-app updates & bundled Dalamud plugin)*
     - `Eorzea-Loot-Ledger-PORTABLE-Standalone-<version>.exe` *(Single-file portable app)*
   - **Dalamud Sync Plugin (required for live sync):**
     - `EorzeaLootLedger-Plugin.zip` *(Contains `EorzeaLootLedger.dll` & `EorzeaLootLedger.json`)*
2. **Enable the Dalamud Plugin (One-Time Setup):**
   - Extract `EorzeaLootLedger-Plugin.zip` to a permanent folder on your PC (e.g., `C:\DalamudPlugins\EorzeaLootLedger`).
   - In FFXIV, open `/xlsettings` → **Experimental** → **Enable Developer Mode** → **Dev Plugin Locations**, select `EorzeaLootLedger.dll`, and click **Save**.
   - Open `/xlplugins` → **Dev Plugins** and enable **Eorzea Loot Ledger Sync**.
3. **Launch Eorzea Loot Ledger** — your bags, armoury chest, saddlebag, retainers, glamour dresser, and armoire sync automatically in the background.

## 🔒 Security & Antivirus Verification

Because *Eorzea Loot Ledger* is a free, open-source project without a paid commercial code-signing certificate, newly released builds may occasionally trigger false-positive warnings on Windows until Microsoft clears the new file hash:

- **Post-Release Microsoft Review:** Every new release executable (`SETUP-Installer` and `PORTABLE-Standalone`) is submitted directly to **Microsoft Security Intelligence** immediately after publishing, though automated and analyst clearance typically takes **12–48 hours**.
- **Windows SmartScreen (*"Windows protected your PC"*):** On first launch of a fresh release, click **More info → Run anyway** (or right-click the `.exe` → **Properties** → check **Unblock**).
- **Windows Defender / Browser Download Block:** If Defender flags a brand-new release immediately after upload, you can either wait 24–48 hours for Microsoft's cloud definitions to update, use the `PORTABLE-Standalone` build, or restore/allow the file under **Windows Security → Virus & threat protection → Protection history**.
- **Verify Your Download:** All source code and release builds are compiled transparently from this repository; you can also compare your downloaded file's SHA-256 hash against the checksum listed under **Assets** on the [Releases](https://github.com/Stamoose/Eorzea-Loot-Ledger/releases) page.

## 💡 How In-Game Inventory Loading Works

Because FFXIV loads storage containers on demand in client memory, here is what triggers each container to sync:

- **Equipped Gear, Bags & Armoury Chest:** Sync automatically upon login or zoning.
- **Chocobo Saddlebag:** Open your **Chocobo Saddlebag** once in-game so FFXIV loads its contents into memory.
- **Retainers & Retainer-Equipped Gear:** Interact with any **Summoning Bell** and select each retainer to sync *(you do not need to open their individual inventory screens)*.
- **Glamour Dresser & Armoire:** Open them once at an **Inn Room** or **Squadron Barracks** so FFXIV loads their contents into memory.

---
## 📸 Screenshots
<img width="1494" height="1049" alt="Raid Gear Tracker" src="https://github.com/user-attachments/assets/6bb7faed-3cda-4662-b986-0e65429cb1d4" />
<img width="1499" height="1056" alt="Market Board Data" src="https://github.com/user-attachments/assets/a6b29124-7ebb-4c78-90f5-d52ed1e437eb" />
<img width="1494" height="1049" alt="Quest Progression" src="https://github.com/user-attachments/assets/8d46c534-698f-40a1-a558-0650cb23118a" />
<img width="1493" height="1050" alt="Field Operations Tracking" src="https://github.com/user-attachments/assets/fd50a639-25c5-47ae-ab8b-7db7dabdae08" />

## 👤 About the Author

Built by **Moose** (**Mergood Windwalker** on Excalibur · Aether), a longtime *Final Fantasy XIV* player, relic grinder, and multi-retainer hoarder. I created *Eorzea Loot Ledger* first and foremost for myself, to solve the everyday headache of tracking gear upgrades, glamour storage, field operation mats, and completionist checklists across nine retainers without juggling spreadsheets. If anyone else benefits from my personal project, please feel free to let me know what's good, what's bad, or what's needed.

Feedback, bug reports, and feature ideas are always welcome via [GitHub Issues](https://github.com/Stamoose/Eorzea-Loot-Ledger/issues).

---
*FINAL FANTASY is a registered trademark of Square Enix Holdings Co., Ltd. FINAL FANTASY XIV © SQUARE ENIX CO., LTD. All Rights Reserved. This application is an unofficial third-party utility and is not affiliated with Square Enix.*
