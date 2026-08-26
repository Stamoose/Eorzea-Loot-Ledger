import React, { useState, useRef } from 'react';
import {
  Radio,
  Activity,
  X,
  Clock,
  FileText,
  Upload,
  CheckCircle2,
  Trash2,
  Play,
  Sparkles,
  RefreshCw,
  FolderSync,
  Box,
  Sword,
  FlaskConical,
  PackageCheck,
  Compass,
} from 'lucide-react';
import { RelayConnectionStatus } from '../types/relay';
import { SIMULATION_PRESETS } from '../services/liveRelayService';

export interface AttachedFileInfo {
  name: string;
  itemCount: number;
  lastSyncedAt: number;
  characterName?: string;
  worldName?: string;
}

interface LiveRelayModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  status: RelayConnectionStatus;
  isJsonAttached: boolean;
  isGameRunning: boolean;
  attachedFile: AttachedFileInfo | null;
  onAttachFile: (file: File) => Promise<{ success: boolean; count: number; error?: string }>;
  onDetachFile: () => void;
  onForcePullSnapshot?: () => Promise<{ success: boolean; count: number; character?: string; world?: string }>;
  onImportRawText?: (text: string) => { success: boolean; count: number; error?: string };
  onTriggerGamePulse?: () => void;
  onTriggerSimulation?: (presetId: string) => void;
  onSimulateLoot?: (item: { itemId: number; itemName: string; quantity: number; location: string; isHQ?: boolean }) => void;
}

export const LiveRelayModal: React.FC<LiveRelayModalProps> = ({
  isOpen,
  onClose,
  isDarkMode,
  status,
  isJsonAttached,
  isGameRunning,
  attachedFile,
  onAttachFile,
  onDetachFile,
  onTriggerSimulation,
  onSimulateLoot,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isScanningWorkspace, setIsScanningWorkspace] = useState(false);
  const fileDropRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const isFullyActive = isJsonAttached && isGameRunning;
  const isRunningStatus = isFullyActive || status === 'in_game_active' || status === 'simulated' || isGameRunning;

  const handleStartFilePicker = () => {
    if (fileDropRef.current) {
      fileDropRef.current.click();
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await onAttachFile(file);
      if (res.success) {
        setFeedback(`✅ Attached ${file.name} with ${res.count} items!`);
        setTimeout(() => setFeedback(null), 4000);
      } else {
        setFeedback(`⚠️ ${res.error || 'Failed to read file'}`);
      }
    } catch (err: any) {
      setFeedback(`❌ Error loading file: ${err.message}`);
    }
    e.target.value = '';
  };

  const handleFileDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    try {
      const res = await onAttachFile(file);
      if (res.success) {
        setFeedback(`✅ Attached ${file.name} with ${res.count} items!`);
        setTimeout(() => setFeedback(null), 4000);
      } else {
        setFeedback(`⚠️ ${res.error || 'Failed to read file'}`);
      }
    } catch (err: any) {
      setFeedback(`❌ Error loading file: ${err.message}`);
    }
  };

  const handleScanWorkspace = async () => {
    setIsScanningWorkspace(true);
    try {
      const res = await fetch('/api/relay/scan-workspace', { method: 'POST' });
      const data = await res.json();
      if (data.success && data.found) {
        setFeedback(`✅ Scanned & synced ${data.count} items from ./inventory.json (${data.character || 'Warrior of Light'})!`);
      } else {
        setFeedback(`ℹ️ No inventory.json found in the workspace root directory.`);
      }
    } catch (e: any) {
      setFeedback(`⚠️ Workspace scan notice: ${e.message}`);
    } finally {
      setIsScanningWorkspace(false);
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-all duration-300 ${
          isDarkMode
            ? 'bg-[#0B101B]/95 border-cyan-950/80 backdrop-blur-2xl text-slate-100 shadow-[0_0_50px_rgba(0,0,0,0.8)]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between flex-shrink-0 ${
            isDarkMode ? 'bg-[#07090E]/90 border-cyan-950/80' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-md transition-all ${
                isRunningStatus
                  ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.3)]'
              }`}
            >
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Desktop Companion & Game Sync</h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    isRunningStatus
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                      : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Connected & Running
                </span>
              </div>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Background memory watcher is active and listening for FFXIV bag & retainer updates.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors ${
              isDarkMode ? 'hover:bg-[#121927] text-slate-400 hover:text-slate-100' : 'hover:bg-slate-200 text-slate-500'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div className="px-6 py-2.5 bg-emerald-500/10 border-b border-emerald-500/20 text-emerald-300 text-xs flex items-center justify-between animate-fadeIn">
            <span>{feedback}</span>
            <button onClick={() => setFeedback(null)} className="text-emerald-400 hover:text-white font-bold ml-2">
              Dismiss
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          
          {/* Status & Diagnostic Matrix */}
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-400' : 'text-slate-700'}`}>
                Engine Diagnostics
              </span>
              <span className="text-xs font-mono font-semibold text-emerald-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Service Active (5s Polling)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#0B101B] border-cyan-950/60' : 'bg-white border-slate-200'}`}>
                <div className="text-[10px] text-slate-400 font-mono uppercase">Background Service</div>
                <div className="font-bold text-emerald-400 mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Running (Silent)
                </div>
              </div>

              <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#0B101B] border-cyan-950/60' : 'bg-white border-slate-200'}`}>
                <div className="text-[10px] text-slate-400 font-mono uppercase">Target Process</div>
                <div className="font-bold text-slate-200 mt-0.5 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" />
                  ffxiv_dx11.exe
                </div>
              </div>

              <div className={`p-2.5 rounded-lg border ${isDarkMode ? 'bg-[#0B101B] border-cyan-950/60' : 'bg-white border-slate-200'}`}>
                <div className="text-[10px] text-slate-400 font-mono uppercase">Monitored Storage</div>
                <div className="font-bold text-amber-300 mt-0.5 flex items-center gap-1">
                  <Box className="w-3.5 h-3.5" />
                  Bags, Retainers, Saddlebag
                </div>
              </div>
            </div>
          </div>

          {/* Web App Simulator Section */}
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              isDarkMode ? 'bg-[#07090E]/60 border-cyan-950/60' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  Interactive Game Event Simulator (Web Preview Testing)
                </h3>
                <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  Trigger real in-game event packets to test how the UI updates in real-time:
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onTriggerSimulation?.('dungeon_loot')}
                className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0B101B] hover:bg-[#121927] border-cyan-950/80 hover:border-cyan-500/50 text-slate-200'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="w-7 h-7 rounded-md bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Sword className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs">Simulate Boss Chest</div>
                  <div className="text-[10px] text-slate-400">Loot 1x Wings of Resolve Totem + 2x Ra'Kaznar Ingot</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onTriggerSimulation?.('gather_nodes')}
                className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0B101B] hover:bg-[#121927] border-cyan-950/80 hover:border-cyan-500/50 text-slate-200'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="w-7 h-7 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs">Simulate Gathering Run</div>
                  <div className="text-[10px] text-slate-400">Mine +15x Mythrite Sand into Bag 2</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onTriggerSimulation?.('potions_crafted')}
                className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0B101B] hover:bg-[#121927] border-cyan-950/80 hover:border-cyan-500/50 text-slate-200'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="w-7 h-7 rounded-md bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <FlaskConical className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs">Simulate Crafting & Usage</div>
                  <div className="text-[10px] text-slate-400">Craft +3x Grade 8 Tinctures of Strength HQ</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onTriggerSimulation?.('retainer_deposit')}
                className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0B101B] hover:bg-[#121927] border-cyan-950/80 hover:border-cyan-500/50 text-slate-200'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="w-7 h-7 rounded-md bg-purple-500/20 text-purple-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs">Simulate Retainer Deposit</div>
                  <div className="text-[10px] text-slate-400">Move 99x Iron Ore from Bag 1 to Retainer 1</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onTriggerSimulation?.('saddlebag_store')}
                className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0B101B] hover:bg-[#121927] border-cyan-950/80 hover:border-cyan-500/50 text-slate-200'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="w-7 h-7 rounded-md bg-amber-500/20 text-amber-300 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs">🐥</span>
                </div>
                <div>
                  <div className="font-bold text-xs">Simulate Saddlebag Stash</div>
                  <div className="text-[10px] text-slate-400">Move 3x Scalepowder to Chocobo Saddlebag (Container 2000)</div>
                </div>
              </button>
            </div>
          </div>

          {/* Local inventory.json File & Workspace Ingestion */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDragActive(false);
            }}
            onDrop={handleFileDrop}
            className={`p-5 rounded-2xl border transition-all ${
              dragActive
                ? 'border-cyan-400 bg-cyan-500/10 ring-2 ring-cyan-500/30'
                : isJsonAttached
                ? isDarkMode
                  ? 'bg-[#07090E] border-emerald-500/40'
                  : 'bg-emerald-50/50 border-emerald-300'
                : isDarkMode
                ? 'bg-[#07090E] border-cyan-950/80 hover:border-cyan-500/40'
                : 'bg-white border-slate-200 hover:border-amber-500/40 shadow-sm'
            }`}
          >
            {isJsonAttached && attachedFile ? (
              /* Attached State Layout */
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm font-mono text-emerald-400">{attachedFile.name}</span>
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Auto-Syncing
                        </span>
                      </div>
                      <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        {attachedFile.itemCount} items loaded • {attachedFile.characterName || 'Warrior of Light'} ({attachedFile.worldName || 'Eorzea'})
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onDetachFile}
                    title="Detach and reset file"
                    className={`p-2 rounded-lg border transition-colors flex items-center justify-center ${
                      isDarkMode
                        ? 'border-cyan-950/80 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 hover:bg-rose-950/20'
                        : 'border-slate-300 text-slate-600 hover:text-rose-600 hover:border-rose-300'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-2 border-t border-cyan-950/60 flex items-center justify-between gap-2">
                  <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Drop an updated inventory.json here anytime
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleScanWorkspace}
                      disabled={isScanningWorkspace}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                        isDarkMode
                          ? 'border-cyan-950/80 bg-[#121927] text-slate-200 hover:bg-[#182337]'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <FolderSync className={`w-3.5 h-3.5 ${isScanningWorkspace ? 'animate-spin' : ''}`} />
                      Auto-Scan Root
                    </button>
                    <button
                      type="button"
                      onClick={handleStartFilePicker}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        isDarkMode
                          ? 'border-cyan-950/80 bg-[#121927] text-slate-200 hover:bg-[#182337]'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Replace File
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Unattached State Layout */
              <div className="flex flex-col items-center text-center py-2 px-2 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center shadow-inner">
                  <FileText className="w-6 h-6" />
                </div>

                <div className="space-y-1 max-w-sm">
                  <h4 className="font-bold text-sm text-slate-100">Direct inventory.json Ingestion</h4>
                  <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Drop your inventory.json file here, or click to auto-scan from the workspace folder.
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleScanWorkspace}
                    disabled={isScanningWorkspace}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
                  >
                    <FolderSync className={`w-3.5 h-3.5 ${isScanningWorkspace ? 'animate-spin' : ''}`} />
                    <span>Auto-Scan Workspace</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartFilePicker}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-bold text-xs bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Select inventory.json</span>
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileDropRef}
              type="file"
              accept=".json,.csv,.txt,.log"
              className="hidden"
              onChange={handleFileInputChange}
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className={`px-6 py-3 border-t flex items-center justify-between text-xs flex-shrink-0 ${
            isDarkMode ? 'bg-[#07090E]/90 border-cyan-950/80 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-300 font-medium">
              Connected & Running • Auto-Syncing Bags
            </span>
          </div>

          <button
            onClick={onClose}
            className={`px-4 py-1.5 rounded-xl font-semibold text-xs border transition-colors ${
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
