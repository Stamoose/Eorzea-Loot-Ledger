import React from 'react';
import { createPortal } from 'react-dom';
import {
  Radio,
  X,
  CheckCircle2,
  Lock,
  Clock,
  Settings,
  Paperclip,
  Sparkles,
} from 'lucide-react';
import { RelayConnectionStatus } from '../types/relay';

export interface LiveRelayModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  status?: RelayConnectionStatus;
  isGameRunning?: boolean;
}

export const LiveRelayModal: React.FC<LiveRelayModalProps> = ({
  isOpen,
  onClose,
  isDarkMode,
  status,
  isGameRunning,
}) => {
  if (!isOpen) return null;

  const isConnected = status === 'in_game_active' || status === 'in_game_synced' || isGameRunning;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <div
        className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-all duration-200 app-no-drag ${
          isDarkMode
            ? 'bg-[#0B101B] border-cyan-950/80 text-slate-100 shadow-[0_0_60px_rgba(0,0,0,0.9)]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        {/* Modal Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between flex-shrink-0 ${
            isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold flex-shrink-0 ${
                isConnected
                  ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'bg-gradient-to-tr from-amber-500 to-amber-300 text-black shadow-[0_0_15px_rgba(251,191,36,0.3)]'
              }`}
            >
              <Radio className={`w-5 h-5 ${isConnected ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold tracking-tight">Dalamud In-Game Sync</h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    isConnected
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-[0_0_8px_rgba(251,191,36,0.2)] animate-pulse'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isConnected
                        ? 'bg-emerald-400 animate-pulse ring-2 ring-emerald-400/40'
                        : 'bg-amber-400 animate-pulse ring-2 ring-amber-400/40'
                    }`}
                  />
                  {isConnected ? 'Connected & Streaming' : 'Waiting for Game'}
                </span>
              </div>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Continuous hands-free inventory sync between FFXIV and this ledger.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isDarkMode ? 'hover:bg-[#121927] text-slate-400 hover:text-slate-100' : 'hover:bg-slate-200 text-slate-500'
            }`}
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 custom-scrollbar text-xs">
          
          {/* Status banner */}
          {isConnected ? (
            <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div>
                <div className="font-bold text-emerald-300 text-sm">FFXIV Client Connected & Transmitting Live</div>
                <p className="text-slate-300 text-xs mt-0.5">
                  Your bags, retainer inventories, and chocobo saddlebag are synchronized. Looting or crafting in-game updates this ledger automatically.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5 animate-pulse" />
                <div>
                  <div className="font-bold text-amber-300 text-sm">Waiting for In-Game Plugin</div>
                  <p className="text-slate-300 text-xs mt-0.5">
                    Attach the companion plugin to your launcher or plugin manager to start streaming your live inventory.
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                Ready to link
              </span>
            </div>
          )}

          {/* Setup Steps Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-cyan-400">
              <Settings className="w-4 h-4" />
              <span>Plugin Setup</span>
            </div>

            {/* STEP 1: Link the .dll in Dalamud Experimental Tab */}
            <div className="p-4 rounded-xl border bg-[#07090E]/80 border-cyan-950/80 space-y-3">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-tr from-cyan-600 to-cyan-400 text-black font-extrabold flex items-center justify-center text-xs flex-shrink-0 shadow-md">
                  1
                </span>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-bold text-sm text-slate-100">
                      Link .dll in Dalamud Experimental Tab
                    </h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/80 flex items-center gap-1">
                      <Paperclip className="w-3 h-3 text-amber-400" />
                      Dalamud Settings &gt; Experimental
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Open Dalamud&apos;s settings to register the compiled companion binary:
                  </p>

                  <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside pl-1 leading-relaxed">
                    <li>
                      In-game, type <code className="text-cyan-300 font-mono font-bold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/50">/xlsettings</code> in the chat box (or open settings via XIVLauncher).
                    </li>
                    <li>
                      Click the <strong className="text-amber-300">Experimental</strong> tab at the top of the settings window.
                    </li>
                    <li>
                      Scroll down to the <strong className="text-slate-100">Dev Plugin Locations</strong> section.
                    </li>
                    <li>
                      Click the <strong className="text-cyan-300">+</strong> button, browse or enter the folder path containing <code className="text-amber-300 font-mono font-bold bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/50">EorzeaLootLedger.dll</code>, and click the Save/Checkmark button.
                    </li>
                  </ol>
                </div>
              </div>
            </div>

            {/* STEP 2: Enable & Turn On the Plugin */}
            <div className="p-4 rounded-xl border bg-[#07090E]/80 border-cyan-950/80 space-y-3">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-tr from-emerald-500 to-emerald-400 text-black font-extrabold flex items-center justify-center text-xs flex-shrink-0 shadow-md">
                  2
                </span>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-bold text-sm text-slate-100">
                      Enable &amp; Turn On the Plugin
                    </h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                      /xlplugins &gt; Dev Plugins
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Activate the plugin to begin streaming live inventory and retainer data:
                  </p>

                  <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside pl-1 leading-relaxed">
                    <li>
                      In-game, type <code className="text-cyan-300 font-mono font-bold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/50">/xlplugins</code> in chat to open the Dalamud Plugin Installer.
                    </li>
                    <li>
                      Select the <strong className="text-slate-100">Dev Plugins</strong> tab on the left sidebar.
                    </li>
                    <li>
                      Locate <strong className="text-emerald-300">Eorzea Loot Ledger</strong> in the list and toggle the switch to <strong className="text-emerald-400">Enabled / On</strong>.
                    </li>
                    <li>
                      Type <code className="text-cyan-300 font-mono font-bold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/50">/eloot</code> in chat to verify live sync status. Your bags, armory chest, saddlebag, and retainers will now automatically stream and stay synchronized!
                    </li>
                  </ol>
                </div>
              </div>
            </div>

          </div>

          {/* Local & Private Guarantee */}
          <div className="p-3.5 rounded-xl border border-emerald-950/80 bg-emerald-950/20 flex items-center gap-3">
            <Lock className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <p className="text-[11.5px] text-slate-300 leading-relaxed">
              <strong>100% Local & Private:</strong> Data transfers strictly on your PC via local loopback. No accounts, API keys, or cloud transfers.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className={`px-6 py-3.5 border-t flex items-center justify-end text-xs flex-shrink-0 ${
            isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}
        >
          <button
            onClick={onClose}
            className={`px-5 py-1.5 rounded-xl font-bold text-xs border transition-colors cursor-pointer ${
              isDarkMode
                ? 'border-cyan-950/80 bg-[#121927] text-slate-100 hover:bg-[#182337]'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
};
