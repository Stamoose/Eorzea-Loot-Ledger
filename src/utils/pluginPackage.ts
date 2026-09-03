import JSZip from 'jszip';

export const PLUGIN_SOURCE_FILES: Record<string, string> = {
  'EorzeaLootLedger.csproj': `<Project Sdk="Dalamud.NET.Sdk/15.0.0">
  <PropertyGroup>
    <Authors>EorzeaLootLedger</Authors>
    <Company>EorzeaLootLedger</Company>
    <Version>1.0.10</Version>
    <Description>Live Dalamud sync plugin for Eorzea Loot Ledger v1.0.10</Description>
    <TargetFramework>net10.0-windows</TargetFramework>
    <Platforms>x64</Platforms>
    <Nullable>enable</Nullable>
    <LangVersion>latest</LangVersion>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
    <ProduceReferenceAssembly>false</ProduceReferenceAssembly>
    <AppendTargetFrameworkToOutputPath>false</AppendTargetFrameworkToOutputPath>
    <CopyLocalLockFileAssemblies>true</CopyLocalLockFileAssemblies>
  </PropertyGroup>
</Project>
`,

  'EorzeaLootLedger.json': `{
  "Author": "EorzeaLootLedger",
  "Name": "Eorzea Loot Ledger Sync",
  "InternalName": "EorzeaLootLedger",
  "AssemblyVersion": "1.0.10.0",
  "Description": "Hooks real-time FFXIV player bags, chocobo saddlebag, armoury chest, and retainer inventories and streams them directly to your local Eorzea Loot Ledger web app.",
  "ApplicableVersion": "any",
  "DalamudApiLevel": 15,
  "Tags": [
    "inventory",
    "loot",
    "sync",
    "ledger",
    "retainer",
    "items",
    "armoury",
    "bag"
  ],
  "Punchline": "Live inventory sync relay for Eorzea Loot Ledger v1.0.10",
  "RepoUrl": "https://github.com/Stamoose/Eorzea-Loot-Ledger"
}
`,

  'Configuration.cs': `using Dalamud.Configuration;
using Dalamud.Plugin;
using System;

namespace EorzeaLootLedger
{
    [Serializable]
    public class Configuration : IPluginConfiguration
    {
        public int Version { get; set; } = 1;

        // Target URL of the local or remote Loot Ledger web server
        public string ServerEndpoint { get; set; } = "http://localhost:3000/api/relay/push";

        // Auto-sync settings
        public bool AutoSyncOnZoneChange { get; set; } = true;
        public bool AutoSyncOnInventoryChange { get; set; } = true;
        public bool AutoSyncOnRetainerOpen { get; set; } = true;
        public bool IncludeArmoryChest { get; set; } = true;
        public bool IncludeChocoboSaddlebag { get; set; } = true;
        public bool IncludeRetainers { get; set; } = true;

        // Minimum delay in seconds between auto-pushes to prevent spam
        public int DebounceSeconds { get; set; } = 3;

        [NonSerialized]
        private IDalamudPluginInterface? pluginInterface;

        public void Initialize(IDalamudPluginInterface pluginInterface)
        {
            this.pluginInterface = pluginInterface;
        }

        public void Save()
        {
            this.pluginInterface?.SavePluginConfig(this);
        }
    }
}
`,

  'PluginUI.cs': `using Dalamud.Bindings.ImGui;
using System;
using System.Numerics;
using System.Threading.Tasks;

namespace EorzeaLootLedger
{
    public class PluginUI : IDisposable
    {
        private readonly Plugin plugin;
        public bool Visible { get; set; } = false;

        private string endpointBuffer = "";
        private string statusMessage = "";
        private Vector4 statusColor = new(0.4f, 0.8f, 0.4f, 1f);
        private string lastExportPath = "";
        private bool isTestingConnection = false;
        private bool isPushing = false;

        public PluginUI(Plugin plugin)
        {
            this.plugin = plugin;
            this.endpointBuffer = plugin.Configuration.ServerEndpoint;
        }

        public void Dispose() { }

        public void Draw()
        {
            if (!Visible) return;

            ImGui.SetNextWindowSize(new Vector2(520, 520), ImGuiCond.FirstUseEver);
            var visible = this.Visible;
            if (ImGui.Begin("Eorzea Loot Ledger 2.0 - Live Sync Configuration", ref visible, ImGuiWindowFlags.NoCollapse))
            {
                ImGui.TextColored(new Vector4(0.2f, 0.8f, 1f, 1f), "Eorzea Loot Ledger In-Game Relay");
                ImGui.Separator();
                ImGui.Spacing();

                ImGui.TextWrapped("This plugin hooks in-game inventory events and streams live bag & retainer updates directly to your Loot Ledger web interface.");
                ImGui.Spacing();

                // Target Server Endpoint
                ImGui.Text("Web App Relay Endpoint:");
                if (ImGui.InputText("##Endpoint", ref endpointBuffer, 512))
                {
                    plugin.Configuration.ServerEndpoint = endpointBuffer;
                    plugin.Configuration.Save();
                }

                ImGui.SameLine();
                if (ImGui.Button("📋 Paste"))
                {
                    var clipboard = ImGui.GetClipboardText();
                    if (!string.IsNullOrWhiteSpace(clipboard))
                    {
                        endpointBuffer = clipboard.Trim();
                        plugin.Configuration.ServerEndpoint = endpointBuffer;
                        plugin.Configuration.Save();
                    }
                }

                if (ImGui.Button("🌐 Connect to AI Studio Cloud App"))
                {
                    endpointBuffer = "https://ais-dev-wih5xohrpje7kimhcaazjm-473980781304.us-east1.run.app/api/relay/push";
                    plugin.Configuration.ServerEndpoint = endpointBuffer;
                    plugin.Configuration.Save();
                }
                ImGui.SameLine();
                if (ImGui.Button("💻 Reset to Localhost (3000)"))
                {
                    endpointBuffer = "http://localhost:3000/api/relay/push";
                    plugin.Configuration.ServerEndpoint = endpointBuffer;
                    plugin.Configuration.Save();
                }

                ImGui.Spacing();
                ImGui.Separator();
                ImGui.Spacing();

                // Auto-sync toggles
                var autoInv = plugin.Configuration.AutoSyncOnInventoryChange;
                if (ImGui.Checkbox("Auto-Sync on Bag / Item Changes", ref autoInv))
                {
                    plugin.Configuration.AutoSyncOnInventoryChange = autoInv;
                    plugin.Configuration.Save();
                }

                var autoZone = plugin.Configuration.AutoSyncOnZoneChange;
                if (ImGui.Checkbox("Auto-Sync on Zone / Territory Change", ref autoZone))
                {
                    plugin.Configuration.AutoSyncOnZoneChange = autoZone;
                    plugin.Configuration.Save();
                }

                var armory = plugin.Configuration.IncludeArmoryChest;
                if (ImGui.Checkbox("Include Armoury Chest Storage", ref armory))
                {
                    plugin.Configuration.IncludeArmoryChest = armory;
                    plugin.Configuration.Save();
                }

                var saddle = plugin.Configuration.IncludeChocoboSaddlebag;
                if (ImGui.Checkbox("Include Chocobo Saddlebag (Containers 2000/2001)", ref saddle))
                {
                    plugin.Configuration.IncludeChocoboSaddlebag = saddle;
                    plugin.Configuration.Save();
                }

                var retainers = plugin.Configuration.IncludeRetainers;
                if (ImGui.Checkbox("Include Retainers (when opened)", ref retainers))
                {
                    plugin.Configuration.IncludeRetainers = retainers;
                    plugin.Configuration.Save();
                }

                ImGui.Spacing();
                ImGui.Separator();
                ImGui.Spacing();

                // Actions Section
                ImGui.TextColored(new Vector4(0.9f, 0.9f, 0.9f, 1f), "Relay Actions:");

                // Push Button
                if (ImGui.Button(isPushing ? "⏳ Pushing..." : "⚡ Push Current Bags Now", new Vector2(210, 32)) && !isPushing)
                {
                    isPushing = true;
                    statusMessage = "Connecting & scanning inventory memory...";
                    statusColor = new Vector4(1f, 0.8f, 0.2f, 1f);

                    Task.Run(async () =>
                    {
                        var result = await plugin.PushInventorySnapshotAsync(force: true);
                        isPushing = false;
                        if (result.Success)
                        {
                            statusMessage = $"✅ Successfully synced {result.ItemCount} items in {result.ElapsedMs}ms ({result.StatusMessage})";
                            statusColor = new Vector4(0.3f, 1f, 0.5f, 1f);
                        }
                        else
                        {
                            statusMessage = $"❌ Push Failed [{result.StatusMessage}]: {result.ErrorDetail}";
                            statusColor = new Vector4(1f, 0.4f, 0.4f, 1f);
                        }
                    });
                }

                ImGui.SameLine();

                // Test Connection Button
                if (ImGui.Button(isTestingConnection ? "⏳ Testing..." : "🧪 Test Connection", new Vector2(140, 32)) && !isTestingConnection)
                {
                    isTestingConnection = true;
                    statusMessage = "Pinging endpoint...";
                    statusColor = new Vector4(0.6f, 0.8f, 1f, 1f);

                    Task.Run(async () =>
                    {
                        var result = await plugin.TestConnectionAsync();
                        isTestingConnection = false;
                        if (result.Success)
                        {
                            statusMessage = $"✅ Server Reachable! Response: {result.StatusMessage} ({result.ElapsedMs}ms latency)";
                            statusColor = new Vector4(0.3f, 1f, 0.5f, 1f);
                        }
                        else
                        {
                            statusMessage = $"⚠️ Connection Error [{result.StatusMessage}]: {result.ErrorDetail}";
                            statusColor = new Vector4(1f, 0.45f, 0.2f, 1f);
                        }
                    });
                }

                ImGui.SameLine();

                // Save Local JSON Button
                if (ImGui.Button("💾 Save JSON File", new Vector2(130, 32)))
                {
                    var path = plugin.ExportInventoryToFile();
                    if (!string.IsNullOrEmpty(path))
                    {
                        lastExportPath = path;
                        ImGui.SetClipboardText(path);
                        statusMessage = $"📁 Exported to: {path} (Path copied to clipboard!)";
                        statusColor = new Vector4(0.4f, 0.9f, 1f, 1f);
                    }
                    else
                    {
                        statusMessage = "⚠️ Could not export inventory to file (are you logged into a character?)";
                        statusColor = new Vector4(1f, 0.4f, 0.4f, 1f);
                    }
                }

                // Diagnostics Output Box
                if (!string.IsNullOrEmpty(statusMessage))
                {
                    ImGui.Spacing();
                    ImGui.PushStyleColor(ImGuiCol.ChildBg, new Vector4(0.08f, 0.09f, 0.12f, 0.9f));
                    ImGui.PushStyleColor(ImGuiCol.Border, new Vector4(0.2f, 0.3f, 0.4f, 0.6f));
                    if (ImGui.BeginChild("DiagnosticBox", new Vector2(0, 80), true))
                    {
                        ImGui.TextColored(new Vector4(0.7f, 0.8f, 0.9f, 1f), "Relay Diagnostic Result:");
                        ImGui.TextColored(statusColor, statusMessage);
                        if (plugin.LastSyncResult != null && !plugin.LastSyncResult.Success && plugin.LastSyncResult.StatusCode == 302)
                        {
                            ImGui.TextColored(new Vector4(1f, 0.85f, 0.3f, 1f), "💡 Tip: Google Cloud preview requires login in external apps. Run the server locally with 'npm run dev' on localhost:3000, or use 'Save JSON File' and attach it in the web ledger.");
                        }
                    }
                    ImGui.EndChild();
                    ImGui.PopStyleColor(2);
                }

                ImGui.Spacing();
                ImGui.Separator();
                ImGui.TextDisabled("Slash command: /eloot (Toggle Settings UI)");
            }
            this.Visible = visible;
            ImGui.End();
        }
    }
}
`,

  'Plugin.cs': `using Dalamud.Game.Command;
using Dalamud.IoC;
using Dalamud.Plugin;
using Dalamud.Plugin.Services;
using FFXIVClientStructs.FFXIV.Client.Game;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace EorzeaLootLedger
{
    public class SyncResult
    {
        public bool Success { get; set; }
        public int ItemCount { get; set; }
        public int StatusCode { get; set; }
        public string StatusMessage { get; set; } = string.Empty;
        public string ErrorDetail { get; set; } = string.Empty;
        public long ElapsedMs { get; set; }
        public string CharacterName { get; set; } = string.Empty;
        public string WorldName { get; set; } = string.Empty;
        public string TargetEndpoint { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    }

    public sealed class Plugin : IDalamudPlugin
    {
        public string Name => "Eorzea Loot Ledger Sync";

        private const string CommandName = "/eloot";

        [PluginService] public static IDalamudPluginInterface PluginInterface { get; private set; } = null!;
        [PluginService] public static ICommandManager CommandManager { get; private set; } = null!;
        [PluginService] public static IClientState ClientState { get; private set; } = null!;
        [PluginService] public static IObjectTable ObjectTable { get; private set; } = null!;
        [PluginService] public static IFramework Framework { get; private set; } = null!;
        [PluginService] public static IChatGui ChatGui { get; private set; } = null!;
        [PluginService] public static IPluginLog Log { get; private set; } = null!;

        public Configuration Configuration { get; init; }
        public PluginUI PluginUi { get; init; }

        private readonly HttpClient httpClient = new() { Timeout = TimeSpan.FromSeconds(6) };
        private DateTime lastPushTime = DateTime.MinValue;
        private ulong lastInventoryChecksum = 0;
        private int lastItemCount = 0;
        public SyncResult? LastSyncResult { get; private set; }

        public Plugin()
        {
            Configuration = PluginInterface.GetPluginConfig() as Configuration ?? new Configuration();
            Configuration.Initialize(PluginInterface);

            PluginUi = new PluginUI(this);

            var cmdInfo = new CommandInfo(OnCommand)
            {
                HelpMessage = "Opens the Eorzea Loot Ledger sync settings."
            };

            CommandManager.AddHandler(CommandName, cmdInfo);

            PluginInterface.UiBuilder.Draw += DrawUI;
            PluginInterface.UiBuilder.OpenConfigUi += DrawConfigUI;
            PluginInterface.UiBuilder.OpenMainUi += DrawConfigUI;

            ClientState.TerritoryChanged += OnTerritoryChanged;
            Framework.Update += OnFrameworkUpdate;
        }

        public void Dispose()
        {
            PluginInterface.UiBuilder.Draw -= DrawUI;
            PluginInterface.UiBuilder.OpenConfigUi -= DrawConfigUI;
            PluginInterface.UiBuilder.OpenMainUi -= DrawConfigUI;

            ClientState.TerritoryChanged -= OnTerritoryChanged;
            Framework.Update -= OnFrameworkUpdate;

            CommandManager.RemoveHandler(CommandName);

            PluginUi.Dispose();
            httpClient.Dispose();
        }

        private void OnCommand(string command, string args)
        {
            PluginUi.Visible = !PluginUi.Visible;
        }

        private void OnTerritoryChanged(uint territoryId)
        {
            if (Configuration.AutoSyncOnZoneChange && ClientState.IsLoggedIn)
            {
                Task.Run(async () =>
                {
                    await Task.Delay(2000); // Wait for bag memory to stabilize
                    await PushInventorySnapshotAsync();
                });
            }
        }

        private void OnFrameworkUpdate(IFramework framework)
        {
            if (!Configuration.AutoSyncOnInventoryChange || !ClientState.IsLoggedIn)
                return;

            if ((DateTime.UtcNow - lastPushTime).TotalSeconds < Configuration.DebounceSeconds)
                return;

            ulong currentChecksum = 14695981039346656037UL; // FNV-1a offset basis
            int totalItems = 0;

            // Check if inventory state has changed (pointer scanning in unsafe block)
            unsafe
            {
                var invManager = InventoryManager.Instance();
                if (invManager == null) return;

                var bagTypes = new[]
                {
                    InventoryType.Inventory1,
                    InventoryType.Inventory2,
                    InventoryType.Inventory3,
                    InventoryType.Inventory4
                };

                foreach (var bag in bagTypes)
                {
                    var container = invManager->GetInventoryContainer(bag);
                    if (container != null)
                    {
                        for (int i = 0; i < container->Size; i++)
                        {
                            var item = container->GetInventorySlot(i);
                            if (item != null && item->ItemId > 0)
                            {
                                totalItems++;
                                ulong slotVal = (ulong)i ^ (ulong)item->ItemId << 16 ^ (ulong)item->Quantity << 32 ^ (ulong)item->Flags << 48;
                                currentChecksum ^= slotVal;
                                currentChecksum *= 1099511628211UL;
                            }
                        }
                    }
                }

                if (Configuration.IncludeChocoboSaddlebag)
                {
                    var saddleTypes = new[] { InventoryType.SaddleBag1, InventoryType.SaddleBag2 };
                    foreach (var saddle in saddleTypes)
                    {
                        var container = invManager->GetInventoryContainer(saddle);
                        if (container != null)
                        {
                            for (int i = 0; i < container->Size; i++)
                            {
                                var item = container->GetInventorySlot(i);
                                if (item != null && item->ItemId > 0)
                                {
                                    ulong slotVal = 2000UL ^ (ulong)i ^ (ulong)item->ItemId << 16 ^ (ulong)item->Quantity << 32;
                                    currentChecksum ^= slotVal;
                                    currentChecksum *= 1099511628211UL;
                                }
                            }
                        }
                    }
                }
            }

            // Fire async push if inventory state hash changed
            if (currentChecksum != lastInventoryChecksum && totalItems > 0)
            {
                lastInventoryChecksum = currentChecksum;
                lastItemCount = totalItems;
                Task.Run(async () => await PushInventorySnapshotAsync());
            }
        }

        public async Task<SyncResult> TestConnectionAsync()
        {
            var targetUrl = string.IsNullOrWhiteSpace(Configuration.ServerEndpoint)
                ? "http://localhost:3000/api/relay/push"
                : Configuration.ServerEndpoint.Trim();

            var sw = Stopwatch.StartNew();
            try
            {
                // Convert push URL to health/status URL if applicable
                var testUrl = targetUrl.Contains("/api/relay/push")
                    ? targetUrl.Replace("/api/relay/push", "/api/health")
                    : targetUrl;

                var response = await httpClient.GetAsync(testUrl);
                sw.Stop();

                var code = (int)response.StatusCode;
                if (response.IsSuccessStatusCode)
                {
                    return new SyncResult
                    {
                        Success = true,
                        StatusCode = code,
                        StatusMessage = $"HTTP {code} OK",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = "Connected successfully to Eorzea Loot Ledger server!"
                    };
                }

                if (code == 302 || code == 301 || code == 403 || code == 401)
                {
                    return new SyncResult
                    {
                        Success = false,
                        StatusCode = code,
                        StatusMessage = $"HTTP {code} (Cloud Ingress / Auth Block)",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = "The cloud preview endpoint returned a redirect/auth requirement. For direct live sync, run the web app locally on localhost:3000 or export inventory JSON."
                    };
                }

                return new SyncResult
                {
                    Success = false,
                    StatusCode = code,
                    StatusMessage = $"HTTP {code} {response.ReasonPhrase}",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = $"Server responded with HTTP {code}"
                };
            }
            catch (TaskCanceledException)
            {
                sw.Stop();
                return new SyncResult
                {
                    Success = false,
                    StatusCode = 408,
                    StatusMessage = "Connection Timed Out",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = "Request timed out after 6 seconds. Check firewall or server address."
                };
            }
            catch (Exception ex)
            {
                sw.Stop();
                return new SyncResult
                {
                    Success = false,
                    StatusCode = 0,
                    StatusMessage = "Connection Refused / Failed",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = ex.Message
                };
            }
        }

        public string ExportInventoryToFile()
        {
            try
            {
                var payload = CollectInventoryPayload();
                if (payload == null) return string.Empty;

                var configDir = PluginInterface.ConfigDirectory.FullName;
                if (!Directory.Exists(configDir)) Directory.CreateDirectory(configDir);

                var filePath = Path.Combine(configDir, "inventory.json");
                var json = JsonSerializer.Serialize(payload, new JsonSerializerOptions { WriteIndented = true });
                File.WriteAllText(filePath, json);

                Log.Information($"[LootLedger] Exported inventory snapshot to {filePath}");
                return filePath;
            }
            catch (Exception ex)
            {
                Log.Error($"[LootLedger] Failed to export inventory: {ex.Message}");
                return string.Empty;
            }
        }

        private object? CollectInventoryPayload()
        {
            var player = ObjectTable.LocalPlayer;
            if (!ClientState.IsLoggedIn || player == null) return null;

            unsafe
            {
                var invManager = InventoryManager.Instance();
                if (invManager == null) return null;

                var itemsList = new List<object>();

                // 1. Bags
                var bagTypes = new[]
                {
                    (InventoryType.Inventory1, "inventory_1"),
                    (InventoryType.Inventory2, "inventory_2"),
                    (InventoryType.Inventory3, "inventory_3"),
                    (InventoryType.Inventory4, "inventory_4")
                };

                foreach (var (bagType, locKey) in bagTypes)
                {
                    var container = invManager->GetInventoryContainer(bagType);
                    if (container == null) continue;

                    for (int slot = 0; slot < container->Size; slot++)
                    {
                        var item = container->GetInventorySlot(slot);
                        if (item == null || item->ItemId == 0) continue;

                        itemsList.Add(new
                        {
                            itemId = (int)item->ItemId,
                            quantity = (int)item->Quantity,
                            isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                            location = locKey,
                            containerId = (int)bagType,
                            bagIndex = bagIdx,
                            slot = slot
                        });
                    }
                }

                // 2. Chocobo Saddlebag
                if (Configuration.IncludeChocoboSaddlebag)
                {
                    var saddleTypes = new[]
                    {
                        (InventoryType.SaddleBag1, 0),
                        (InventoryType.SaddleBag2, 35)
                    };

                    foreach (var (saddleType, slotOffset) in saddleTypes)
                    {
                        var container = invManager->GetInventoryContainer(saddleType);
                        if (container == null) continue;

                        for (int slot = 0; slot < container->Size; slot++)
                        {
                            var item = container->GetInventorySlot(slot);
                            if (item == null || item->ItemId == 0) continue;

                            itemsList.Add(new
                            {
                                itemId = (int)item->ItemId,
                                quantity = (int)item->Quantity,
                                isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                location = "saddlebag",
                                containerId = (int)saddleType,
                                slot = slot + slotOffset
                            });
                        }
                    }
                }

                // 3. Retainers (All active retainers with custom in-game names)
                var retainerNamesDict = new Dictionary<string, string>();
                if (Configuration.IncludeRetainers)
                {
                    var retainerTypes = new[]
                    {
                        (InventoryType.RetainerPage1, 0),
                        (InventoryType.RetainerPage2, 35),
                        (InventoryType.RetainerPage3, 70),
                        (InventoryType.RetainerPage4, 105),
                        (InventoryType.RetainerPage5, 140),
                        (InventoryType.RetainerPage6, 175),
                        (InventoryType.RetainerPage7, 210),
                    };

                    // Access in-game RetainerManager for custom retainer names
                    var retainerManager = FFXIVClientStructs.FFXIV.Client.Game.RetainerManager.Instance();
                    string activeRetainerName = string.Empty;
                    int activeRetainerIndex = 1;

                    if (retainerManager != null)
                    {
                        for (int i = 0; i < 10; i++)
                        {
                            try
                            {
                                var ret = retainerManager->Retainers[i];
                                if (ret.RetainerId != 0)
                                {
                                    byte[] nameBytes = new byte[32];
                                    for (int b = 0; b < 32; b++) nameBytes[b] = ret.Name[b];
                                    int nullIdx = System.Array.IndexOf(nameBytes, (byte)0);
                                    int len = nullIdx >= 0 ? nullIdx : 32;
                                    string rName = System.Text.Encoding.UTF8.GetString(nameBytes, 0, len).Trim();
                                    if (!string.IsNullOrWhiteSpace(rName))
                                    {
                                        retainerNamesDict[$"retainer_{i + 1}"] = rName;
                                    }
                                }
                            }
                            catch {}
                        }

                        var activeRet = retainerManager->GetActiveRetainer();
                        if (activeRet != null && activeRet->RetainerId != 0)
                        {
                            try
                            {
                                byte[] rawBytes = activeRet->Name.ToArray();
                                int nullPos = System.Array.IndexOf(rawBytes, (byte)0);
                                int byteLen = nullPos >= 0 ? nullPos : rawBytes.Length;
                                string decodedName = System.Text.Encoding.UTF8.GetString(rawBytes, 0, byteLen).Trim();

                                if (!string.IsNullOrWhiteSpace(decodedName) && !decodedName.StartsWith("System."))
                                {
                                    activeRetainerName = decodedName;
                                }
                            }
                            catch
                            {
                                activeRetainerName = string.Empty;
                            }

                            for (int i = 0; i < 10; i++)
                            {
                                if (retainerManager->Retainers[i].RetainerId == activeRet->RetainerId)
                                {
                                    activeRetainerIndex = i + 1;
                                    break;
                                }
                            }
                        }

                        if (string.IsNullOrWhiteSpace(activeRetainerName) && retainerNamesDict.ContainsKey($"retainer_{activeRetainerIndex}"))
                        {
                            activeRetainerName = retainerNamesDict[$"retainer_{activeRetainerIndex}"];
                        }
                    }

                    var locKey = $"retainer_{activeRetainerIndex}";

                    foreach (var (retType, slotOffset) in retainerTypes)
                    {
                        var container = invManager->GetInventoryContainer(retType);
                        if (container == null) continue;

                        for (int slot = 0; slot < container->Size; slot++)
                        {
                            var item = container->GetInventorySlot(slot);
                            if (item == null || item->ItemId == 0) continue;

                            itemsList.Add(new
                            {
                                itemId = (int)item->ItemId,
                                quantity = (int)item->Quantity,
                                isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                location = locKey,
                                containerId = (int)retType,
                                retainerName = !string.IsNullOrWhiteSpace(activeRetainerName) ? activeRetainerName : $"Retainer {activeRetainerIndex}",
                                slot = slot + slotOffset
                            });
                        }
                    }
                }

                // 4. Armoury Chest (All 12 gear compartments: Weapons, Off-Hand, Head, Body, Hands, Legs, Feet, Accessories, Soul Crystal)
                if (Configuration.IncludeArmoryChest)
                {
                    var armoryContainers = new (InventoryType Type, string CompartmentName)[]
                    {
                        (InventoryType.ArmoryMainHand, "Main Hand"),
                        (InventoryType.ArmoryOffHand, "Off Hand"),
                        (InventoryType.ArmoryHead, "Head"),
                        (InventoryType.ArmoryBody, "Body"),
                        (InventoryType.ArmoryHands, "Hands"),
                        (InventoryType.ArmoryLegs, "Legs"),
                        (InventoryType.ArmoryFeets, "Feet"),
                        (InventoryType.ArmoryEar, "Ears"),
                        (InventoryType.ArmoryNeck, "Neck"),
                        (InventoryType.ArmoryWrist, "Wrists"),
                        (InventoryType.ArmoryRings, "Rings"),
                        (InventoryType.ArmorySoulCrystal, "Soul Crystal"),
                    };

                    var armoryEnumTypes = new Dictionary<InventoryType, string>();
                    foreach (var (t, name) in armoryContainers)
                    {
                        armoryEnumTypes[t] = name;
                    }
                    foreach (InventoryType invType in Enum.GetValues(typeof(InventoryType)))
                    {
                        var typeName = invType.ToString();
                        if (typeName.StartsWith("Armory") && !typeName.Contains("Waist") && !armoryEnumTypes.ContainsKey(invType))
                        {
                            var friendlyName = typeName.Replace("Armory", "");
                            if (friendlyName == "Feets") friendlyName = "Feet";
                            if (friendlyName == "Ear") friendlyName = "Ears";
                            armoryEnumTypes[invType] = friendlyName;
                        }
                    }

                    foreach (var kvp in armoryEnumTypes)
                    {
                        var armoryType = kvp.Key;
                        var compName = kvp.Value;
                        var container = invManager->GetInventoryContainer(armoryType);
                        if (container == null) continue;

                        for (int slot = 0; slot < container->Size; slot++)
                        {
                            var item = container->GetInventorySlot(slot);
                            if (item == null || item->ItemId == 0) continue;

                            itemsList.Add(new
                            {
                                itemId = (int)item->ItemId,
                                quantity = (int)item->Quantity,
                                isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                                location = "armory_chest",
                                armorySlot = compName,
                                slot = slot,
                                containerId = (int)armoryType
                            });
                        }
                    }
                }

                // 5. Equipped Gear (InventoryType.EquippedItems)
                var equippedList = new List<object>();
                var slotKeyMap = new Dictionary<int, string>
                {
                    { 0, "main_hand" },
                    { 1, "off_hand" },
                    { 2, "head" },
                    { 3, "body" },
                    { 4, "hands" },
                    { 5, "waist" },
                    { 6, "legs" },
                    { 7, "feet" },
                    { 8, "ears" },
                    { 9, "neck" },
                    { 10, "wrists" },
                    { 11, "right_ring" },
                    { 12, "left_ring" },
                    { 13, "soul_crystal" }
                };

                var equippedContainer = invManager->GetInventoryContainer(InventoryType.EquippedItems);
                if (equippedContainer != null)
                {
                    for (int slot = 0; slot < equippedContainer->Size; slot++)
                    {
                        var item = equippedContainer->GetInventorySlot(slot);
                        if (item == null || item->ItemId == 0) continue;

                        string slotKey = slotKeyMap.ContainsKey(slot) ? slotKeyMap[slot] : $"slot_{slot}";

                        var materiaList = new List<object>();
                        for (int m = 0; m < 5; m++)
                        {
                            if (item->Materia[m] != 0)
                            {
                                materiaList.Add(new
                                {
                                    materiaId = (int)item->Materia[m],
                                    grade = (int)item->MateriaGrades[m]
                                });
                            }
                        }

                        var gearEntry = new
                        {
                            itemId = (int)item->ItemId,
                            slot = slotKey,
                            slotIndex = slot,
                            quantity = 1,
                            isHQ = (item->Flags & InventoryItem.ItemFlags.HighQuality) != 0,
                            condition = (int)item->Condition,
                            spiritbond = (int)item->SpiritbondOrCollectability,
                            materia = materiaList,
                            location = "equipped"
                        };

                        equippedList.Add(gearEntry);
                    }
                }

                string companyTag = player.CompanyTag.ToString() ?? string.Empty;
                string rawJobName = player.ClassJob.Value.Name.ToString() ?? "Adventurer";
                string jobName = !string.IsNullOrEmpty(rawJobName)
                    ? System.Globalization.CultureInfo.InvariantCulture.TextInfo.ToTitleCase(rawJobName.ToLowerInvariant())
                    : "Paladin";
                string jobAbbr = player.ClassJob.Value.Abbreviation.ToString() ?? "ADV";
                string worldName = player.HomeWorld.Value.Name.ToString() ?? "Eorzea";
                string dcName = player.HomeWorld.Value.DataCenter.Value.Name.ToString() ?? "Aether";

                return new
                {
                    type = "FULL_SYNC",
                    character = player.Name.TextValue,
                    world = worldName,
                    datacenter = dcName,
                    currentWorld = player.CurrentWorld.Value.Name.ToString() ?? worldName,
                    freeCompany = companyTag,
                    companyTag = companyTag,
                    job = jobName,
                    jobAbbr = jobAbbr,
                    level = (int)player.Level,
                    hp = (int)player.CurrentHp,
                    maxHp = (int)player.MaxHp,
                    mp = (int)player.CurrentMp,
                    maxMp = (int)player.MaxMp,
                    timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                    source = "Dalamud_EorzeaLootLedger",
                    retainerNames = retainerNamesDict,
                    equipped = equippedList,
                    items = itemsList
                };
            }
        }

        public async Task<SyncResult> PushInventorySnapshotAsync(bool force = false)
        {
            var sw = Stopwatch.StartNew();

            // 1. Gather inventory memory on the main game thread safely
            object? payloadObj = null;
            string characterName = "Unknown";
            string worldName = "Unknown";

            try
            {
                payloadObj = await Framework.RunOnFrameworkThread(() =>
                {
                    if (!ClientState.IsLoggedIn || ObjectTable.LocalPlayer == null)
                        return null;

                    characterName = ObjectTable.LocalPlayer.Name.TextValue;
                    worldName = ObjectTable.LocalPlayer.HomeWorld.Value.Name.ToString();
                    return CollectInventoryPayload();
                });
            }
            catch (Exception ex)
            {
                Log.Warning($"[LootLedger] Error capturing memory on framework thread: {ex.Message}");
            }

            if (payloadObj == null)
            {
                sw.Stop();
                var res = new SyncResult
                {
                    Success = false,
                    StatusCode = 0,
                    StatusMessage = "Not Logged In / Memory Busy",
                    ErrorDetail = "Character is not logged in or game world is still loading.",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    CharacterName = characterName,
                    WorldName = worldName
                };
                LastSyncResult = res;
                return res;
            }

            var json = JsonSerializer.Serialize(payloadObj);

            // Auto-refresh local inventory.json on disk whenever a snapshot is collected
            try
            {
                var configDir = PluginInterface.ConfigDirectory.FullName;
                if (!Directory.Exists(configDir)) Directory.CreateDirectory(configDir);
                var filePath = Path.Combine(configDir, "inventory.json");
                File.WriteAllText(filePath, JsonSerializer.Serialize(payloadObj, new JsonSerializerOptions { WriteIndented = true }));
            }
            catch { /* non-fatal */ }

            var content = new StringContent(json, Encoding.UTF8, "application/json");

            var targetUrl = string.IsNullOrWhiteSpace(Configuration.ServerEndpoint)
                ? "http://localhost:3000/api/relay/push"
                : Configuration.ServerEndpoint.Trim();

            try
            {
                var response = await httpClient.PostAsync(targetUrl, content);
                sw.Stop();
                lastPushTime = DateTime.UtcNow;

                var code = (int)response.StatusCode;
                if (response.IsSuccessStatusCode)
                {
                    var doc = JsonDocument.Parse(json);
                    int count = doc.RootElement.GetProperty("items").GetArrayLength();

                    var res = new SyncResult
                    {
                        Success = true,
                        ItemCount = count,
                        StatusCode = code,
                        StatusMessage = $"HTTP {code} OK",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        CharacterName = characterName,
                        WorldName = worldName,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = "Live snapshot accepted and broadcast to web clients."
                    };
                    LastSyncResult = res;
                    Log.Information($"[LootLedger] Successfully pushed {count} items to {targetUrl} in {sw.ElapsedMilliseconds}ms");
                    return res;
                }
                else
                {
                    var responseBody = await response.Content.ReadAsStringAsync();
                    var res = new SyncResult
                    {
                        Success = false,
                        ItemCount = 0,
                        StatusCode = code,
                        StatusMessage = code == 302 ? "HTTP 302 (Auth Redirect)" : $"HTTP {code} {response.ReasonPhrase}",
                        ElapsedMs = sw.ElapsedMilliseconds,
                        CharacterName = characterName,
                        WorldName = worldName,
                        TargetEndpoint = targetUrl,
                        ErrorDetail = code == 302
                            ? "Google Cloud dev preview intercepted the request for login. Use localhost:3000 or Export JSON."
                            : (string.IsNullOrWhiteSpace(responseBody) ? response.ReasonPhrase ?? "Server error" : responseBody.Substring(0, Math.Min(200, responseBody.Length)))
                    };
                    LastSyncResult = res;
                    Log.Warning($"[LootLedger] Push returned status {code}: {res.ErrorDetail}");
                    return res;
                }
            }
            catch (TaskCanceledException)
            {
                sw.Stop();
                var res = new SyncResult
                {
                    Success = false,
                    StatusCode = 408,
                    StatusMessage = "Request Timed Out",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    CharacterName = characterName,
                    WorldName = worldName,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = "Request to web relay timed out after 6 seconds."
                };
                LastSyncResult = res;
                Log.Error("[LootLedger] HTTP push timed out.");
                return res;
            }
            catch (Exception ex)
            {
                sw.Stop();
                var res = new SyncResult
                {
                    Success = false,
                    StatusCode = 0,
                    StatusMessage = "Network Connection Failed",
                    ElapsedMs = sw.ElapsedMilliseconds,
                    CharacterName = characterName,
                    WorldName = worldName,
                    TargetEndpoint = targetUrl,
                    ErrorDetail = ex.Message
                };
                LastSyncResult = res;
                Log.Error($"[LootLedger] Failed to send inventory push: {ex.Message}");
                return res;
            }
        }

        private void DrawUI() => PluginUi.Draw();
        private void DrawConfigUI() => PluginUi.Visible = true;
    }
}
`,

  'README.md': `# Eorzea Loot Ledger - In-Game Dalamud Plugin

This is the official C# Dalamud plugin for **Eorzea Loot Ledger 2.0**. It hooks directly into the game's internal \`InventoryManager\` inside \`ffxiv_dx11.exe\` and streams your real bag, saddlebag, and retainer contents directly to your local web app at \`http://localhost:3000/api/relay/push\`.

---

## 🚀 Quick Setup (How to Build & Load in 2 Minutes)

### Step 1: Open and Build the Plugin
1. Open the \`/dalamud-plugin/\` folder in Command Prompt.
2. Run:
   \`\`\`bash
   dotnet build -c Release
   \`\`\`
   This will output \`EorzeaLootLedger.dll\` and \`EorzeaLootLedger.json\` in \`bin/Release/\`.

### Step 2: Add to XIVLauncher / Dalamud Dev Plugins
1. In Final Fantasy XIV, type \`/xlplugins\` in your chat window to open the Dalamud Plugin Installer.
2. Click **Settings** (gear icon) in the bottom-left corner.
3. Click the **Experimental** tab.
4. Under **Dev Plugin Locations**, add the full folder path to this project:
   \`...\\dalamud-plugin\\bin\\Release\`
5. Click **Save and Close**.

### Step 3: Enable the Plugin
1. In \`/xlplugins\`, switch to the **Dev Plugins** tab on the left.
2. Find **Eorzea Loot Ledger Sync** and click **Install / Enable**.

---

## 🎮 In-Game Commands

| Command | Description |
| :--- | :--- |
| \`/eloot\` | Opens the plugin settings window in-game |

---

## 🌐 Web App Relay Endpoint
By default, the plugin sends inventory data to:
\`http://localhost:3000/api/relay/push\`

Whenever you loot items in dungeons, craft items, or change zones, your Eorzea Loot Ledger UI on your second monitor will update in real time!
`
};

export async function generatePluginZipBlob(): Promise<Blob> {
  const zip = new JSZip();
  const folder = zip.folder('dalamud-plugin') || zip;

  for (const [filename, content] of Object.entries(PLUGIN_SOURCE_FILES)) {
    folder.file(filename, content);
  }

  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  });
}
