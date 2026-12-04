import React, { useState } from 'react';
import {
  X,
  Search,
  RefreshCw,
  UserCheck,
  CheckCircle2,
  Compass,
  Link,
  Globe,
} from 'lucide-react';
import { LodestoneCharacter } from '../types/ffxiv';
import { apiFetch } from '../services/apiConfig';
import { formatJobName, resolveJobRole } from '../utils/jobHelper';
import { ThemedSelect } from './ThemedSelect';
import type { AppTabId } from './SideNav';
import { getTabModalGlowPreset } from '../utils/modalThemeGlow';

interface LodestoneSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCharacter: LodestoneCharacter;
  onSelectCharacter: (char: LodestoneCharacter) => void;
  activeSectionTab?: AppTabId;
  isDarkMode: boolean;
}

const WORLD_DATA_CENTER_GROUPS: ReadonlyArray<{ label: string; worlds: readonly string[] }> = [
  {
    label: 'NA — Aether',
    worlds: ['Adamantoise', 'Cactuar', 'Faerie', 'Gilgamesh', 'Jenova', 'Midgardsormr', 'Sargatanas', 'Siren'],
  },
  {
    label: 'NA — Crystal',
    worlds: ['Balmung', 'Brynhildr', 'Coeurl', 'Diabolos', 'Goblin', 'Malboro', 'Mateus', 'Zalera'],
  },
  {
    label: 'NA — Dynamis',
    worlds: ['Cuchulainn', 'Golem', 'Halicarnassus', 'Kraken', 'Maduin', 'Marilith', 'Rafflesia', 'Seraph'],
  },
  {
    label: 'NA — Primal',
    worlds: ['Behemoth', 'Excalibur', 'Exodus', 'Famfrit', 'Hyperion', 'Lamia', 'Leviathan', 'Ultros'],
  },
  {
    label: 'EU — Chaos',
    worlds: ['Cerberus', 'Louisoix', 'Moogle', 'Omega', 'Phantom', 'Ragnarok', 'Sagittarius', 'Spriggan'],
  },
  {
    label: 'EU — Light',
    worlds: ['Alpha', 'Lich', 'Odin', 'Phoenix', 'Raiden', 'Shiva', 'Twintania', 'Zodiark'],
  },
  {
    label: 'JP — Elemental',
    worlds: ['Aegis', 'Atomos', 'Carbuncle', 'Garuda', 'Gungnir', 'Kujata', 'Tonberry', 'Typhon'],
  },
  {
    label: 'JP — Gaia',
    worlds: ['Alexander', 'Bahamut', 'Durandal', 'Fenrir', 'Ifrit', 'Ridill', 'Tiamat', 'Ultima'],
  },
  {
    label: 'JP — Mana',
    worlds: ['Anima', 'Asura', 'Chocobo', 'Hades', 'Ixion', 'Masamune', 'Pandaemonium', 'Titan'],
  },
  {
    label: 'JP — Meteor',
    worlds: ['Belias', 'Mandragora', 'Ramuh', 'Shinryu', 'Unicorn', 'Valefor', 'Yojimbo', 'Zeromus'],
  },
  {
    label: 'OCE — Materia',
    worlds: ['Bismarck', 'Ravana', 'Sephirot', 'Sophia', 'Zurvan'],
  },
];

export const LodestoneSyncModal: React.FC<LodestoneSyncModalProps> = ({
  isOpen,
  onClose,
  currentCharacter,
  onSelectCharacter,
  activeSectionTab,
  isDarkMode,
}) => {
  const [searchName, setSearchName] = useState('');
  const [selectedServer, setSelectedServer] = useState('');
  const [lodestoneIdOrUrl, setLodestoneIdOrUrl] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isDirectSyncing, setIsDirectSyncing] = useState(false);
  const [searchResults, setSearchResults] = useState<LodestoneCharacter[]>([]);
  const [searchStatus, setSearchStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  if (!isOpen) return null;

  // Search Lodestone by Character Name & Server
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchName.trim()) return;

    setIsSearching(true);
    setSearchStatus(null);
    setSearchResults([]);

    try {
      let data: any = null;
      try {
        const res = await apiFetch(
          `/api/character/search?name=${encodeURIComponent(searchName.trim())}&server=${encodeURIComponent(
            selectedServer.trim()
          )}`
        );
        if (res.ok) {
          data = await res.json();
        }
      } catch {}

      // If local server didn't return results, try direct XIVAPI
      if (!data || !data.Results || data.Results.length === 0) {
        try {
          const directXiv = await fetch(
            `https://xivapi.com/character/search?name=${encodeURIComponent(searchName.trim())}&server=${encodeURIComponent(
              selectedServer.trim()
            )}&limit=10`
          );
          if (directXiv.ok) {
            data = await directXiv.json();
          }
        } catch {}
      }

      if (data && data.Results && data.Results.length > 0) {
        const mapped: LodestoneCharacter[] = data.Results.map((r: any) => {
          const fc = r.FreeCompanyName || r.FreeCompany || '';
          const rawTitle = r.Title?.Name || '';
          const cleanTitle =
            rawTitle && fc && rawTitle.trim().toLowerCase() === fc.trim().toLowerCase()
              ? ''
              : rawTitle;
          return {
            id: String(r.ID),
            name: r.Name,
            server: r.Server || selectedServer.trim(),
            datacenter: r.DC || '',
            avatar: r.Avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(r.Name)}`,
            portrait: r.Portrait || r.Avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(r.Name)}`,
            title: cleanTitle,
            freeCompany: fc,
            companyTag: fc,
            grandCompany: r.GrandCompanyName || '',
            activeJob: r.ActiveJob || { name: '', level: 0, role: 'melee' },
            lastSynced: new Date().toISOString(),
          };
        });
        setSearchResults(mapped);
        setSearchStatus({
          type: 'success',
          message: `Found ${mapped.length} character match(es) from official Lodestone!`,
        });
      } else {
        setSearchStatus({
          type: 'error',
          message: `No exact Lodestone match found for "${searchName.trim()}"${selectedServer.trim() ? ` on ${selectedServer.trim()}` : ''}. Try entering your Lodestone URL or Character ID below!`,
        });
      }
    } catch (err: any) {
      setSearchStatus({
        type: 'error',
        message: 'Could not connect to Lodestone search. You can also paste your Lodestone ID or custom photo URL directly.',
      });
    } finally {
      setIsSearching(false);
    }
  };

  // Direct ID / URL Sync from Lodestone
  const handleDirectIdSync = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = lodestoneIdOrUrl.trim();
    if (!input) return;

    // Extract numerical ID from URL like https://na.finalfantasyxiv.com/lodestone/character/48192304/
    const idMatch = input.match(/character\/(\d+)/i) || input.match(/^(\d+)$/);
    const charId = idMatch ? idMatch[1] : input.replace(/\D/g, '');

    if (!charId) {
      setSearchStatus({
        type: 'error',
        message: 'Please provide a valid numeric Lodestone Character ID or profile URL.',
      });
      return;
    }

    setIsDirectSyncing(true);
    setSearchStatus(null);

    try {
      let char: any = null;
      try {
        const res = await apiFetch(`/api/character/${charId}`);
        if (res.ok) {
          const data = await res.json();
          char = data.Character;
        }
      } catch {}

      if (!char) {
        try {
          const directRes = await fetch(`https://xivapi.com/character/${charId}`);
          if (directRes.ok) {
            const data = await directRes.json();
            char = data.Character;
          }
        } catch {}
      }

      if (char) {
        const normName = String(char.Name || searchName.trim()).trim().toLowerCase();
        const normServer = String(char.Server || selectedServer.trim()).trim().toLowerCase();
        const curName = String(currentCharacter.name || '').trim().toLowerCase();
        const curServer = String(currentCharacter.server || '').trim().toLowerCase();
        const isSameChar = Boolean(
          (currentCharacter.id && String(currentCharacter.id) === String(char.ID || charId)) ||
          (curName && normName && curName === normName && (!curServer || !normServer || curServer === normServer))
        );
        const existingGearCount = Object.keys(currentCharacter.equippedGear || {}).length;
        const incomingGear = char.EquippedGear || {};
        const incomingGearCount = Object.keys(incomingGear).length;
        const preserveExistingGear = isSameChar && existingGearCount > 0;
        const syncedGear = preserveExistingGear
          ? currentCharacter.equippedGear!
          : (incomingGearCount > 0 ? incomingGear : (isSameChar ? currentCharacter.equippedGear : {}) || {});
        const syncedRawEquipped = preserveExistingGear
          ? (currentCharacter.rawEquipped ?? char.RawEquipped)
          : (char.RawEquipped ?? (isSameChar ? currentCharacter.rawEquipped : undefined));
        const gearSlotCount = Object.keys(syncedGear).length;

        const rawJobName = char.ActiveClassJob?.UnlockedState?.Name || char.ActiveClassJob?.Name || '';
        const cleanJobName = rawJobName ? formatJobName(rawJobName) : '';
        const incomingJobLevel = Number(char.ActiveClassJob?.Level) || 0;
        const preserveExistingJob = Boolean(
          isSameChar &&
          currentCharacter.activeJob?.name &&
          currentCharacter.activeJob.name !== 'Adventurer' &&
          (existingGearCount > 0 || !cleanJobName)
        );
        const resolvedJobName = preserveExistingJob
          ? currentCharacter.activeJob.name
          : (cleanJobName || currentCharacter.activeJob?.name || '');
        const resolvedJobLevel = preserveExistingJob
          ? (currentCharacter.activeJob.level || incomingJobLevel)
          : (incomingJobLevel || (isSameChar ? currentCharacter.activeJob?.level || 0 : 0));

        const fcName = char.FreeCompanyName || (isSameChar ? currentCharacter.freeCompany : '') || '';
        const rawTitleName = char.Title?.Name || (isSameChar ? currentCharacter.title : '') || '';
        const safeTitleName =
          rawTitleName && fcName && rawTitleName.trim().toLowerCase() === fcName.trim().toLowerCase()
            ? ''
            : rawTitleName;

        const syncedChar: LodestoneCharacter = {
          ...(isSameChar ? currentCharacter : {}),
          id: String(char.ID || charId),
          name: char.Name || searchName.trim(),
          server: char.Server || selectedServer.trim(),
          datacenter: char.DC || (isSameChar ? currentCharacter.datacenter : '') || '',
          avatar: char.Avatar || (isSameChar ? currentCharacter.avatar : '') || '',
          portrait: char.Portrait || char.Avatar || (isSameChar ? currentCharacter.portrait : '') || '',
          title: safeTitleName,
          freeCompany: fcName,
          companyTag: fcName,
          grandCompany: char.GrandCompanyName || (isSameChar ? currentCharacter.grandCompany : '') || '',
          activeJob: {
            name: resolvedJobName,
            level: resolvedJobLevel,
            role: resolveJobRole(resolvedJobName || 'Adventurer', isSameChar ? currentCharacter.activeJob?.role : undefined),
          },
          equippedGear: syncedGear,
          rawEquipped: syncedRawEquipped,
          lastSynced: new Date().toISOString(),
        };

        onSelectCharacter(syncedChar);
        setSearchStatus({
          type: 'success',
          message: gearSlotCount > 0
            ? `Successfully updated ${syncedChar.name} (${syncedChar.freeCompany || syncedChar.server || 'Lodestone'}) profile while preserving ${gearSlotCount} equipped gear slots!`
            : `Successfully synced ${syncedChar.name} (${syncedChar.freeCompany || syncedChar.server || 'Lodestone'}) from Lodestone!`,
        });
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        throw new Error('Character not found');
      }
    } catch (err: any) {
      setSearchStatus({
        type: 'error',
        message: `Could not fetch Lodestone ID ${charId}. Please check the ID or profile privacy settings.`,
      });
    } finally {
      setIsDirectSyncing(false);
    }
  };

  const handleApplyCharacter = async (char: LodestoneCharacter) => {
    setIsDirectSyncing(true);
    try {
      const res = await apiFetch(`/api/character/${char.id}`);
      if (res.ok) {
        const data = await res.json();
        const detail = data?.Character;
        if (detail) {
          const normName = String(detail.Name || char.name || '').trim().toLowerCase();
          const normServer = String(detail.Server || char.server || '').trim().toLowerCase();
          const curName = String(currentCharacter.name || '').trim().toLowerCase();
          const curServer = String(currentCharacter.server || '').trim().toLowerCase();
          const isSameAsActive = Boolean(
            (currentCharacter.id && String(currentCharacter.id) === String(detail.ID || char.id)) ||
            (curName && normName && curName === normName && (!curServer || !normServer || curServer === normServer))
          );
          const existingGear = isSameAsActive ? currentCharacter.equippedGear : char.equippedGear;
          const existingRaw = isSameAsActive ? currentCharacter.rawEquipped : char.rawEquipped;
          const hasExistingGear = Object.keys(existingGear || {}).length > 0;
          const detailGear = detail.EquippedGear || {};
          const hasDetailGear = Object.keys(detailGear).length > 0;

          const detailJobName = detail.ActiveClassJob?.UnlockedState?.Name || detail.ActiveClassJob?.Name || char.activeJob?.name || '';
          const formattedJob = detailJobName ? formatJobName(detailJobName) : '';
          const preserveActiveJob = Boolean(
            isSameAsActive &&
            currentCharacter.activeJob?.name &&
            currentCharacter.activeJob.name !== 'Adventurer' &&
            (hasExistingGear || !formattedJob)
          );
          const resolvedJobName = preserveActiveJob ? currentCharacter.activeJob.name : (formattedJob || char.activeJob?.name || '');
          const resolvedJobLevel = preserveActiveJob
            ? (currentCharacter.activeJob.level || Number(detail.ActiveClassJob?.Level) || char.activeJob?.level || 0)
            : (Number(detail.ActiveClassJob?.Level) || char.activeJob?.level || 0);

          const detailFcName = detail.FreeCompanyName ?? char.freeCompany ?? (isSameAsActive ? currentCharacter.freeCompany : '') ?? '';
          const candidateTitle = detail.Title?.Name ?? char.title ?? (isSameAsActive ? currentCharacter.title : '') ?? '';
          const safeDetailTitle =
            candidateTitle && detailFcName && candidateTitle.trim().toLowerCase() === detailFcName.trim().toLowerCase()
              ? ''
              : candidateTitle;
          onSelectCharacter({
            ...(isSameAsActive ? currentCharacter : {}),
            ...char,
            id: String(detail.ID || char.id),
            name: detail.Name || char.name,
            server: detail.Server || char.server,
            datacenter: detail.DC || char.datacenter,
            avatar: detail.Avatar || char.avatar,
            portrait: detail.Portrait || detail.Avatar || char.portrait,
            title: safeDetailTitle,
            freeCompany: detailFcName,
            companyTag: detail.FreeCompanyName ?? char.companyTag ?? '',
            grandCompany: detail.GrandCompanyName ?? char.grandCompany ?? (isSameAsActive ? currentCharacter.grandCompany : '') ?? '',
            activeJob: {
              name: resolvedJobName,
              level: resolvedJobLevel,
              role: resolveJobRole(resolvedJobName || 'Adventurer', isSameAsActive ? currentCharacter.activeJob?.role : char.activeJob?.role),
            },
            equippedGear: hasExistingGear ? (existingGear || {}) : (hasDetailGear ? detailGear : (char.equippedGear || {})),
            rawEquipped: hasExistingGear ? (existingRaw ?? detail.RawEquipped) : (detail.RawEquipped ?? char.rawEquipped ?? undefined),
            lastSynced: new Date().toISOString(),
          });
          onClose();
          return;
        }
      }
    } catch {}
    setIsDirectSyncing(false);
    const sameFallback = Boolean(
      currentCharacter.id && String(currentCharacter.id) === String(char.id)
    );
    const existingFallbackGear = sameFallback && Object.keys(currentCharacter.equippedGear || {}).length > 0
      ? currentCharacter.equippedGear
      : char.equippedGear;
    onSelectCharacter({
      ...(sameFallback ? currentCharacter : {}),
      ...char,
      equippedGear: existingFallbackGear || {},
      lastSynced: new Date().toISOString(),
    });
    onClose();
  };

  const modalGlow = getTabModalGlowPreset(activeSectionTab);

  return (
    <div
      id="lodestone-sync-modal"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <div className="relative w-full max-w-2xl pointer-events-none">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-10 sm:-inset-12 rounded-[44px] blur-3xl opacity-85 ${modalGlow.radialBgClass}`}
        />
        <div
          className={`pointer-events-auto relative z-10 w-full rounded-2xl border overflow-hidden transition-all duration-300 max-h-[90vh] flex flex-col app-no-drag ${
            isDarkMode
              ? `bg-[#0B101B]/95 backdrop-blur-2xl text-slate-100 ${modalGlow.cardBorderClass} ${modalGlow.cardShadowClass}`
              : `bg-white text-slate-900 ${modalGlow.lightBorderClass} ${modalGlow.lightShadowClass}`
          }`}
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          {/* Modal Header */}
          <div
            className={`flex items-center justify-between px-6 py-4 border-b ${
              isDarkMode ? `${modalGlow.headerBgClass} ${modalGlow.headerBorderClass}` : 'border-slate-100 bg-slate-50'
            }`}
          >
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
              isDarkMode ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'bg-amber-500/10 border border-amber-500/30 text-amber-600'
            }`}>
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Lodestone Character Sync & Photo</h2>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Link your official FFXIV character to pull your live avatar photo directly from Lodestone
              </p>
            </div>
          </div>
          <button
            id="close-lodestone-modal-btn"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDarkMode ? 'hover:bg-[#121927] text-slate-400 hover:text-slate-100' : 'hover:bg-slate-200 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Active Synced Character Banner */}
          {currentCharacter?.name?.trim() ? (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                isDarkMode
                  ? 'bg-[#07090E] border-cyan-950/80'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative flex-shrink-0">
                  <img
                    src={currentCharacter.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(currentCharacter.name)}`}
                    alt={currentCharacter.name}
                    className="w-14 h-14 rounded-xl object-cover border-2 border-cyan-500/50 shadow-md bg-[#07090E]"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(currentCharacter.name)}`;
                    }}
                  />
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#07090E] flex items-center justify-center">
                    <UserCheck className="w-2.5 h-2.5 text-white" />
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                      Current Profile
                    </span>
                    {currentCharacter.id ? (
                      <span className="text-xs font-mono truncate text-slate-400">
                        ID: {currentCharacter.id}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-bold text-sm sm:text-base mt-0.5 truncate text-slate-100">{currentCharacter.name}</h3>
                  <p className={`text-xs truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    {currentCharacter.server || 'Lodestone'}
                    {currentCharacter.datacenter ? ` (${currentCharacter.datacenter})` : ''}
                    {currentCharacter.activeJob?.name ? ` • ${currentCharacter.activeJob.level > 0 ? `Lv${currentCharacter.activeJob.level} ` : ''}${formatJobName(currentCharacter.activeJob.name)}` : ''}
                  </p>
                </div>
              </div>

              {currentCharacter.lastSynced ? (
                <div className="text-right hidden sm:block text-xs flex-shrink-0">
                  <span className="text-slate-400">Last Synced:</span>
                  <div className={`font-mono text-[11px] font-semibold ${isDarkMode ? 'text-cyan-400' : 'text-amber-600'}`}>
                    {new Date(currentCharacter.lastSynced).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div
              className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                isDarkMode
                  ? 'bg-[#07090E] border-cyan-950/80 text-slate-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <Compass className="w-5 h-5 text-cyan-400 flex-shrink-0" />
              <div className="text-xs">
                <strong className={isDarkMode ? 'text-slate-100' : 'text-slate-900'}>No Character Synced Yet</strong>
                <p className="text-slate-400 mt-0.5">Search by name and world below, paste a Lodestone URL/ID, or connect the Dalamud plugin in-game.</p>
              </div>
            </div>
          )}

          {/* Status Message */}
          {searchStatus && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                searchStatus.type === 'success'
                  ? isDarkMode
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : isDarkMode
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{searchStatus.message}</span>
            </div>
          )}

          {/* Primary Method 1: Search Lodestone by Name & Server */}
          <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50/70 border-slate-200'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-cyan-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100">Method 1: Search Lodestone by Character & World</h4>
              </div>
              <span className="text-[10px] text-emerald-400 font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                Pulls Live Photo
              </span>
            </div>

            <form onSubmit={handleSearch} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className={`block text-[11px] font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Character First & Last Name
                  </label>
                  <div className="relative">
                    <input
                      id="lodestone-char-name-input"
                      type="text"
                      value={searchName}
                      onChange={(e) => setSearchName(e.target.value)}
                      placeholder="e.g., Y'shtola Rhul"
                      className={`w-full pl-9 pr-3 py-2 text-sm rounded-lg border outline-none transition-all ${
                        isDarkMode
                          ? 'bg-[#0B101B] border-cyan-950/80 focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.25)] text-slate-100 placeholder-slate-500'
                          : 'bg-white border-slate-300 focus:border-amber-500 text-slate-900 placeholder-slate-400'
                      }`}
                    />
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="lodestone-server-input"
                    className={`block text-[11px] font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}
                  >
                    World / Home Server
                  </label>
                  <ThemedSelect
                    id="lodestone-server-input"
                    ariaLabel="World / Home Server"
                    accentColor="blue"
                    value={selectedServer}
                    onChange={setSelectedServer}
                    className="w-full"
                    triggerClassName="py-2 text-sm rounded-lg"
                    options={[{ value: '', label: 'Any World / All Servers' }]}
                    groups={WORLD_DATA_CENTER_GROUPS.map((group) => ({
                      label: group.label,
                      tone: group.label.startsWith('NA')
                        ? 'blue'
                        : group.label.startsWith('EU')
                        ? 'indigo'
                        : 'teal',
                      options: group.worlds.map((w) => ({ value: w, label: w })),
                    }))}
                  />
                </div>
              </div>

              <button
                id="search-lodestone-submit-btn"
                type="submit"
                disabled={isSearching || !searchName.trim()}
                className={`w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl disabled:opacity-50 text-xs font-bold shadow-lg transition-all ${
                  isDarkMode
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                    : 'bg-amber-600 hover:bg-amber-500 text-white'
                }`}
              >
                {isSearching ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Searching Official Lodestone & Fetching Photos...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Find Character & Pull Official Lodestone Photo</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="space-y-2 animate-fade-in">
              <h4 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                Lodestone Search Results ({searchResults.length})
              </h4>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {searchResults.map((char) => (
                  <div
                    key={char.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                      isDarkMode
                        ? 'bg-[#07090E] border-cyan-950/80 hover:border-cyan-500/50'
                        : 'bg-slate-50 border-slate-200 hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={char.avatar}
                        alt={char.name}
                        className="w-11 h-11 rounded-xl object-cover border border-cyan-500/50 shadow-sm flex-shrink-0 bg-[#07090E]"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate text-slate-100">{char.name}</div>
                        <div className={`text-xs truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                          {char.server} ({char.datacenter}) • ID: {char.id}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleApplyCharacter(char)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex-shrink-0 transition-colors ${
                        isDarkMode
                          ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                          : 'bg-amber-600 hover:bg-amber-500 text-white'
                      }`}
                    >
                      Use This Character & Photo
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Method 2: Direct Lodestone Profile URL or Numeric ID */}
          <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50/70 border-slate-200'}`}>
            <div className="flex items-center gap-2">
              <Link className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100">Method 2: Link by Lodestone Profile URL or ID</h4>
            </div>
            <form onSubmit={handleDirectIdSync} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={lodestoneIdOrUrl}
                onChange={(e) => setLodestoneIdOrUrl(e.target.value)}
                placeholder="https://na.finalfantasyxiv.com/lodestone/character/48192304/ or ID"
                className={`flex-1 px-3 py-2 text-xs font-mono rounded-lg border outline-none transition-all ${
                  isDarkMode
                    ? 'bg-[#0B101B] border-cyan-950/80 focus:border-cyan-400 text-slate-100 placeholder-slate-500'
                    : 'bg-white border-slate-300 focus:border-sky-500 text-slate-900 placeholder-slate-400'
                }`}
              />
              <button
                type="submit"
                disabled={isDirectSyncing || !lodestoneIdOrUrl.trim()}
                className={`px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50 flex items-center justify-center gap-1.5 transition-colors ${
                  isDarkMode
                    ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
              >
                {isDirectSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Link className="w-3.5 h-3.5" />
                )}
                <span>Sync by URL / ID</span>
              </button>
            </form>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className={`px-6 py-3 border-t flex items-center justify-between text-xs ${
            isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/90 text-slate-400' : 'border-slate-100 bg-slate-50 text-slate-500'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
            Direct Official Lodestone Live Scraper Connected
          </span>
          <button
            onClick={onClose}
            className={`px-3 py-1 rounded-lg border transition-colors ${
              isDarkMode
                ? 'border-cyan-950/80 hover:bg-[#121927] text-slate-200'
                : 'border-slate-200 hover:bg-slate-100 text-slate-700'
            }`}
          >
            Close
          </button>
        </div>
        </div>
      </div>
    </div>
  );
};
