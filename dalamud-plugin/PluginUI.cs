using Dalamud.Bindings.ImGui;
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
                ImGui.TextDisabled("Slash commands: /lootledger or /ell (UI), /loot sync or /ell sync (instant push)");
            }
            this.Visible = visible;
            ImGui.End();
        }
    }
}

