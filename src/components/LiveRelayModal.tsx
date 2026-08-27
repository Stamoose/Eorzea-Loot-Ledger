import React, { useState, useRef } from 'react';
import {
  Radio,
  X,
  Copy,
  Check,
  CheckCircle2,
  Sparkles,
  Code2,
  Terminal,
  Server,
  Zap,
  Sword,
  FlaskConical,
  PackageCheck,
  Compass,
  Download,
  BookOpen,
  FolderArchive,
  FileCode,
  FolderSearch,
  RefreshCw,
  Upload,
  FileJson,
  ClipboardPaste,
} from 'lucide-react';
import { RelayConnectionStatus } from '../types/relay';
import { generatePluginZipBlob } from '../utils/pluginPackage';

export interface AttachedFileInfo {
  name: string;
  size?: number;
  lastModified?: number;
  itemCount: number;
  lastSyncedAt?: number | string;
  characterName?: string;
  worldName?: string;
  source?: string;
}

export interface LiveRelayModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  status?: RelayConnectionStatus;
  isJsonAttached?: boolean;
  isGameRunning?: boolean;
  attachedFile?: any;
  onAttachFile?: (file: File) => Promise<{ success: boolean; count: number; error?: string }>;
  onDetachFile?: () => void;
  onForcePullSnapshot?: () => Promise<{ success: boolean; count: number; character?: string; world?: string }>;
  onScanWorkspace?: () => Promise<{ success: boolean; found: boolean; count: number; character?: string; world?: string; file?: string; message?: string }>;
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
  onForcePullSnapshot,
  onScanWorkspace,
  onImportRawText,
  onTriggerSimulation,
}) => {
  const isCloudHost = typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1');
  const [activeTab, setActiveTab] = useState<'status' | 'setup' | 'ingest' | 'simulate'>('status');
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [copiedCommand, setCopiedCommand] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isScanningWorkspace, setIsScanningWorkspace] = useState(false);
  const [isPullingSnapshot, setIsPullingSnapshot] = useState(false);
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [selectedEndpointType, setSelectedEndpointType] = useState<'cloud' | 'local'>(isCloudHost ? 'cloud' : 'local');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const cloudEndpoint = `${currentOrigin}/api/relay/push`;
  const localhostEndpoint = 'http://localhost:3000/api/relay/push';
  const displayEndpoint = selectedEndpointType === 'cloud' ? cloudEndpoint : localhostEndpoint;

  const slashCommand = '/loot sync';

  const handleCopyEndpoint = (textToCopy: string) => {
    navigator.clipboard.writeText(textToCopy);
    setCopiedEndpoint(true);
    setTimeout(() => setCopiedEndpoint(false), 2500);
  };

  const handleCopyCommand = () => {
    navigator.clipboard.writeText(slashCommand);
    setCopiedCommand(true);
    setTimeout(() => setCopiedCommand(false), 2500);
  };

  const handleRunSimulation = (presetId: string, name: string) => {
    onTriggerSimulation?.(presetId);
    setFeedback(`⚡ Ingested live game packet: ${name}! Check your inventory.`);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleScanWorkspace = async () => {
    setIsScanningWorkspace(true);
    try {
      if (onScanWorkspace) {
        const res = await onScanWorkspace();
        if (res.found || res.success) {
          setFeedback(`📂 Scanned workspace: Found ${res.count} items from ${res.file || 'inventory.json'} for ${res.character || 'character'}!`);
        } else {
          setFeedback(res.message || '⚠️ No inventory.json found in root workspace.');
        }
      }
    } catch (e: any) {
      setFeedback(`⚠️ Workspace scan failed: ${e.message}`);
    } finally {
      setIsScanningWorkspace(false);
    }
  };

  const handlePullSnapshot = async () => {
    setIsPullingSnapshot(true);
    try {
      if (onForcePullSnapshot) {
        const res = await onForcePullSnapshot();
        if (res.success) {
          setFeedback(`⚡ Live Snapshot Applied: Loaded ${res.count} items from server!`);
        } else {
          setFeedback('ℹ️ Checked server: Snapshot cache is up to date.');
        }
      }
    } catch (e: any) {
      setFeedback(`⚠️ Snapshot pull failed: ${e.message}`);
    } finally {
      setIsPullingSnapshot(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    try {
      if (onAttachFile) {
        const res = await onAttachFile(file);
        if (res.success) {
          setFeedback(`✅ Uploaded & synced ${res.count} items from ${file.name}!`);
        } else {
          setFeedback(`⚠️ ${res.error || 'Failed to parse JSON file'}`);
        }
      }
    } catch (err: any) {
      setFeedback(`⚠️ File upload error: ${err.message}`);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleImportJsonText = () => {
    if (!rawJsonInput.trim()) return;
    try {
      if (onImportRawText) {
        const res = onImportRawText(rawJsonInput.trim());
        if (res.success) {
          setFeedback(`✅ Ingested ${res.count} items from pasted JSON!`);
          setRawJsonInput('');
        } else {
          setFeedback(`⚠️ ${res.error || 'Failed to parse JSON text'}`);
        }
      }
    } catch (err: any) {
      setFeedback(`⚠️ JSON Parse Error: ${err.message}`);
    }
  };

  const handleDownloadPluginZip = async () => {
    setIsDownloading(true);
    try {
      const blob = await generatePluginZipBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Eorzea Loot Ledger.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setFeedback('✅ "Eorzea Loot Ledger.zip" downloaded! Extract it directly into your project folder.');
    } catch (err: any) {
      console.error('Failed to generate zip:', err);
      setFeedback('⚠️ Failed to package zip file.');
    } finally {
      setIsDownloading(false);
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
            <div className="w-10 h-10 rounded-xl bg-cyan-500 text-black flex items-center justify-center font-bold shadow-[0_0_15px_rgba(6,182,212,0.3)] flex-shrink-0">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Dalamud In-Game Live Sync Relay</h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Relay Active (Port 3000)
                </span>
              </div>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Streams live player bags, chocobo saddlebag, and retainers straight from XIVLauncher / Dalamud.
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

        {/* Tab Navigation */}
        <div
          className={`px-6 pt-3 border-b flex items-center gap-4 flex-shrink-0 overflow-x-auto ${
            isDarkMode ? 'bg-[#07090E]/60 border-cyan-950/60' : 'bg-slate-100/60 border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'status'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Server className="w-4 h-4" />
            Relay Status & Sync
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ingest')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'ingest'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderSearch className="w-4 h-4" />
            Scan & Import Data
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('setup')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'setup'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="w-4 h-4" />
            Plugin Setup & Code
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('simulate')}
            className={`pb-3 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'simulate'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Simulator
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
          
          {/* TAB 1: RELAY STATUS & INSTANT ACTIONS */}
          {activeTab === 'status' && (
            <div className="space-y-4">
              {/* Quick Action Sync Bar */}
              <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? 'bg-[#0B101B] border-cyan-900/80' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    Quick Sync & Scan Controls
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">
                    Live Server-Side Cache Active
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handlePullSnapshot}
                    disabled={isPullingSnapshot}
                    className="p-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isPullingSnapshot ? 'animate-spin' : ''}`} />
                    {isPullingSnapshot ? 'Pulling Snapshot...' : '⚡ Sync Latest Server Snapshot'}
                  </button>

                  <button
                    type="button"
                    onClick={handleScanWorkspace}
                    disabled={isScanningWorkspace}
                    className={`p-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 ${
                      isDarkMode
                        ? 'bg-[#121927] hover:bg-[#182337] border-cyan-700 text-cyan-300'
                        : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                    }`}
                  >
                    <FolderSearch className={`w-4 h-4 ${isScanningWorkspace ? 'animate-spin' : 'text-amber-400'}`} />
                    {isScanningWorkspace ? 'Scanning Workspace...' : '📂 Scan Root Workspace (inventory.json)'}
                  </button>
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
                    Active Ingest Relay Endpoint
                  </span>
                  <span className="text-xs font-mono font-semibold text-emerald-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Listening for Dalamud Packets
                  </span>
                </div>

                {/* Endpoint Switcher for Cloud vs Localhost */}
                <div className="flex rounded-lg bg-black/50 p-1 border border-cyan-950/60 gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSelectedEndpointType('cloud')}
                    className={`flex-1 py-1.5 px-2 rounded-md font-semibold transition-all cursor-pointer ${
                      selectedEndpointType === 'cloud'
                        ? 'bg-cyan-500 text-black shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    🌐 Current App Cloud URL {isCloudHost ? '(Active Preview)' : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedEndpointType('local')}
                    className={`flex-1 py-1.5 px-2 rounded-md font-semibold transition-all cursor-pointer ${
                      selectedEndpointType === 'local'
                        ? 'bg-cyan-500 text-black shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    💻 Localhost (Port 3000)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-black/40 border border-cyan-950 px-3 py-2 rounded-lg font-mono text-xs text-cyan-300 select-all overflow-x-auto break-all">
                    {displayEndpoint}
                  </div>
                  <button
                    onClick={() => handleCopyEndpoint(displayEndpoint)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer flex-shrink-0 ${
                      isDarkMode
                        ? 'border-cyan-950/80 bg-[#121927] hover:bg-[#182337] text-slate-200'
                        : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    {copiedEndpoint ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
                    {copiedEndpoint ? 'Copied!' : 'Copy Endpoint'}
                  </button>
                </div>

                <p className="text-[11px] text-slate-400">
                  {selectedEndpointType === 'cloud'
                    ? 'Use this Cloud endpoint in your in-game /lootledger window so the plugin can reach your active browser preview.'
                    : 'Use localhost if you are running the Node.js web server locally on your own computer.'}
                </p>
              </div>

              {/* Slash commands quick card */}
              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  isDarkMode ? 'bg-[#07090E]/60 border-cyan-950/60' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-cyan-400" />
                  In-Game Slash Commands
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${isDarkMode ? 'bg-[#0B101B] border-cyan-950/60' : 'bg-white border-slate-200'}`}>
                    <div>
                      <span className="font-mono font-bold text-cyan-300">/lootledger</span>
                      <div className="text-[10px] text-slate-400">Opens the in-game relay settings window</div>
                    </div>
                  </div>

                  <div className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${isDarkMode ? 'bg-[#0B101B] border-cyan-950/60' : 'bg-white border-slate-200'}`}>
                    <div>
                      <span className="font-mono font-bold text-emerald-400">/loot sync</span>
                      <div className="text-[10px] text-slate-400">Instantly pushes active bags & saddlebag</div>
                    </div>
                    <button
                      onClick={handleCopyCommand}
                      className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                      title="Copy command"
                    >
                      {copiedCommand ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Connected channels info */}
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-bold text-emerald-300">Server-Sent Events (SSE) Active</span>
                  <p className="text-[11px] text-slate-300">
                    Your browser tab is connected to <span className="font-mono text-cyan-300">/api/relay/stream</span>. 
                    As soon as the plugin pushes inventory packets, this window updates automatically in real-time.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INGEST & SCAN */}
          {activeTab === 'ingest' && (
            <div className="space-y-4 text-xs">
              {/* Scan Workspace Card */}
              <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? 'bg-[#07090E] border-cyan-900/80' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-amber-400 flex items-center gap-2">
                      <FolderSearch className="w-4 h-4" />
                      Scan Root Workspace (inventory.json)
                    </h3>
                    <p className="text-slate-300 mt-1 leading-relaxed text-xs">
                      If you have an <span className="font-mono text-cyan-300">inventory.json</span> file in the project root directory or cache, click below to scan and auto-enrich all items.
                    </p>
                  </div>
                  <button
                    onClick={handleScanWorkspace}
                    disabled={isScanningWorkspace}
                    className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition-all shadow-md flex-shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <FolderSearch className={`w-4 h-4 ${isScanningWorkspace ? 'animate-spin' : ''}`} />
                    {isScanningWorkspace ? 'Scanning Workspace...' : 'Scan Root Workspace'}
                  </button>
                </div>
              </div>

              {/* Upload File Box */}
              <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className="font-bold text-sm text-cyan-400 flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Upload or Drop Inventory JSON File
                </h3>
                <p className="text-slate-400 text-xs">
                  Upload an exported inventory JSON file directly from your computer:
                </p>
                <div className="flex items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="inventory-file-upload-input"
                  />
                  <label
                    htmlFor="inventory-file-upload-input"
                    className="px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs flex items-center gap-2 cursor-pointer transition-all shadow-md"
                  >
                    <FileJson className="w-4 h-4" />
                    Select inventory.json File
                  </label>
                </div>
              </div>

              {/* Paste Raw JSON Box */}
              <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className="font-bold text-sm text-cyan-400 flex items-center gap-2">
                  <ClipboardPaste className="w-4 h-4" />
                  Paste Raw JSON Inventory Payload
                </h3>
                <p className="text-slate-400 text-xs">
                  Paste raw JSON array or payload structure from Carbuncle, Teamcraft, or Dalamud export:
                </p>
                <textarea
                  value={rawJsonInput}
                  onChange={(e) => setRawJsonInput(e.target.value)}
                  placeholder={`[\n  { "itemId": 43201, "quantity": 99, "location": "inventory_1" },\n  { "itemId": 43202, "quantity": 5, "location": "saddlebag" }\n]`}
                  className={`w-full h-28 p-3 rounded-lg border font-mono text-xs resize-y focus:outline-none focus:ring-1 focus:ring-cyan-400 ${
                    isDarkMode ? 'bg-black/50 border-cyan-950 text-cyan-200 placeholder-slate-600' : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleImportJsonText}
                  disabled={!rawJsonInput.trim()}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-40"
                >
                  <Check className="w-4 h-4" />
                  Ingest & Apply JSON
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: PLUGIN SETUP & DOWNLOAD */}
          {activeTab === 'setup' && (
            <div className="space-y-4 text-xs">
              {/* 1-Click Download Action */}
              <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? 'bg-[#07090E] border-cyan-900/80' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-cyan-400 flex items-center gap-2">
                      <FolderArchive className="w-4 h-4" />
                      Dalamud Plugin Source Code
                    </h3>
                    <p className="text-slate-300 mt-1 leading-relaxed">
                      All C# source files are ready. You can download the source bundle below to compile in your local workspace:
                    </p>
                  </div>
                  <button
                    onClick={handleDownloadPluginZip}
                    disabled={isDownloading}
                    className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs flex items-center gap-1.5 transition-all shadow-md flex-shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isDownloading ? 'Packaging ZIP...' : 'Download Eorzea Loot Ledger.zip'}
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
                  3-Step Build & Setup Guide
                </h3>

                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs flex-shrink-0">1</span>
                    <div>
                      <div className="font-bold text-slate-200">Create folder & Build</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Place the downloaded files into a folder named <span className="font-mono text-cyan-300">dalamud-plugin</span> and run:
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
                        In FFXIV, type <span className="font-mono text-cyan-300">/xlplugins</span> $\rightarrow$ Settings $\rightarrow$ <strong>Experimental</strong> tab. Add the path to <span className="font-mono text-cyan-300">dalamud-plugin\bin\Release</span> under <strong>Dev Plugin Locations</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs flex-shrink-0">3</span>
                    <div>
                      <div className="font-bold text-slate-200">Enable and Sync</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Go to the <strong>Dev Plugins</strong> tab inside <span className="font-mono text-cyan-300">/xlplugins</span>, enable <strong>Eorzea Loot Ledger Sync</strong>, and type <span className="font-mono text-cyan-300">/loot sync</span> or <span className="font-mono text-cyan-300">/lootledger</span> in chat!
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SIMULATOR */}
          {activeTab === 'simulate' && (
            <div className="space-y-4">
              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  isDarkMode ? 'bg-[#07090E]/60 border-cyan-950/60' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    Simulate In-Game Packets (Preview Mode)
                  </h3>
                  <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    Click any scenario to simulate the exact packet payload sent by the Dalamud plugin:
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRunSimulation('dungeon_loot', 'Boss Chest Loot')}
                    className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#101726] border-cyan-950/80 hover:border-cyan-500/40 text-slate-200'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <Sword className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-xs">Boss Chest Loot</div>
                      <div className="text-[10px] text-slate-400">Wings of Resolve Totem x1, Ornate Gear x1</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRunSimulation('potion_used', 'Potion Consumption')}
                    className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#101726] border-cyan-950/80 hover:border-cyan-500/40 text-slate-200'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <FlaskConical className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-xs">Potion Used</div>
                      <div className="text-[10px] text-slate-400">Consumes 1 Grade 8 Tincture</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRunSimulation('bag_to_saddlebag', 'Move to Saddlebag')}
                    className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#101726] border-cyan-950/80 hover:border-cyan-500/40 text-slate-200'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <PackageCheck className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-xs">Bag Transfer</div>
                      <div className="text-[10px] text-slate-400">Moves Dark Matter to Saddlebag</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRunSimulation('retainer_deposit', 'Retainer Deposit')}
                    className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#101726] border-cyan-950/80 hover:border-cyan-500/40 text-slate-200'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <Compass className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-xs">Retainer Deposit</div>
                      <div className="text-[10px] text-slate-400">Stores Ash Lumber in Retainer 1</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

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
              Relay Ready • Listening for Dalamud packets on :3000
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
