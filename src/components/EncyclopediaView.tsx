import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  BookOpen,
  Plus,
  Sparkles,
  Award,
  Hammer,
  Shield,
  Coins,
  MapPin,
  ExternalLink,
  Tag,
  CheckCircle2,
  Globe,
  Loader2,
} from 'lucide-react';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { FFXIVItem, StorageLocation } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { searchFFXIVItemsOnline } from '../services/ffxivApiService';

interface EncyclopediaViewProps {
  onSelectItem: (item: FFXIVItem) => void;
  isDarkMode: boolean;
}

const CATEGORIES = [
  'All Categories',
  'Raid Totem & Token',
  'Relic Weapon Material',
  'Crafting Material',
  'Custom Delivery & Quest',
  'Currency & Scrip',
  'Miscellany & Salvage',
  'Gear & Glamour',
];

const EXPANSIONS = ['All Expansions', 'Dawntrail', 'Endwalker', 'Shadowbringers', 'Stormblood', 'Heavensward', 'A Realm Reborn'];

export const EncyclopediaView: React.FC<EncyclopediaViewProps> = ({
  onSelectItem,
  isDarkMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedExpansion, setSelectedExpansion] = useState('All Expansions');
  const [onlineResults, setOnlineResults] = useState<FFXIVItem[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  // Debounced online search across all 40,000+ FFXIV items via XIVAPI & GarlandTools
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    setIsSearchingOnline(true);
    const timeout = setTimeout(async () => {
      try {
        const results = await searchFFXIVItemsOnline(trimmed);
        setOnlineResults(results);
      } catch (err) {
        console.warn('Online item search failed:', err);
      } finally {
        setIsSearchingOnline(false);
      }
    }, 280);

    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const filteredItems = useMemo(() => {
    // When a search query is active and online results exist, combine local + online items
    const baseItems = searchQuery.trim().length >= 2 && onlineResults.length > 0
      ? onlineResults
      : FFXIV_DATABASE;

    return baseItems.filter((item) => {
      if (selectedCategory !== 'All Categories' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedExpansion !== 'All Expansions' && item.utility.expansion !== selectedExpansion) {
        return false;
      }
      if (searchQuery.trim() && baseItems === FFXIV_DATABASE) {
        const q = searchQuery.toLowerCase();
        const matchName = item.name.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchVerdict = item.utility.verdictReason.toLowerCase().includes(q);
        const matchQuests = item.utility.quests?.some((qst) => qst.questName.toLowerCase().includes(q));
        const matchRecipes = item.utility.crafting?.some((cr) => cr.recipeName.toLowerCase().includes(q));
        return matchName || matchDesc || matchVerdict || matchQuests || matchRecipes;
      }
      return true;
    });
  }, [searchQuery, selectedCategory, selectedExpansion, onlineResults]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div
        className={`p-6 rounded-2xl border relative overflow-hidden shadow-md ${
          isDarkMode
            ? 'bg-[#0B101B]/85 border-cyan-950/70 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,0,0,0.5)]'
            : 'bg-gradient-to-r from-amber-50/70 via-sky-50/50 to-white border-amber-100'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border tracking-wide ${
                isDarkMode
                  ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                  : 'bg-amber-500/20 text-amber-600 border-amber-500/30'
              }`}>
                Eorzean Encyclopedia
              </span>
              <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>{FFXIV_DATABASE.length} Curated Items</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-100">Loot & Item Utility Directory</h2>
            <p className={`text-xs max-w-xl ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Look up what any item in Eorzea and Tural is good for — including quest turns-ins, relic weapon requirements, Master Crafter recipes, and vendor trade-ins.
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-88">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 40,000+ FFXIV items (all expansions)..."
              className={`w-full pl-9 pr-10 py-2.5 text-xs rounded-xl border outline-none transition-all ${
                isDarkMode
                  ? 'bg-[#07090E] border-cyan-950/80 focus:border-cyan-400/80 focus:shadow-[0_0_12px_rgba(6,182,212,0.25)] text-slate-200 placeholder-slate-500'
                  : 'bg-white border-slate-300 focus:border-amber-500 text-slate-900 placeholder-slate-400'
              }`}
            />
            <Search className={`w-4 h-4 absolute left-3 top-3 ${isDarkMode ? 'text-cyan-400' : 'text-slate-400'}`} />
            {isSearchingOnline ? (
              <Loader2 className="w-4 h-4 absolute right-3 top-3 text-cyan-400 animate-spin" />
            ) : searchQuery.trim().length >= 2 ? (
              <span className="absolute right-2.5 top-2 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-cyan-950/80 border border-cyan-800/40 text-cyan-300">
                Live
              </span>
            ) : null}
          </div>
        </div>

        {/* Filter Controls */}
        <div className={`flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t ${
          isDarkMode ? 'border-cyan-950/60' : 'border-slate-200'
        }`}>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? isDarkMode
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.25)] font-bold'
                      : 'bg-amber-500 text-slate-950 shadow'
                    : isDarkMode
                    ? 'bg-[#07090E] text-slate-400 hover:bg-[#121927] hover:text-slate-200 border border-cyan-950/60'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-400'}>Expansion:</span>
            <select
              value={selectedExpansion}
              onChange={(e) => setSelectedExpansion(e.target.value)}
              className={`px-2.5 py-1 rounded-xl text-xs font-semibold border outline-none transition-all ${
                isDarkMode ? 'bg-[#07090E] border-cyan-950/80 focus:border-cyan-500 text-slate-200' : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              {EXPANSIONS.map((exp) => (
                <option key={exp} value={exp}>
                  {exp}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Item Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectItem(item)}
            className={`p-4 rounded-2xl border cursor-pointer flex flex-col justify-between space-y-3 transition-all duration-200 shadow-md ${
              isDarkMode
                ? 'bg-[#0B101B]/85 border-cyan-950/70 hover:border-cyan-500/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] backdrop-blur-md text-slate-200'
                : 'bg-white border-slate-200 hover:border-amber-400'
            }`}
          >
            <div>
              <div className="flex items-start gap-3">
                <FFXIVItemIcon
                  icon={item.icon}
                  name={item.name}
                  itemId={item.id}
                  category={item.category}
                  sizeClassName="w-12 h-12"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${
                      isDarkMode ? 'bg-[#07090E] text-slate-400 border-cyan-950/80' : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      iLv {item.itemLevel}
                    </span>
                    <span className={`text-[10px] font-medium ${isDarkMode ? 'text-cyan-400' : 'text-sky-600'}`}>{item.utility.expansion}</span>
                  </div>
                  <h3 className={`font-bold text-sm leading-snug truncate transition-colors ${
                    isDarkMode ? 'text-slate-100 hover:text-cyan-300' : 'hover:text-amber-600'
                  }`}>
                    {item.name}
                  </h3>
                  <p className={`text-[11px] truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>{item.category}</p>
                </div>
              </div>

              <p className={`text-xs mt-2.5 line-clamp-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {item.description}
              </p>
            </div>

            {/* Verdict Box */}
            <div
              className={`p-2.5 rounded-xl border text-xs ${
                item.utility.verdict === 'relic_essential'
                  ? 'bg-purple-950/40 border-purple-500/40 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.1)]'
                  : item.utility.verdict === 'high_value_craft'
                  ? isDarkMode ? 'bg-amber-950/30 border-amber-500/40 text-amber-300' : 'bg-amber-500/10 border-amber-500/30 text-amber-700'
                  : item.utility.verdict === 'raid_exchange'
                  ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-300'
                  : item.utility.verdict === 'gc_turnin'
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                  : isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <span className="font-bold block text-[11px]">{item.utility.verdictLabel}</span>
              <span className="text-[11px] opacity-85 line-clamp-1 mt-0.5">{item.utility.verdictReason}</span>
            </div>

            {/* Bottom Actions */}
            <div className={`pt-2 border-t flex items-center justify-between ${
              isDarkMode ? 'border-cyan-950/60' : 'border-slate-200'
            }`}>
              <span className={`text-[11px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                {item.utility.marketBoard.isTradable
                  ? `~${(item.utility.marketBoard.marketEstimateGil || 15000).toLocaleString()} Gil`
                  : 'Untradable'}
              </span>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectItem(item);
                }}
                className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                  isDarkMode
                    ? 'text-cyan-400 hover:text-cyan-300 hover:bg-cyan-950/40'
                    : 'text-amber-600 hover:text-amber-700 hover:bg-amber-500/10'
                }`}
              >
                <span>View Details →</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
