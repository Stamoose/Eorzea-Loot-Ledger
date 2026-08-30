import React from 'react';
import {
  Radio,
  X,
  CheckCircle2,
  BookOpen,
  Lock,
  Clock,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-all duration-200 ${
          isDarkMode
            ? 'bg-[#0B101B] border-cyan-950/80 text-slate-100 shadow-[0_0_50px_rgba(0,0,0,0.8)]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between flex-shrink-0 ${
            isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold flex-shrink-0 ${
                isConnected
                  ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'bg-amber-500 text-black shadow-[0_0_15px_rgba(251,191,36,0.3)]'
              }`}
            >
              <Radio className={`w-5 h-5 ${isConnected ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Dalamud In-Game Sync</h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    isConnected
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-[0_0_8px_rgba(251,191,36,0.2)]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isConnected ? 'bg-emerald-400 animate-pulse ring-2 ring-emerald-400/40' : 'bg-amber-400 animate-pulse ring-2 ring-amber-400/40'
                    }`}
                  />
                  {isConnected ? 'Connected & Syncing' : 'Waiting for Game'}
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
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 custom-scrollbar text-xs">
          {/* Connection Status Card */}
          {isConnected ? (
            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>FFXIV Client Connected & Transmitting</span>
              </div>
              <p className="text-slate-300 text-xs leading-relaxed">
                Your player inventory, chocobo saddlebag, retainers, and armory are streaming live to this ledger in real time.
              </p>
            </div>
          ) : (
            <div className={`p-4 rounded-xl border space-y-2 ${isDarkMode ? 'bg-[#07090E] border-amber-900/40' : 'bg-amber-50/60 border-amber-200'}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-amber-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  Waiting for In-Game Plugin
                </span>
                <span className="text-[11px] font-mono text-amber-400/80 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  Ready to link
                </span>
              </div>
              <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                Launch Final Fantasy XIV with the companion plugin enabled to start streaming your live inventory.
              </p>
            </div>
          )}

          {/* Quick 2-Step In-Game Activation */}
          <div className={`p-4 rounded-xl border space-y-3.5 ${isDarkMode ? 'bg-[#07090E]/60 border-cyan-950/60' : 'bg-slate-50 border-slate-200'}`}>
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-400" />
              One-Time In-Game Setup
            </h3>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs flex-shrink-0">1</span>
                <div>
                  <div className="font-bold text-slate-200">Add Plugin in XIVLauncher</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    In FFXIV chat, type <span className="font-mono text-cyan-300">/xlplugins</span> → <strong>Settings</strong> → <strong>Experimental</strong> tab. Add the plugin folder under <strong>Dev Plugin Locations</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs flex-shrink-0">2</span>
                <div>
                  <div className="font-bold text-slate-200">Toggle On & Done</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Under the <strong>Dev Plugins</strong> tab in <span className="font-mono text-cyan-300">/xlplugins</span>, enable <strong>Eorzea Loot Ledger Sync</strong>. Your inventory will sync automatically whenever you play!
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Privacy Note */}
          <div className={`p-3.5 rounded-xl border flex items-center gap-3 ${isDarkMode ? 'bg-[#07090E]/40 border-cyan-950/40' : 'bg-slate-50 border-slate-200'}`}>
            <Lock className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <strong>100% Local & Private:</strong> Data transfers strictly on your PC. No accounts, API keys, or cloud transfers.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className={`px-6 py-3 border-t flex items-center justify-between text-xs flex-shrink-0 ${
            isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span className={`font-medium ${isConnected ? 'text-emerald-300' : 'text-amber-300'}`}>
              {isConnected ? 'Live Sync Active' : 'Waiting for FFXIV In-Game Connection'}
            </span>
          </div>

          <button
            onClick={onClose}
            className={`px-4 py-1.5 rounded-xl font-semibold text-xs border transition-colors cursor-pointer ${
              isDarkMode
                ? 'border-cyan-950/80 bg-[#121927] text-slate-200 hover:bg-[#182337]'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
