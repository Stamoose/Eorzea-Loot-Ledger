import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Radio,
  X,
  CheckCircle2,
  Clock,
  Settings,
  Paperclip,
  Sparkles,
  AlertTriangle,
  FolderOpen,
  RefreshCw,
  Download,
  Unlink,
} from 'lucide-react';
import { RelayConnectionStatus } from '../types/relay';
import { CURRENT_APP_VERSION } from '../services/updateService';
import { safeGetItem, safeSetItem } from '../services/storageService';

const DALAMUD_PLUGIN_DIR_KEY = 'ffxiv_dalamud_plugin_dir';
const PLUGIN_ZIP_DOWNLOAD_URL =
  'https://github.com/Stamoose/Eorzea-Loot-Ledger/releases/latest/download/EorzeaLootLedger-Plugin.zip';

export interface LiveRelayModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  appVersion?: string;
  isPortable?: boolean;
  pluginVersion?: string;
  isPluginOutdated?: boolean;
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
  appVersion = CURRENT_APP_VERSION,
  isPortable = false,
  pluginVersion = '',
  isPluginOutdated = false,
  status,
  isGameRunning,
}) => {
  const isElectron =
    typeof window !== 'undefined' && Boolean(window.electronAPI?.isElectron);

  const [linkedFolder, setLinkedFolder] = useState<string>(() =>
    safeGetItem(DALAMUD_PLUGIN_DIR_KEY) || ''
  );
  const [bundledAvailable, setBundledAvailable] = useState<boolean>(false);
  const [isSyncingPlugin, setIsSyncingPlugin] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen || !isElectron || !window.electronAPI?.getPluginSyncInfo) return;
    let active = true;
    window.electronAPI
      .getPluginSyncInfo()
      .then(async (info) => {
        if (!active || !info) return;
        setBundledAvailable(Boolean(info.bundledAvailable));
        if (info.linkedDir) {
          setLinkedFolder(info.linkedDir);
          safeSetItem(DALAMUD_PLUGIN_DIR_KEY, info.linkedDir);
        } else {
          const savedLocal = safeGetItem(DALAMUD_PLUGIN_DIR_KEY);
          if (savedLocal && window.electronAPI?.setPluginFolder) {
            const restored = await window.electronAPI.setPluginFolder(savedLocal);
            if (active && restored?.linkedDir) {
              setLinkedFolder(restored.linkedDir);
            }
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, isElectron]);

  if (!isOpen) return null;

  const displayAppVersion = (appVersion || CURRENT_APP_VERSION).replace(/^v/i, '').trim();
  const isConnected = status === 'in_game_active' || status === 'in_game_synced' || isGameRunning;
  const canAutoSyncInstalled = isElectron && !isPortable && bundledAvailable;

  const handleLinkFolder = async () => {
    if (!window.electronAPI?.selectPluginFolder) return;
    setSyncFeedback(null);
    setIsSyncingPlugin(true);
    try {
      const res = await window.electronAPI.selectPluginFolder();
      if (!res?.canceled && res?.dir) {
        setLinkedFolder(res.dir);
        safeSetItem(DALAMUD_PLUGIN_DIR_KEY, res.dir);
        if (res.syncResult?.success) {
          setSyncFeedback({
            type: 'success',
            message: `Synced EorzeaLootLedger.dll & .json (v${res.syncResult.appVersion || displayAppVersion}). Reload or restart FFXIV if already running.`,
          });
        } else if (res.syncResult?.error) {
          setSyncFeedback({
            type: 'error',
            message: res.syncResult.error,
          });
        }
      }
    } catch {
      setSyncFeedback({
        type: 'error',
        message: 'Could not select folder. Please try again.',
      });
    } finally {
      setIsSyncingPlugin(false);
    }
  };

  const handleSyncPluginNow = async () => {
    if (!linkedFolder) {
      await handleLinkFolder();
      return;
    }
    if (!window.electronAPI?.syncPluginNow) return;
    setSyncFeedback(null);
    setIsSyncingPlugin(true);
    try {
      const res = await window.electronAPI.syncPluginNow(linkedFolder);
      if (res?.success) {
        setSyncFeedback({
          type: 'success',
          message: `Updated EorzeaLootLedger.dll & .json to v${res.appVersion || displayAppVersion}. Toggle the plugin in /xlplugins or restart FFXIV to load.`,
        });
      } else {
        setSyncFeedback({
          type: 'error',
          message: res?.error || 'Failed to sync plugin files.',
        });
      }
    } catch {
      setSyncFeedback({
        type: 'error',
        message: 'Failed to copy bundled plugin files.',
      });
    } finally {
      setIsSyncingPlugin(false);
    }
  };

  const handleUnlinkFolder = async () => {
    setSyncFeedback(null);
    setLinkedFolder('');
    safeSetItem(DALAMUD_PLUGIN_DIR_KEY, '');
    try {
      await window.electronAPI?.clearPluginFolder?.();
    } catch {}
  };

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
                {pluginVersion && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      isPluginOutdated
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                        : 'bg-cyan-950/70 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    Plugin v{pluginVersion.replace(/^v/i, '')}
                  </span>
                )}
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
          <div
            id="relay-dalamud-prerequisite-note"
            className={`px-3.5 py-2.5 rounded-xl border flex items-center gap-2.5 ${
              isDarkMode
                ? 'bg-cyan-950/30 border-cyan-500/30 text-cyan-100'
                : 'bg-cyan-50 border-cyan-200 text-cyan-950'
            }`}
          >
            <AlertTriangle className={`w-4 h-4 shrink-0 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
            <p className="text-xs leading-relaxed">
              <strong className={isDarkMode ? 'text-cyan-300' : 'text-cyan-800'}>Prerequisite:</strong>{' '}
              Requires FFXIV running via <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>XIVLauncher</strong> with <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>Dalamud</strong> enabled.
            </p>
          </div>

          {/* Outdated Plugin Warning Banner */}
          {isPluginOutdated && (
            <div
              id="relay-plugin-outdated-banner"
              className="p-3.5 rounded-xl border border-amber-400/60 bg-amber-950/40 space-y-2.5 shadow-[0_0_16px_rgba(251,191,36,0.16)]"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-bold text-amber-200">
                    Plugin Update Available (Plugin v{pluginVersion.replace(/^v/i, '')} &rarr; App v{displayAppVersion})
                  </p>
                  <p className="text-[11px] text-amber-100/85 leading-relaxed">
                    {canAutoSyncInstalled
                      ? linkedFolder
                        ? 'Your in-game Dalamud plugin is older than this desktop release. Sync the bundled plugin files to your linked Dalamud folder in one click.'
                        : 'Your in-game Dalamud plugin is older than this desktop release. Link your Dalamud dev-plugin folder below to update EorzeaLootLedger.dll automatically.'
                      : 'Your in-game Dalamud plugin is older than this app release. Download the latest EorzeaLootLedger-Plugin.zip and replace the files in your dev-plugin folder.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pl-6">
                {canAutoSyncInstalled ? (
                  <button
                    id="relay-one-click-sync-btn"
                    type="button"
                    onClick={handleSyncPluginNow}
                    disabled={isSyncingPlugin}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] transition cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingPlugin ? 'animate-spin' : ''}`} />
                    {linkedFolder ? 'Sync Plugin Files Now' : 'Link Folder & Sync Now'}
                  </button>
                ) : (
                  <a
                    id="relay-download-plugin-zip-btn"
                    href={PLUGIN_ZIP_DOWNLOAD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Latest Plugin (.zip)
                  </a>
                )}
              </div>
            </div>
          )}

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

          {/* Installed Desktop Auto-Sync Folder Linker */}
          {isElectron && (
            <div
              id="relay-plugin-folder-sync-card"
              className="p-4 rounded-xl border bg-[#07090E]/90 border-cyan-900/70 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 font-bold text-xs text-cyan-300">
                  <FolderOpen className="w-4 h-4" />
                  <span>Dalamud Plugin Auto-Sync</span>
                </div>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    isPortable
                      ? 'bg-amber-950/70 text-amber-300 border-amber-700/60'
                      : 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
                  }`}
                >
                  {isPortable ? 'Portable Edition (Manual ZIP)' : 'Installed Edition (Auto-Sync)'}
                </span>
              </div>

              {isPortable ? (
                <div className="flex items-center justify-between gap-3 flex-wrap text-[11px] text-slate-300">
                  <p className="leading-relaxed">
                    Portable builds do not auto-install updates. Download <code className="font-mono text-cyan-300">EorzeaLootLedger-Plugin.zip</code> from GitHub Releases when updating.
                  </p>
                  <a
                    href={PLUGIN_ZIP_DOWNLOAD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-200 font-semibold transition shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Plugin ZIP
                  </a>
                </div>
              ) : (
                <>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Link your Dalamud dev-plugin folder once (where <code className="font-mono text-amber-300">EorzeaLootLedger.dll</code> lives). The installed app automatically copies updated plugin files on launch and after desktop updates.
                  </p>

                  {linkedFolder ? (
                    <div className="rounded-lg border border-slate-800 bg-[#0B101B] px-3 py-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-cyan-200 truncate" title={linkedFolder}>
                        {linkedFolder}
                      </span>
                      <button
                        type="button"
                        onClick={handleUnlinkFolder}
                        className="text-slate-400 hover:text-rose-300 p-1 rounded transition cursor-pointer shrink-0"
                        title="Unlink folder"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">
                      No Dalamud dev-plugin folder linked yet.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      id="relay-select-plugin-folder-btn"
                      type="button"
                      onClick={handleLinkFolder}
                      disabled={isSyncingPlugin}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 font-semibold text-[11px] transition cursor-pointer disabled:opacity-60"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      {linkedFolder ? 'Change Folder' : 'Link Dalamud Plugin Folder'}
                    </button>

                    {linkedFolder && (
                      <button
                        id="relay-sync-plugin-folder-btn"
                        type="button"
                        onClick={handleSyncPluginNow}
                        disabled={isSyncingPlugin || !bundledAvailable}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-semibold text-[11px] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        title={
                          bundledAvailable
                            ? 'Copy bundled EorzeaLootLedger.dll and .json now'
                            : 'Bundled plugin files are only included in packaged Windows releases'
                        }
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncingPlugin ? 'animate-spin' : ''}`} />
                        Sync Plugin Now
                      </button>
                    )}

                    {!bundledAvailable && (
                      <a
                        href={PLUGIN_ZIP_DOWNLOAD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download ZIP
                      </a>
                    )}
                  </div>

                  {syncFeedback && (
                    <p
                      className={`text-[11px] leading-relaxed ${
                        syncFeedback.type === 'success' ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {syncFeedback.message}
                    </p>
                  )}
                </>
              )}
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
