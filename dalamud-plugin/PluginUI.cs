using Dalamud.Bindings.ImGui;
using Dalamud.Interface.Windowing;
using System.Numerics;

namespace EorzeaLootLedger
{
    public sealed class StatusWindow : Window
    {
        private readonly Plugin plugin;

        public StatusWindow(Plugin plugin)
            : base("Eorzea Loot Ledger Sync v1.5.6###EorzeaLootLedgerStatusWindow", ImGuiWindowFlags.AlwaysAutoResize | ImGuiWindowFlags.NoCollapse)
        {
            this.plugin = plugin;
            RespectCloseHotkey = true;
            SizeConstraints = new WindowSizeConstraints
            {
                MinimumSize = new Vector2(360, 0),
                MaximumSize = new Vector2(460, 500),
            };
        }

        public override void Draw()
        {
            var isConnected = plugin.IsDesktopAppConnected;
            var statusColor = isConnected
                ? new Vector4(0.29f, 0.87f, 0.50f, 1.0f)
                : new Vector4(0.98f, 0.75f, 0.14f, 1.0f);

            ImGui.TextUnformatted("Relay Address:");
            ImGui.SameLine();
            ImGui.TextColored(new Vector4(0.40f, 0.85f, 0.98f, 1.0f), "ws://127.0.0.1:48921");

            ImGui.TextUnformatted("Status:");
            ImGui.SameLine();
            ImGui.TextColored(statusColor, isConnected ? "Connected to Desktop App" : "Waiting for Desktop App");

            ImGui.Spacing();
            ImGui.Separator();
            ImGui.Spacing();

            ImGui.TextWrapped(
                "Syncing is completely automatic — no commands or manual actions required:\n" +
                "• Equipped Gear, Bags & Armoury Chest: Sync on login or zone change.\n" +
                "• Chocobo Saddlebag: Syncs when opened once in-game.\n" +
                "• Retainers & Retainer Gear: Sync when selected at any Summoning Bell.\n" +
                "• Glamour Dresser & Armoire: Sync when opened at an Inn Room or Squadron Barracks.\n" +
                "• Bozja Lost Finds Cache & Holster: Sync when opened in Gangos, Bozja, or Zadnor."
            );
        }
    }
}
