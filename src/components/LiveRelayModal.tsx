import React, { useState } from 'react';
import {
  Radio,
  X,
  Copy,
  Check,
  CheckCircle2,
  Code2,
  Server,
  Zap,
  Download,
  BookOpen,
  FolderArchive,
  FileCode,
  ShieldCheck,
  Cpu,
} from 'lucide-react';
import { RelayConnectionStatus } from '../types/relay';
import { generatePluginZipBlob } from '../utils/pluginPackage';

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
  const [activeTab, setActiveTab] = useState<'status' | 'setup'>('status');
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen) return null;

  const localhostEndpoint = 'http://localhost:3000/api/relay/push';

  const handleCopyEndpoint = (textToCopy: string) => {
    navigator.clipboard.writeText(textToCopy);
    setCopiedEndpoint(true);
    setTimeout(() => setCopiedEndpoint(false), 2500);
  };

  const handleDownloadPluginZip = async () => {
    setIsDownloading(true);
    try {
      const blob = await generatePluginZipBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'EorzeaLootLedger-Plugin.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setFeedback('✅ "EorzeaLootLedger-Plugin.zip" downloaded! Extract it directly to your Dalamud plugins folder.');
    } catch (err: any) {
      console.error('Failed to generate zip:', err);
      setFeedback('⚠️ Failed to package zip file.');
    } finally {
      setIsDownloading(false);
    }
  };

  const isConnected = status === 'in_game_active' || status === 'in_game_synced' || isGameRunning;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh] transition-all duration-200 ${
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
            <div className="w-10 h-10 rounded-xl bg-cyan-500 text-black flex items-center justify-center font-bold shadow-[0_0_15px_rgba(6,182,212,0.3)] flex-shrink-0">
              <Radio className={`w-5 h-5 ${isConnected ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Dalamud Direct Localhost Relay</h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    isConnected
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                      : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'
                    }`}
                  />
                  {isConnected ? 'Game Connected & Syncing' : 'Listening on Port 3000'}
                </span>
              </div>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Zero-click, hands-free memory sync between your FFXIV client and this ledger.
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

        {/* Tab Navigation */}
        <div
          className={`px-6 pt-3 border-b flex items-center gap-6 flex-shrink-0 ${
            isDarkMode ? 'bg-[#07090E]/60 border-cyan-950/60' : 'bg-slate-100/60 border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'status'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Server className="w-4 h-4" />
            Connection & Status
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('setup')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'setup'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="w-4 h-4" />
            Plugin Files & Setup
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
        <div className="p-6 space-y-5 overflow-y-auto flex-1 custom-scrollbar text-xs">
          {/* TAB 1: CONNECTION & STATUS */}
          {activeTab === 'status' && (
            <div className="space-y-4">
              {/* Automated Behavior Card */}
              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    How Automated Polling Works
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    100% Hands-Free
                  </span>
                </div>
                <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  The Dalamud plugin hooks directly into FFXIV game loop memory (<span className="font-mono text-cyan-300">Framework.Update</span>). Whenever you loot items, open retainers, zone into instances, or move gear, the plugin detects the change and pushes an updated snapshot instantly to this dashboard.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                  <div className="p-2.5 rounded-lg bg-black/40 border border-cyan-950/60 flex items-center gap-2 text-slate-300">
                    <Cpu className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                    <span>Memory Hash Debounce: 1.5s</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/40 border border-cyan-950/60 flex items-center gap-2 text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span>No slash commands required</span>
                  </div>
                </div>
              </div>

              {/* Endpoint card */}
              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-400' : 'text-slate-700'}`}>
                    Local Ingest Endpoint
                  </span>
                  <span className="text-xs font-mono font-semibold text-emerald-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Port 3000 Active
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-black/50 border border-cyan-950 px-3 py-2 rounded-lg font-mono text-xs text-cyan-300 select-all overflow-x-auto break-all">
                    {localhostEndpoint}
                  </div>
                  <button
                    onClick={() => handleCopyEndpoint(localhostEndpoint)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer flex-shrink-0 ${
                      isDarkMode
                        ? 'border-cyan-950/80 bg-[#121927] hover:bg-[#182337] text-slate-200'
                        : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    {copiedEndpoint ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
                    {copiedEndpoint ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                <p className="text-[11px] text-slate-400">
                  The in-game plugin connects to this URL to deliver your player bags, chocobo saddlebag, and retainers in real time.
                </p>
              </div>

              {/* Connected channels info */}
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-bold text-emerald-300">Live Auto-Sync Listener Ready</span>
                  <p className="text-[11px] text-slate-300">
                    As soon as FFXIV is running with the plugin enabled, your real-time inventory and market pricing will appear in this window with zero manual steps.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PLUGIN SETUP & DOWNLOAD */}
          {activeTab === 'setup' && (
            <div className="space-y-4">
              {/* 1-Click Download Action */}
              <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? 'bg-[#07090E] border-cyan-900/80' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-cyan-400 flex items-center gap-2">
                      <FolderArchive className="w-4 h-4" />
                      Dalamud Plugin Source Package
                    </h3>
                    <p className="text-slate-300 mt-1 leading-relaxed text-xs">
                      Download the complete C# plugin bundle to load into your local development environment:
                    </p>
                  </div>
                  <button
                    onClick={handleDownloadPluginZip}
                    disabled={isDownloading}
                    className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs flex items-center gap-1.5 transition-all shadow-md flex-shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isDownloading ? 'Packaging ZIP...' : 'Download Plugin (.zip)'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-mono text-[11px]">
                  <div className="p-2 rounded bg-black/40 border border-cyan-950/60 flex items-center gap-1.5 text-slate-300">
                    <FileCode className="w-3.5 h-3.5 text-cyan-400" /> Plugin.cs
                  </div>
                  <div className="p-2 rounded bg-black/40 border border-cyan-950/60 flex items-center gap-1.5 text-slate-300">
                    <FileCode className="w-3.5 h-3.5 text-cyan-400" /> PluginUI.cs
                  </div>
                  <div className="p-2 rounded bg-black/40 border border-cyan-950/60 flex items-center gap-1.5 text-slate-300">
                    <FileCode className="w-3.5 h-3.5 text-cyan-400" /> Configuration.cs
                  </div>
                  <div className="p-2 rounded bg-black/40 border border-cyan-950/60 flex items-center gap-1.5 text-slate-300">
                    <FileCode className="w-3.5 h-3.5 text-cyan-400" /> EorzeaLootLedger.csproj
                  </div>
                  <div className="p-2 rounded bg-black/40 border border-cyan-950/60 flex items-center gap-1.5 text-slate-300">
                    <FileCode className="w-3.5 h-3.5 text-cyan-400" /> EorzeaLootLedger.json
                  </div>
                  <div className="p-2 rounded bg-black/40 border border-cyan-950/60 flex items-center gap-1.5 text-slate-300">
                    <FileCode className="w-3.5 h-3.5 text-cyan-400" /> README.md
                  </div>
                </div>
              </div>

              {/* 3 Step Build Guide */}
              <div className={`p-4 rounded-xl border space-y-4 ${isDarkMode ? 'bg-[#07090E]/60 border-cyan-950/60' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-cyan-400" />
                  3-Step Local Setup Guide
                </h3>

                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs flex-shrink-0">1</span>
                    <div>
                      <div className="font-bold text-slate-200">Compile Plugin DLL</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        In your downloaded <span className="font-mono text-cyan-300">dalamud-plugin</span> directory, run:
                      </p>
                      <pre className="bg-black/60 p-2 rounded border border-cyan-950 font-mono text-[11px] text-emerald-400 mt-1 select-all">
                        dotnet build -c Release
                      </pre>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs flex-shrink-0">2</span>
                    <div>
                      <div className="font-bold text-slate-200">Add to Dalamud Dev Plugins</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        In FFXIV, type <span className="font-mono text-cyan-300">/xlplugins</span> $\rightarrow$ Settings $\rightarrow$ <strong>Experimental</strong> tab. Add the folder path to <span className="font-mono text-cyan-300">dalamud-plugin\bin\Release\net8.0-windows</span> under <strong>Dev Plugin Locations</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs flex-shrink-0">3</span>
                    <div>
                      <div className="font-bold text-slate-200">Enable and Done!</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        In the <strong>Dev Plugins</strong> tab inside <span className="font-mono text-cyan-300">/xlplugins</span>, enable <strong>Eorzea Loot Ledger Sync</strong>. Your inventory will now stream continuously and automatically to your local ledger!
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          className={`px-6 py-3 border-t flex items-center justify-between text-xs flex-shrink-0 ${
            isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'}`} />
            <span className="text-emerald-300 font-medium">
              {isConnected ? 'Live Relay Active' : 'Relay Ready • Listening for local game packets'}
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
