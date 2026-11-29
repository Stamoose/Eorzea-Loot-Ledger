# Changelog

## 🔴v1.4.1
- **Custom Borderless Windows Installer:** Replaced the standard NSIS wizard with a borderless `#0c1118` obsidian and amber-gold astrolabe installer UI supporting Current User / All Users scopes, desktop shortcuts, Windows startup, and Add/Remove Programs registration.
- **Icon & Asset Refresh:** Regenerated multi-resolution `.ico` and favicon assets from the updated app emblem across the desktop app, installer, and Dalamud plugin.

## 🔴v1.4.0
### Gear & Upgrades Overhaul
- **Dynamic Amber HUD Connector Lines:** Added responsive SVG connector paths anchored cleanly to each equipped gear slot card, converging behind the center of the character portrait with a highlighted solid amber glow on the active selected slot.
- **Pure Vector Cosmic Astrolabe Backdrop:** Replaced raster backdrops with an infinitely scalable inline SVG astrolabe featuring concentric orbital tracks, degree tick marks, cardinal diamond nodes, diagonal sightlines, and a layered cyan/magenta nebula aura.
- **Upgrade Path Item Icons & Previews:** Resolved real FFXIV equipment icons across upgrade suggestion cards, the **Upgrade Suggestions** modal, hover tooltips, and the full item inspector, and embedded compact item icons directly into both preview card layouts.
- **Two-State Upgrade Indicators:** Refined slot upgrade badges to distinguish between direct upgrades and alternative/sidegrade paths.

### Visual & Layout Refinements
- **Content-Scoped Atmospheric Backdrops:** Re-anchored all page wallpapers, radial ambient glows, and SVG backdrops strictly within the main content pane to the right of the left navigation sidebar so focal geometry stays dead-center across all window sizes.
- **Full-Width Eorzean Duty Cartography:** Upgraded the **Duty Loot & Collectibles** (`By Duty`, `Collectibles`, and `Title Tracker`) background to an edge-to-edge `1600×900` vector compass rose and latitude chart centered behind the content area.
- **Opaque Left Navigation Sidebar:** Isolated the navigation sidebar so background visuals never bleed behind sidebar controls.

### Inventory, Relics & UI Polish
- **Inventory & Market Board Clarity:** Added explicit `Last Updated` timestamps and `MB Prices:` world/datacenter labels across storage views.
- **Relic Weapon & Tool Planner:** Protected repeatable relic progression steps in memory and converted step progress bars to clean read-only indicators.

**Full Changelog**: https://github.com/Stamoose/Eorzea-Loot-Ledger/compare/v1.3.4...v1.4

## 🔴v1.3.4
### Dalamud Plugin Auto-Sync & Version Mismatch Alerts
- **Plugin Mismatch Detection:** Added a live `Plugin Update Available` indicator on the **Dalamud Relay** pill whenever the loaded `.dll` lags behind the desktop app version.
- **Bundled Plugin Auto-Sync (Installed Edition):** Bundled `EorzeaLootLedger.dll` and `EorzeaLootLedger.json` inside the Windows installer so linked Dalamud dev-plugin folders stay updated automatically alongside desktop updates.
- **Clean Plugin ZIP Packaging:** Stripped nested `DalamudPackager` build artifacts (`latest.zip` and empty `images/` folders) from `EorzeaLootLedger-Plugin.zip`.

### Update Modal & Onboarding Polish
- **Formatted Release Notes:** Rendered GitHub Release highlights with proper headings, bolding, inline code, and lists instead of raw Markdown tokens.
- **Installer vs. Portable Edition Clarity:** Added explicit update behavior badges in the update modal and `README.md` distinguishing automatic in-app updates (Setup Installer) from manual GitHub Release downloads (Portable Standalone).
- **XIVLauncher & Dalamud Prerequisites:** Added clear upfront requirements in `README.md` and the setup modals.

**Full Changelog**: https://github.com/Stamoose/Eorzea-Loot-Ledger/compare/v1.3.3...v1.3.4

## 🔴v1.3.3
Implement end-to-end plugin version mismatch detection, clear Installer vs. Portable update messaging, and automatic Dalamud `.dll` bundling/syncing for installed users:

1. **Include Plugin Version in Relay Payload (`dalamud-plugin/Plugin.cs` & `server.ts`):**
   - Include the plugin's assembly version (e.g., `typeof(Plugin).Assembly.GetName().Version?.ToString(3) ?? "1.3.3"`) as `pluginVersion` in the WebSocket handshake/sync payload and expose it in `/api/relay/status`.

2. **Distinguish Installer vs. Portable Updates (`README.md`, `electron/main.cjs`, `UpdateNotificationModal.tsx`):**
   - Update `README.md` download descriptions so `Eorzea-Loot-Ledger-SETUP-Installer-1.3.3.exe` explicitly notes **"Recommended — includes automatic in-app updates & bundled Dalamud plugin"**, while `Eorzea-Loot-Ledger-PORTABLE-Standalone-1.3.3.exe` explicitly notes **"Manual updates via GitHub Releases"**.
   - Expose `isPortable` (`Boolean(process.env.PORTABLE_EXECUTABLE_DIR)`) via IPC/preload to `UpdateNotificationModal.tsx` and display a clear mode indicator:
     - **Installed Edition:** *"Automatic in-app updates enabled"*
     - **Portable Edition:** *"Portable standalone build — visit GitHub Releases to download updates manually"* with an **Open GitHub Releases** button.

3. **Bundle & Auto-Update the Dalamud `.dll` with the Desktop App (`package.json`, `.github/workflows/build-exe.yml`, `electron/main.cjs`, `LiveRelayModal.tsx`):**
   - Configure `.github/workflows/build-exe.yml` and `electron-builder` `extraResources` so `EorzeaLootLedger.dll` and `EorzeaLootLedger.json` are bundled inside `resources/dalamud-plugin/` whenever the Windows desktop `.exe` builds.
   - Add an Electron IPC handler in `electron/main.cjs` and a folder picker / auto-sync control in `LiveRelayModal.tsx` so installed users can link their Dalamud dev-plugin folder once (saved in `localStorage` / Electron config), and the desktop app **automatically copies the updated `EorzeaLootLedger.dll` and `EorzeaLootLedger.json`** into that folder on startup or whenever a desktop update is installed.

4. **Detect Outdated `.dll` in the Desktop App (`src/App.tsx`, `src/components/Header.tsx`, `src/components/LiveRelayModal.tsx`):**
   - Compare the connected `pluginVersion` against the desktop app's current version (`v1.3.3`).
   - Whenever `pluginVersion` is older than the desktop app version, display an amber warning badge on the top **Dalamud Relay** pill (`Plugin Update Available`) and show an alert banner inside `LiveRelayModal.tsx` that either triggers an automatic one-click sync to their linked Dalamud plugin folder (for installed builds) or provides a direct download link to `https://github.com/Stamoose/Eorzea-Loot-Ledger/releases/latest/download/EorzeaLootLedger-Plugin.zip` (for portable builds or unlinked folders).

**Full Changelog**: https://github.com/Stamoose/Eorzea-Loot-Ledger/compare/v1.3.2...v1.3.3

## 🔴v1.3.2
### Fixes & Improvements
* **Clean First-Time Setup:** Removed pre-filled default character/server inputs from Lodestone Sync and Gear & Upgrades so new profiles start completely blank.
* **Lodestone Job & Free Company Sync:** Fixed active job parsing (preventing cosmetic `"Mog Station"` badges from overriding your job) and ensured Free Company tags load immediately on sync.
* **Gear & Upgrades Inspector:** Added hover stat tooltips to all equipped paperdoll slots, enabled click-to-inspect on equipped and upgrade-path items below, removed legacy `+ Track Upgrade` buttons, and fixed character switching so each character displays their own equipped gear and upgrade track.
* **Storage & Gil Metrics:** Fixed the **Claimable GC Seals** calculator to accurately tally eligible Expert Delivery gear in bags and Armoury Chest, and replaced the obsolete **Goal Completion** card with **Storage Utilization**.
* **Duty Loot & Collectibles Icons:** Restored missing gear icons in duty drop lists and hover tooltips.
* **Relic Weapon & Tool Planner:** Replaced ambiguous `In Bag` labels with clear `Weapon Owned`, `Materials Ready`, and exact `Owned / Required` counts.
* **Recently Looted & Acquired:** First-time container scans now initialize silently as a baseline instead of flooding the feed with existing items.
* **Desktop Window & Updater Polish:** Made the frameless titlebar draggable, updated the Windows `.exe` and taskbar icon to match the app emblem, added a `Last checked` timestamp and anti-spam cooldown to the update modal, and added an in-app guide on how FFXIV loads retainers, glamour dresser, and armoire into memory.

* ** - Strip trailing (HQ) suffix during XIVAPI/Garland name-based icon lookups in FFXIVItemIcon
- Resolve and attach real XIVAPI icon URLs and catalog metadata to Gear & Upgrades suggestion items
- Preserve crafted/tomestone acquisition and tradability fields when opening ItemInspectorModal from upgrade cards

**Full Changelog**: https://github.com/Stamoose/Eorzea-Loot-Ledger/compare/v1.3...v1.3.2
