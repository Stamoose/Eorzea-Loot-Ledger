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

        private string statusMessage = "";
        private Vector4 statusColor = new(0.4f, 0.8f, 0.4f, 1f);
        private bool isTestingConnection = false;

        public PluginUI(Plugin plugin)
        {
            this.plugin = plugin;
        }

        public void Dispose() { }

        public void Draw()
        {
            if (!Visible) return;

            ImGui.SetNextWindowSize(new Vector2(480, 420), ImGuiCond.FirstUseEver);
            var visible = this.Visible;
            if (ImGui.Begin("Eorzea Loot Ledger - Live Sync Configuration", ref visible, ImGuiWindowFlags.NoCollapse))
            {
                ImGui.TextColored(new Vector4(0.2f, 0.8f, 1f, 1f), "Eorzea Loot Ledger In-Game Relay");
                ImGui.Separator();
                ImGui.Spacing();

                ImGui.TextWrapped("This plugin hooks in-game inventory events and automatically streams live bag, chocobo saddlebag, and retainer updates to your Eorzea Loot Ledger.");
                ImGui.Spacing();

                // Live Relay Connection Status Bar
                ImGui.TextColored(new Vector4(0.7f, 0.85f, 1f, 1f), "Relay Target:");
                ImGui.SameLine();
                ImGui.TextColored(new Vector4(0.3f, 1f, 0.5f, 1f), "http://localhost:3000 (Automatic Local Link)");

                ImGui.Spacing();

                // Test Connection Button & Export Button
                if (ImGui.Button(isTestingConnection ? "⏳ Testing Connection..." : "🧪 Test Ledger Connection", new Vector2(220, 30)) && !isTestingConnection)
                {
                    isTestingConnection = true;
                    statusMessage = "Pinging local Loot Ledger server...";
                    statusColor = new Vector4(0.6f, 0.8f, 1f, 1f);

                    Task.Run(async () =>
                    {
                        var result = await plugin.TestConnectionAsync();
                        isTestingConnection = false;
                        if (result.Success)
                        {
                            statusMessage = $"✅ Ledger Reachable! Response: {result.StatusMessage} ({result.ElapsedMs}ms latency)";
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

                if (ImGui.Button("💾 Export JSON Snapshot", new Vector2(200, 30)))
                {
                    var path = plugin.ExportInventoryToFile();
                    if (!string.IsNullOrEmpty(path))
                    {
                        statusMessage = $"💾 Snapshot exported to: {path}";
                        statusColor = new Vector4(0.3f, 1f, 0.5f, 1f);
                    }
                    else
                    {
                        statusMessage = "⚠️ Could not export snapshot. Make sure you are logged into a character.";
                        statusColor = new Vector4(1f, 0.45f, 0.2f, 1f);
                    }
                }

                ImGui.Spacing();
                ImGui.Separator();
                ImGui.Spacing();

                ImGui.TextColored(new Vector4(0.9f, 0.9f, 0.9f, 1f), "Automatic Sync Settings:");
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

                // Diagnostics Output Box
                if (!string.IsNullOrEmpty(statusMessage))
                {
                    ImGui.Spacing();
                    ImGui.PushStyleColor(ImGuiCol.ChildBg, new Vector4(0.08f, 0.09f, 0.12f, 0.9f));
                    ImGui.PushStyleColor(ImGuiCol.Border, new Vector4(0.2f, 0.3f, 0.4f, 0.6f));
                    if (ImGui.BeginChild("DiagnosticBox", new Vector2(0, 70), true))
                    {
                        ImGui.TextColored(new Vector4(0.7f, 0.8f, 0.9f, 1f), "Relay Status:");
                        ImGui.TextColored(statusColor, statusMessage);
                    }
                    ImGui.EndChild();
                    ImGui.PopStyleColor(2);
                }

                ImGui.Spacing();
                ImGui.Separator();
                ImGui.TextDisabled("Slash command: /eloot");
            }
            this.Visible = visible;
            ImGui.End();
        }
    }
}

