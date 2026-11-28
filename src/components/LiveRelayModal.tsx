import React from 'react';
import { createPortal } from 'react-dom';
import {
  Radio,
  X,
  CheckCircle2,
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
  appVersion?: string;
  status?: RelayConnectionStatus;
  isGameRunning?: boolean;
  onScanWorkspace?: () => Promise<{
    success: boolean;
    found: boolean;
    count: number;
    character?: string;
    world?: string;
    file?: string;
    message?: string;
  }>;
  onUploadJsonPayload?: (rawJson: string, fileName?: string) => Promise<{
    success: boolean;
    count: number;
    character?: string;
    world?: string;
    error?: string;
  }>;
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
                <h2 className="text-base font-bold tracking-tight">Dalamud Real-Time Sync</h2>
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
                  {isConnected ? 'Connected' : 'Listening'}
                </span>
              </div>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Local loopback relay (<code className="font-mono text-cyan-300">127.0.0.1:48921</code>) for the FFXIV Dalamud plugin.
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
              <p className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-emerald-300">Connected &amp; Streaming</strong> — Syncing inventory, gear, retainers, glamour dresser, and armoire in real time.
              </p>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-center gap-3">
              <Clock className="w-5 h-5 text-amber-400 flex-shrink-0 animate-pulse" />
              <p className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-amber-300">Waiting for FFXIV</strong> — Enable the plugin in-game to start syncing.
              </p>
            </div>
          )}

          {/* Setup Steps Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-cyan-400">
              <Settings className="w-4 h-4" />
              <span>One-Time Plugin Setup</span>
            </div>

            {/* STEP 1: Extract EorzeaLootLedger-Plugin.zip */}
            <div className="p-4 rounded-xl border bg-[#07090E]/80 border-cyan-950/80">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-tr from-cyan-600 to-cyan-400 text-black font-extrabold flex items-center justify-center text-xs flex-shrink-0 shadow-md">
                  1
                </span>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-bold text-sm text-slate-100">
                      Extract <span className="text-cyan-300 font-mono">EorzeaLootLedger-Plugin.zip</span>
                    </h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800/80 flex items-center gap-1">
                      <Paperclip className="w-3 h-3 text-amber-400" />
                      No Build Required
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Extract <code className="text-cyan-300 font-mono font-bold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/50">EorzeaLootLedger-Plugin.zip</code> (from GitHub Releases) to a permanent folder on your PC, ensuring both <code className="text-amber-300 font-mono font-bold bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/50">EorzeaLootLedger.dll</code> and <code className="text-amber-300 font-mono font-bold bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/50">EorzeaLootLedger.json</code> are inside.
                  </p>
                </div>
              </div>
            </div>

            {/* STEP 2: Enable in Dalamud */}
            <div className="p-4 rounded-xl border bg-[#07090E]/80 border-cyan-950/80">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-tr from-emerald-500 to-emerald-400 text-black font-extrabold flex items-center justify-center text-xs flex-shrink-0 shadow-md">
                  2
                </span>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-bold text-sm text-slate-100">
                      Enable in Dalamud
                    </h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                      /xlsettings &amp; /xlplugins
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    In FFXIV, add that folder under <code className="text-cyan-300 font-mono font-bold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/50">/xlsettings</code> &rarr; <strong className="text-amber-300">Experimental</strong> &rarr; <strong className="text-slate-100">Dev Plugin Locations</strong>, click Save, then enable <strong className="text-emerald-300">Eorzea Loot Ledger Sync</strong> in <code className="text-cyan-300 font-mono font-bold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/50">/xlplugins</code> &rarr; <strong className="text-slate-100">Dev Plugins</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* How In-Game Inventory Loading Works */}
          <div className="p-4 rounded-xl border bg-[#07090E]/80 border-slate-800/90 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-amber-300">
              How In-Game Inventory Loading Works
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed list-disc list-inside">
              <li>
                <strong className="text-slate-100">Equipped Gear, Bags &amp; Armoury Chest:</strong> Sync automatically upon login or zoning.
              </li>
              <li>
                <strong className="text-slate-100">Chocobo Saddlebag:</strong> Open your <strong className="text-cyan-300">Chocobo Saddlebag</strong> once in-game so FFXIV loads its contents into client memory.
              </li>
              <li>
                <strong className="text-slate-100">Retainers &amp; Retainer-Equipped Gear:</strong> Interact with any <strong className="text-cyan-300">Summoning Bell</strong> and select each retainer to sync (you do not need to open their individual inventory screens).
              </li>
              <li>
                <strong className="text-slate-100">Glamour Dresser &amp; Armoire:</strong> Open them once at an <strong className="text-cyan-300">Inn Room</strong> or <strong className="text-cyan-300">Squadron Barracks</strong> so FFXIV loads their contents into client memory.
              </li>
            </ul>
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
