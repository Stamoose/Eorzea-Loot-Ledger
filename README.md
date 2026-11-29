## 🛡️ About Eorzea Loot Ledger

**Eorzea Loot Ledger** is a desktop companion utility for *Final Fantasy XIV* (Dawntrail 7.5+) built to take the headache out of multi-retainer inventory management, gear progression, currency exchanges, and relic farming.

## ⚠️ Prerequisites

* **Windows PC with [XIVLauncher](https://goatcorp.github.io/) & Dalamud Enabled:** Live inventory, retainer, glamour dresser, and gear syncing requires running *Final Fantasy XIV* through XIVLauncher with Dalamud active.
* **Platform Compatibility:** Not compatible with the default Square Enix launcher, macOS, or PlayStation/Xbox consoles (Lodestone character lookup works standalone, while live bag and retainer tracking requires Dalamud).

## 🌟 Key Highlights

* **🎒 Unified Bag, Armoury & Retainer Inspector:** Search, sort, and filter across your Player Bags, Chocobo Saddlebag, Armoury Chest, Glamour Dresser, Armoire, and up to 9 Retainers (including retainer-equipped gear) with Compact, Grid, and Card views.
* **⚔️ Gear Upgrade Matrix & Raid Token Tracker:** Compare equipped gear against Tomestone, Crafted (HQ), Savage Raid, and Alliance Raid tiers with instant stat deltas and token buyout tracking.
* **🔮 Relic Weapon & Tool Planner:** Real-time material and step progress trackers across major FFXIV relic weapon and crafting/gathering tool lines.
* **🪙 Currency Exchange & Duty Loot Checklists:** Track Tomestones of Poetics, Allied Society currencies, Scrips, and duty collectibles with live ownership checks across all storage locations.
* **📈 Universalis Market Board Integration:** Real-time world and data center pricing, vendor comparisons, and safe-to-discard indicators to help you decide what to sell, desynth, or turn in for Grand Company seals.
* **⚡ Zero-Command Live Dalamud Sync:** Hands-free local loopback sync (`127.0.0.1:48921`) via the companion Dalamud plugin—no slash commands or manual exports required.

## ⚠️ Prerequisites

* **Windows PC with [XIVLauncher](https://goatcorp.github.io/) & Dalamud enabled** is required to read live inventory, armoury chest, saddlebag, retainer, glamour dresser, and armoire data.
* **Not compatible with the default Square Enix FFXIV launcher, macOS, or PlayStation/Xbox consoles** (Lodestone character lookup works standalone, but live bag and retainer tracking requires Dalamud).

## 📦 Quick Start / Installation

1. Go to the [Latest Release](https://github.com/Stamoose/Eorzea-Loot-Ledger/releases/latest) and download **two** files under **Assets**:
   * **Desktop App (pick one):**
     * `Eorzea-Loot-Ledger-SETUP-Installer-1.3.3.exe` — **Recommended** — includes automatic in-app updates & bundled Dalamud plugin.
     * `Eorzea-Loot-Ledger-PORTABLE-Standalone-1.3.3.exe` — Single-file portable app (manual updates via GitHub Releases).
   * **Dalamud Sync Plugin (required for live sync):**
     * `EorzeaLootLedger-Plugin.zip` — Pre-compiled Dalamud plugin (`EorzeaLootLedger.dll` & `EorzeaLootLedger.json`).
   * *(You can ignore `latest.yml`, `builder-debug.yml`, and the `Source code` archives—those are only used by the built-in auto-updater.)*
2. **Enable the Dalamud Plugin (One-Time Setup):**
   * Extract `EorzeaLootLedger-Plugin.zip` to a permanent folder on your PC (e.g., `C:\DalamudPlugins\EorzeaLootLedger`).
   * In FFXIV, open `/xlsettings` → **Experimental** → **Enable Developer Mode** → **Dev Plugin Locations**, locate EorzeaLootLedger.dll, and click **Save**.
   * Open `/xlplugins` → **Dev Plugins** and enable **Eorzea Loot Ledger Sync**.
3. Launch **Eorzea Loot Ledger**—your bags, armoury chest, saddlebag, retainers, glamour dresser, and armoire sync automatically over local loopback (`127.0.0.1:48921`).

### 💡 How In-Game Inventory Loading Works

Because FFXIV loads storage containers on demand in client memory, here is what triggers each container to sync:

- **Equipped Gear, Bags & Armoury Chest:** Sync automatically upon login or zoning.
- **Chocobo Saddlebag:** Open your **Chocobo Saddlebag** once in-game so FFXIV loads its contents into client memory.
- **Retainers & Retainer-Equipped Gear:** Interact with any **Summoning Bell** and select each retainer to sync (you do not need to open their individual inventory screens).
- **Glamour Dresser & Armoire:** Open them once at an **Inn Room** or **Squadron Barracks** so FFXIV loads their contents into client memory.

---

*FINAL FANTASY is a registered trademark of Square Enix Holdings Co., Ltd. FINAL FANTASY XIV © SQUARE ENIX CO., LTD. All Rights Reserved. This application is an unofficial third-party utility and is not affiliated with Square Enix.*
