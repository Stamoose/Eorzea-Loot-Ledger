import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Search,
  Plus,
  Sparkles,
  Award,
  Hammer,
  Shield,
  Coins,
  CheckCircle2,
  Filter,
  Loader2,
  Globe,
} from 'lucide-react';
import { FFXIV_DATABASE } from '../data/ffxivDatabase';
import { FFXIVItem, StorageLocation } from '../types/ffxiv';
import { FFXIVItemIcon } from './FFXIVItemIcon';
import { searchFFXIVItemsOnline } from '../services/ffxivApiService';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddItem: (
    item: FFXIVItem,
    quantity: number,
    location: StorageLocation,
    isHQ: boolean,
    targetGoal?: number,
    note?: string
  ) => void;
  isDarkMode: boolean;
}

const STORAGE_LOCATIONS: { id: StorageLocation; label: string }[] = [
  { id: 'inventory_1', label: 'Inventory Bag 1' },
  { id: 'inventory_2', label: 'Inventory Bag 2' },
  { id: 'inventory_3', label: 'Inventory Bag 3' },
  { id: 'inventory_4', label: 'Inventory Bag 4' },
  { id: 'saddlebag', label: 'Chocobo Saddlebag' },
  { id: 'retainer_1', label: 'Retainer 1' },
  { id: 'retainer_2', label: 'Retainer 2' },
  { id: 'armory_chest', label: 'Armory Chest' },
  { id: 'glamour_dresser', label: 'Glamour Dresser' },
];

const CATEGORIES = [
  'All',
  'Raid Totem & Token',
  'Relic Weapon Material',
  'Crafting Material',
  'Custom Delivery & Quest',
  'Currency & Scrip',
  'Miscellany & Salvage',
  'Gear & Glamour',
];

const EXPANSIONS = ['All', 'Dawntrail', 'Endwalker', 'Shadowbringers', 'Stormblood', 'Heavensward', 'A Realm Reborn'];

export const AddItemModal: React.FC<AddItemModalProps> = ({
  isOpen,
  onClose,
  onAddItem,
  isDarkMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedExpansion, setSelectedExpansion] = useState('All');
  const [selectedItem, setSelectedItem] = useState<FFXIVItem | null>(null);

  // Online Search State
  const [onlineResults, setOnlineResults] = useState<FFXIVItem[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  // Form states
  const [quantity, setQuantity] = useState(1);
  const [location, setLocation] = useState<StorageLocation>('inventory_1');
  const [isHQ, setIsHQ] = useState(false);
  const [targetGoal, setTargetGoal] = useState<number>(0);
  const [note, setNote] = useState('');

  // Debounced online search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    setIsSearchingOnline(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchFFXIVItemsOnline(trimmed);
        setOnlineResults(results);
      } catch (e) {
        // Ignore
      } finally {
        setIsSearchingOnline(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredItems = useMemo(() => {
    // 1. Filter local database
    const localFiltered = FFXIV_DATABASE.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedExpansion !== 'All' && item.utility.expansion !== selectedExpansion) {
        return false;
      }
      if (searchQuery.trim()) {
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

    // 2. Merge with online results if searching
    if (!searchQuery.trim()) return localFiltered;

    const seenIds = new Set(localFiltered.map((i) => i.id));
    const extraOnline = onlineResults.filter((onlineItem) => {
      if (seenIds.has(onlineItem.id)) return false;
      if (selectedCategory !== 'All' && onlineItem.category !== selectedCategory) return false;
      if (selectedExpansion !== 'All' && onlineItem.utility.expansion !== selectedExpansion) return false;
      return true;
    });

    return [...localFiltered, ...extraOnline];
  }, [searchQuery, selectedCategory, selectedExpansion, onlineResults]);

  if (!isOpen) return null;

  const handleSelect = (item: FFXIVItem) => {
    setSelectedItem(item);
    // Preset smart target goal based on item utility if applicable
    if (item.utility.tradeIns && item.utility.tradeIns.length > 0) {
      setTargetGoal(item.utility.tradeIns[0].costsCount || 0);
    } else if (item.utility.quests && item.utility.quests.length > 0) {
      setTargetGoal(item.utility.quests[0].countNeeded || 0);
    } else {
      setTargetGoal(0);
    }
  };

  const handleConfirmAdd = () => {
    if (!selectedItem) return;
    onAddItem(
      selectedItem,
      quantity,
      location,
      isHQ,
      targetGoal > 0 ? targetGoal : undefined,
      note.trim() || undefined
    );
    onClose();
  };

  return (
    <div
      id="add-item-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
    >
      <div
        className={`relative w-full max-w-4xl rounded-2xl shadow-2xl border overflow-hidden transition-all duration-300 max-h-[92vh] flex flex-col ${
          isDarkMode ? 'bg-[#0B101B]/95 border-cyan-950/80 backdrop-blur-2xl text-slate-100 shadow-[0_0_50px_rgba(0,0,0,0.8)]' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/90' : 'border-slate-100 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
              isDarkMode ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'bg-sky-500/10 border-sky-500/30 text-sky-600'
            }`}>
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Add Loot to Inventory Tracker</h2>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Select an item from the FFXIV catalog, specify quantities, and assign bag slots
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDarkMode ? 'hover:bg-[#121927] text-slate-400 hover:text-slate-100' : 'hover:bg-slate-200 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Two Column Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-0 overflow-hidden flex-1">
          
          {/* Left Column: Item Catalog Search & List */}
          <div
            className={`md:col-span-7 p-4 border-r flex flex-col overflow-y-auto space-y-3 ${
              isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/60' : 'border-slate-200 bg-slate-50/50'
            }`}
          >
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search FFXIV items, totems, relics, mats..."
                className={`w-full pl-9 pr-8 py-2 text-xs rounded-xl border outline-none transition-all ${
                  isDarkMode
                    ? 'bg-[#0B101B] border-cyan-950/80 focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.25)] text-slate-100 placeholder-slate-500'
                    : 'bg-white border-slate-300 focus:border-amber-500 text-slate-900 placeholder-slate-400'
                }`}
              />
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              {isSearchingOnline && (
                <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin absolute right-3 top-2.5" />
              )}
            </div>

            {/* Filter Pills */}
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1">
                {CATEGORIES.slice(0, 6).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                      selectedCategory === cat
                        ? isDarkMode
                          ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/50 shadow-[0_0_8px_rgba(6,182,212,0.25)]'
                          : 'bg-amber-600 text-white'
                        : isDarkMode
                        ? 'bg-[#0B101B] text-slate-400 hover:bg-[#121927] border border-cyan-950/60'
                        : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1">
                {EXPANSIONS.map((exp) => (
                  <button
                    key={exp}
                    onClick={() => setSelectedExpansion(exp)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all ${
                      selectedExpansion === exp
                        ? isDarkMode
                          ? 'bg-indigo-950 text-indigo-300 border border-indigo-500/40 shadow-[0_0_8px_rgba(99,102,241,0.2)]'
                          : 'bg-indigo-600 text-white'
                        : isDarkMode
                        ? 'bg-[#0B101B]/70 text-slate-400 hover:bg-[#121927] border border-cyan-950/40'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {exp}
                  </button>
                ))}
              </div>
            </div>

            {/* Items List */}
            <div className="space-y-2 flex-1 overflow-y-auto max-h-[380px] pr-1">
              {filteredItems.map((item) => {
                const isCurrent = selectedItem?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${
                      isCurrent
                        ? isDarkMode
                          ? 'bg-[#121927] border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.25)]'
                          : 'bg-amber-50 border-amber-400 shadow-sm'
                        : isDarkMode
                        ? 'bg-[#07090E] border-cyan-950/80 hover:bg-[#0E1524] hover:border-cyan-500/40'
                        : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <FFXIVItemIcon
                        icon={item.icon}
                        name={item.name}
                        itemId={item.id}
                        category={item.category}
                        sizeClassName="w-10 h-10"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>iLv {item.itemLevel}</span>
                          <span className={`text-[10px] ${isDarkMode ? 'text-cyan-400' : 'text-sky-600'}`}>{item.utility.expansion}</span>
                        </div>
                        <h4 className="font-bold text-xs leading-snug text-slate-100">{item.name}</h4>
                        <p className={`text-[10px] truncate max-w-[240px] ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                          {item.utility.verdictLabel}
                        </p>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                        item.rarity === 'relic'
                          ? 'bg-purple-500/20 text-purple-300'
                          : item.rarity === 'rare'
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : isDarkMode ? 'bg-[#0B101B] text-slate-400 border border-cyan-950/60' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {item.category.split(' ')[0]}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Tracking Configuration */}
          <div className="md:col-span-5 p-6 flex flex-col justify-between overflow-y-auto space-y-4">
            {selectedItem ? (
              <div className="space-y-4">
                {/* Selected Item Summary */}
                <div
                  className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                    isDarkMode ? 'bg-[#07090E] border-cyan-950/80' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <FFXIVItemIcon
                    icon={selectedItem.icon}
                    name={selectedItem.name}
                    itemId={selectedItem.id}
                    category={selectedItem.category}
                    isHQ={isHQ}
                    sizeClassName="w-12 h-12"
                  />
                  <div>
                    <h3 className="font-bold text-sm text-slate-100">{selectedItem.name}</h3>
                    <p className={`text-xs ${isDarkMode ? 'text-cyan-400' : 'text-amber-600 font-semibold'}`}>{selectedItem.utility.verdictLabel}</p>
                    <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>Stack Size: {selectedItem.stackSize}</p>
                  </div>
                </div>

                {/* Configuration Inputs */}
                <div className="space-y-3">
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Quantity to Add
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        max={selectedItem.stackSize}
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        className={`w-full px-3 py-1.5 text-sm font-mono font-bold rounded-lg border outline-none ${
                          isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-cyan-300 focus:border-cyan-400' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Bag Location
                    </label>
                    <select
                      value={location}
                      onChange={(e) => setLocation(e.target.value as StorageLocation)}
                      className={`w-full px-3 py-2 text-xs rounded-lg border outline-none ${
                        isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    >
                      {STORAGE_LOCATIONS.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Target Goal Quantity (e.g. 99 for mount)
                    </label>
                    <input
                      type="number"
                      placeholder="Optional target goal"
                      value={targetGoal || ''}
                      onChange={(e) => setTargetGoal(Math.max(0, parseInt(e.target.value) || 0))}
                      className={`w-full px-3 py-1.5 text-xs rounded-lg border outline-none ${
                        isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-slate-200 focus:border-cyan-400' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  {selectedItem.canBeHQ && (
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={isHQ}
                        onChange={(e) => setIsHQ(e.target.checked)}
                        className="w-4 h-4 text-cyan-400 rounded accent-cyan-500"
                      />
                      <span>High Quality (HQ) Item</span>
                    </label>
                  )}

                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      Custom Note / Purpose
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. For Margrat delivery or relic step"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className={`w-full px-3 py-1.5 text-xs rounded-lg border outline-none ${
                        isDarkMode ? 'bg-[#07090E] border-cyan-950/80 text-slate-200 focus:border-cyan-400' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <button
                  id="confirm-add-item-btn"
                  onClick={handleConfirmAdd}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold shadow-lg transition-all mt-4 ${
                    isDarkMode
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                      : 'bg-amber-600 hover:bg-amber-500 text-white'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Add to {STORAGE_LOCATIONS.find((l) => l.id === location)?.label}</span>
                </button>
              </div>
            ) : (
              <div className={`flex flex-col items-center justify-center h-full text-center p-6 space-y-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
                <Sparkles className={`w-8 h-8 ${isDarkMode ? 'text-cyan-400/60' : 'text-amber-500/60'}`} />
                <p className="text-xs font-semibold">Select an item on the left to configure quantity and bag location.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
