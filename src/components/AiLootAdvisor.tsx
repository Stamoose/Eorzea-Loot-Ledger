import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Markdown from 'react-markdown';
import {
  X,
  Bot,
  Sparkles,
  Send,
  RefreshCw,
  Coins,
  Shield,
  Award,
  Trash2,
  Zap,
  Flame,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { InventorySlot, LodestoneCharacter } from '../types/ffxiv';
import { formatJobName } from '../utils/jobHelper';
import { apiFetch } from '../services/apiConfig';

interface AiLootAdvisorProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: InventorySlot[];
  character: LodestoneCharacter;
  isDarkMode: boolean;
  initialPrompt?: string;
}

const QUICK_PROMPTS = [
  '🧹 Clean my bags: What is safe to vendor vs sell on Market Board?',
  '⚔️ Relic Priority: What are my closest weapon milestones?',
  '🪙 Grand Company Seals: Which dungeon drops should I turn in?',
  '🌿 Master Crafting: Which Dawntrail materials should I hoard for Savage?',
];

export const AiLootAdvisor: React.FC<AiLootAdvisorProps> = ({
  isOpen,
  onClose,
  inventory,
  character,
  isDarkMode,
  initialPrompt,
}) => {
  const [messages, setMessages] = useState<
    { role: 'user' | 'assistant'; text: string; timestamp: string }[]
  >([
    {
      role: 'assistant',
      text: `### 📋 Scion Ledger Initialized\n\nKupo! Welcome to Tataru & Cid's Ironworks Inventory Advisory, **${character.name}**!\n\nI can analyze everything in your current bags and provide exact recommendations:\n\n* **Keep vs Sell**: Identify precious relic weapon catalysts vs items safe to sell for Gil or GC seals.\n* **Farming Routes**: The fastest way to gather missing materials, tomestones, or tokens.\n* **Dawntrail Savage Prep**: Optimize your raid tokens, extreme totems, and crafted gear!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuggestionsExpanded, setIsSuggestionsExpanded] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat when new messages arrive
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Escape key handler to close drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Initial prompt trigger
  useEffect(() => {
    if (isOpen && initialPrompt) {
      handleSendMessage(initialPrompt);
    }
  }, [isOpen, initialPrompt]);

  if (!isOpen) return null;

  // Rich local fallback advisor if network/server is unavailable
  const generateClientSideInventoryAdvice = (question: string): string => {
    const itemList = Array.isArray(inventory) ? inventory : [];

    const urgentRaid = itemList.filter((s) => {
      const name = s?.item?.name || '';
      const cat = s?.item?.category || '';
      const verd = s?.item?.utility?.verdict;
      return (
        verd === 'raid_exchange' ||
        cat === 'Raid Totem & Token' ||
        name.includes('Holosleeve') ||
        name.includes('Totem') ||
        name.includes('Book') ||
        name.includes('Glaze') ||
        name.includes('Twine')
      );
    });

    const sellMb = itemList.filter((s) => {
      const verd = s?.item?.utility?.verdict;
      const cat = s?.item?.category || '';
      const isTradable = s?.item?.utility?.marketBoard?.isTradable;
      const estGil = s?.item?.utility?.marketBoard?.marketEstimateGil || 0;
      return (
        verd === 'sell_market' ||
        verd === 'high_value_craft' ||
        cat === 'Materia & Catalyst' ||
        (isTradable && estGil >= 3000)
      );
    });

    const gcTurnIn = itemList.filter((s) => {
      const verd = s?.item?.utility?.verdict;
      const cat = s?.item?.category || '';
      const name = s?.item?.name || '';
      return (
        verd === 'gc_turnin' ||
        cat === 'Gear & Glamour' ||
        name.includes('Armor') ||
        name.includes('Coatee') ||
        name.includes('Ring') ||
        name.includes('Greaves')
      );
    });

    const keepRelic = itemList.filter((s) => {
      const verd = s?.item?.utility?.verdict;
      const cat = s?.item?.category || '';
      const name = s?.item?.name || '';
      return (
        verd === 'relic_essential' ||
        verd === 'custom_delivery' ||
        cat === 'Relic Weapon Material' ||
        cat === 'Currency & Scrip' ||
        name.includes('Manderville') ||
        name.includes('Anima') ||
        name.includes('Aethersand') ||
        name.includes('Bitter Memory') ||
        name.includes('Memoria')
      );
    });

    const vendorDiscard = itemList.filter((s) => {
      const verd = s?.item?.utility?.verdict;
      const cat = s?.item?.category || '';
      const isTradable = s?.item?.utility?.marketBoard?.isTradable;
      return (
        verd === 'safe_vendor' ||
        cat === 'Miscellany & Salvage' ||
        (!isTradable && !urgentRaid.includes(s) && !keepRelic.includes(s) && !gcTurnIn.includes(s))
      );
    });

    const jobTitle = `Level ${character.activeJob?.level || 100} ${formatJobName(character.activeJob?.name)}`;
    let responseText = `### 💰 Tataru's Inventory Audit Ledger\n\n`;
    responseText += `*Analysis prepared for **${jobTitle}** on **${character.server || 'Excalibur'}** regarding: "${question}"*\n\n`;

    if (urgentRaid.length > 0) {
      responseText += `### ⚡ Current Endgame Raid & Trial Tokens\n\n`;
      urgentRaid.slice(0, 10).forEach((s) => {
        const item = s.item;
        const trade = item?.utility?.tradeIns?.[0]
          ? ` Exchange with **${item.utility.tradeIns[0].npc}** in ${item.utility.tradeIns[0].location}.`
          : '';
        responseText += `* **${item?.name || 'Item'}** (x${s.quantity || 1}, ${s.location || 'Bag'})\n`;
        responseText += `  * **Verdict:** **EXCHANGE IMMEDIATELY**\n`;
        responseText += `  * **Details:** ${item?.utility?.verdictReason || 'High-tier endgame token.'}${trade}\n`;
      });
      responseText += `\n`;
    }

    if (sellMb.length > 0) {
      responseText += `### 🏷️ High-Demand Market Board Items (Sell for Gil)\n\n`;
      sellMb.slice(0, 10).forEach((s) => {
        const item = s.item;
        const estGil = item?.utility?.marketBoard?.marketEstimateGil;
        const gilStr = estGil ? ` ~${Number(estGil).toLocaleString()} Gil/unit.` : '';
        responseText += `* **${item?.name || 'Item'}** (x${s.quantity || 1}${s.isHQ ? ' HQ' : ''}, ${s.location || 'Bag'})\n`;
        responseText += `  * **Verdict:** **SELL ON MARKET BOARD**\n`;
        responseText += `  * **Details:** ${item?.utility?.verdictReason || 'High market velocity.'}${gilStr} List on retainer during peak hours.\n`;
      });
      responseText += `\n`;
    }

    if (keepRelic.length > 0) {
      responseText += `### ⚔️ Relic Weapon Materials & Sacred Progression\n\n`;
      keepRelic.slice(0, 10).forEach((s) => {
        const item = s.item;
        const quest = item?.utility?.quests?.[0]
          ? ` Required for **${item.utility.quests[0].questName}**.`
          : '';
        responseText += `* **${item?.name || 'Item'}** (x${s.quantity || 1}, ${s.location || 'Bag'})\n`;
        responseText += `  * **Verdict:** **KEEP / MOVE TO SADDLEBAG**\n`;
        responseText += `  * **Details:** ${item?.utility?.verdictReason || 'Essential weapon relic catalyst.'}${quest} Do not vendor!\n`;
      });
      responseText += `\n`;
    }

    if (gcTurnIn.length > 0) {
      responseText += `### 🎖️ Grand Company Expert Delivery (Seals)\n\n`;
      gcTurnIn.slice(0, 10).forEach((s) => {
        const item = s.item;
        responseText += `* **${item?.name || 'Item'}** (x${s.quantity || 1}, ${s.location || 'Bag'})\n`;
        responseText += `  * **Verdict:** **GC TURN-IN**\n`;
        responseText += `  * **Details:** Deliver to Grand Company Personnel Officer for seals to buy dark matter, ventures, or relic materials.\n`;
      });
      responseText += `\n`;
    }

    if (vendorDiscard.length > 0) {
      responseText += `### 🗑️ Obsolete Gear & Safe to Vendor\n\n`;
      vendorDiscard.slice(0, 10).forEach((s) => {
        const item = s.item;
        const vendPrice = item?.utility?.marketBoard?.vendorSellPrice
          ? ` (Vendor value: ${item.utility.marketBoard.vendorSellPrice} Gil)`
          : '';
        responseText += `* **${item?.name || 'Item'}** (x${s.quantity || 1}, ${s.location || 'Bag'})\n`;
        responseText += `  * **Verdict:** **VENDOR**\n`;
        responseText += `  * **Details:** ${item?.utility?.verdictReason || 'Low market utility.'}${vendPrice} Safe to clear out bag slots.\n`;
      });
      responseText += `\n`;
    }

    if (itemList.length === 0) {
      responseText += `*No items currently detected in your bags.* Open your in-game inventory with the Tataru Relay running or load your character to audit your gear!\n`;
    }

    responseText += `\n*Scion Accounting Note: Retainer market tax rates in your home city are always lowest — list high value crafts there!*`;
    return responseText;
  };

  const handleSendMessage = async (queryText?: string) => {
    const question = queryText || inputQuery;
    if (!question.trim() || isLoading) return;

    // Shrink suggestions box down to a single compact row to give user full reading room
    setIsSuggestionsExpanded(false);

    const userMsg = {
      role: 'user' as const,
      text: question,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setIsLoading(true);

    try {
      const locationLabels: Record<string, string> = {
        inventory_1: 'Inventory 1',
        inventory_2: 'Inventory 2',
        inventory_3: 'Inventory 3',
        inventory_4: 'Inventory 4',
        saddlebag: 'Chocobo Saddlebag',
        retainer_1: 'Retainer 1',
        retainer_2: 'Retainer 2',
        retainer_3: 'Retainer 3',
        retainer_4: 'Retainer 4',
        retainer_5: 'Retainer 5',
        retainer_6: 'Retainer 6',
        retainer_7: 'Retainer 7',
        retainer_8: 'Retainer 8',
        retainer_9: 'Retainer 9',
        retainer_10: 'Retainer 10',
        armory_chest: 'Armoury Chest',
        glamour_dresser: 'Glamour Dresser',
        fc_chest: 'Free Company Chest',
      };

      // Safely mapped inventory snapshot with optional chaining on every single field
      const inventorySnapshot = (inventory || []).slice(0, 150).map((s) => ({
        name: s?.item?.name || 'Unknown Item',
        quantity: s?.quantity ?? 1,
        isHQ: Boolean(s?.isHQ),
        category: s?.item?.category || 'Miscellaneous',
        location: locationLabels[s?.location] || s?.location || 'Inventory',
        targetGoal: s?.targetGoalQuantity,
        verdict: s?.item?.utility?.verdict,
        verdictLabel: s?.item?.utility?.verdictLabel,
        verdictReason: s?.item?.utility?.verdictReason,
        expansion: s?.item?.utility?.expansion,
        isTradable: s?.item?.utility?.marketBoard?.isTradable,
        marketEstimateGil: s?.item?.utility?.marketBoard?.marketEstimateGil,
        vendorSellPrice: s?.item?.utility?.marketBoard?.vendorSellPrice,
        tradeIns: s?.item?.utility?.tradeIns?.map(
          (t) => `${t?.npc || ''} in ${t?.location || ''} (${t?.costsCount || ''} for ${t?.rewardItem || ''})`
        ),
        quests: s?.item?.utility?.quests?.map((q) => `${q?.questName || ''} (${q?.type || ''})`),
        crafting: s?.item?.utility?.crafting?.map((c) => `${c?.recipeName || ''} (${c?.job || ''} Lv${c?.level || ''})`),
        note: s?.purposeNote,
      }));

      const characterJobFormatted = `Level ${character.activeJob?.level || 100} ${formatJobName(character.activeJob?.name)} on ${character.server || 'Excalibur'}`;

      let adviceText: string | null = null;

      try {
        const res = await apiFetch('/api/ai/analyze-loot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userQuestion: question,
            characterJob: characterJobFormatted,
            items: inventorySnapshot,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data && data.advice) {
            adviceText = data.advice;
          }
        }
      } catch {
        // Network or fetch fallback
      }

      // If server or network was unavailable, immediately provide the comprehensive local audit
      if (!adviceText) {
        adviceText = generateClientSideInventoryAdvice(question);
      }

      const assistantMsg = {
        role: 'assistant' as const,
        text: adviceText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const fallbackMsg = {
        role: 'assistant' as const,
        text: generateClientSideInventoryAdvice(question),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to render high-visibility FFXIV urgency badges and labels
  const renderFormattedStrong = (children: React.ReactNode) => {
    const rawText = React.Children.toArray(children)
      .map((c) => (typeof c === 'string' ? c : ''))
      .join('')
      .trim();

    const upper = rawText.toUpperCase().replace(/[\[\]]/g, '').trim();

    // 1. Critical / Immediate Action / Urgent
    if (
      upper === 'EXCHANGE IMMEDIATELY' ||
      upper === 'URGENT' ||
      upper === 'USE NOW' ||
      upper === 'CRITICAL' ||
      upper === 'HIGH PRIORITY'
    ) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wider uppercase border align-middle ${
            isDarkMode
              ? 'bg-rose-500/25 text-rose-200 border-rose-400/50 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
              : 'bg-rose-100 text-rose-800 border-rose-300'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-rose-400 animate-pulse flex-shrink-0" />
          {rawText}
        </span>
      );
    }

    // 2. Keep / Saddlebag / Essential Relic Materials
    if (
      upper === 'KEEP' ||
      upper === 'KEEP / SADDLEBAG' ||
      upper === 'KEEP / MOVE TO SADDLEBAG' ||
      upper === 'MOVE TO SADDLEBAG' ||
      upper === 'HOARD' ||
      upper === 'ESSENTIAL PROGRESSION'
    ) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wider uppercase border align-middle ${
            isDarkMode
              ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
              : 'bg-cyan-100 text-cyan-800 border-cyan-300'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-cyan-300 flex-shrink-0" />
          {rawText}
        </span>
      );
    }

    // 3. Sell on Market Board
    if (
      upper === 'SELL ON MARKET BOARD' ||
      upper === 'SELL ON MARKET' ||
      upper === 'SELL MB' ||
      upper === 'MARKET BOARD'
    ) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wider uppercase border align-middle ${
            isDarkMode
              ? 'bg-amber-500/25 text-amber-200 border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
              : 'bg-amber-100 text-amber-800 border-amber-300'
          }`}
        >
          <Coins className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
          {rawText}
        </span>
      );
    }

    // 4. Grand Company Turn-in (Seals)
    if (
      upper === 'GC TURN-IN' ||
      upper === 'GC TURN IN' ||
      upper === 'GRAND COMPANY' ||
      upper === 'GC SEALS' ||
      upper === 'EXPERT DELIVERY'
    ) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wider uppercase border align-middle ${
            isDarkMode
              ? 'bg-purple-500/25 text-purple-200 border-purple-400/50 shadow-[0_0_12px_rgba(168,85,247,0.3)]'
              : 'bg-purple-100 text-purple-800 border-purple-300'
          }`}
        >
          <Award className="w-3.5 h-3.5 text-purple-300 flex-shrink-0" />
          {rawText}
        </span>
      );
    }

    // 5. Vendor / Discard
    if (
      upper === 'VENDOR' ||
      upper === 'DISCARD' ||
      upper === 'SAFE TO VENDOR' ||
      upper === 'TRASH'
    ) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold tracking-wider uppercase border align-middle ${
            isDarkMode
              ? 'bg-slate-800/90 text-slate-300 border-slate-700'
              : 'bg-slate-200 text-slate-700 border-slate-300'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          {rawText}
        </span>
      );
    }

    // 6. Section labels: "Verdict:" or "Details:"
    if (upper === 'VERDICT:' || upper === 'VERDICT') {
      return (
        <span className="text-cyan-400 font-bold uppercase tracking-wider text-[11px] mr-1.5 inline-block">
          Verdict:
        </span>
      );
    }

    if (upper === 'DETAILS:' || upper === 'DETAILS') {
      return (
        <span className="text-slate-400 font-semibold tracking-wider text-[11px] mr-1.5 inline-block">
          Details:
        </span>
      );
    }

    // Default High-Contrast Bold Text
    return (
      <strong className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
        {children}
      </strong>
    );
  };

  const modalContent = (
    <div
      id="ai-advisor-drawer"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[100] flex items-center justify-end bg-black/80 backdrop-blur-sm animate-fade-in app-no-drag"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <div
        className={`relative w-full max-w-2xl h-full shadow-2xl border-l flex flex-col transition-all duration-300 app-no-drag ${
          isDarkMode
            ? 'bg-[#0B101B]/95 border-cyan-950/80 backdrop-blur-2xl text-slate-200 shadow-[0_0_50px_rgba(0,0,0,0.8)]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        {/* Drawer Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b flex-shrink-0 app-no-drag relative z-30 ${
            isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/90' : 'border-slate-100 bg-slate-50'
          }`}
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 p-0.5 shadow-[0_0_15px_rgba(6,182,212,0.4)] flex items-center justify-center">
              <div className="w-full h-full bg-[#07090E] rounded-[9px] flex items-center justify-center">
                <Bot className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-100">Tataru's Inventory Optimizer</h2>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    isDarkMode
                      ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                      : 'bg-amber-500/20 text-amber-900 border-amber-400'
                  }`}
                >
                  Ironworks AI
                </span>
              </div>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Context-aware FFXIV loot advisor for {character.name} (Lv{character.activeJob?.level || 100} {formatJobName(character.activeJob?.name)})
              </p>
            </div>
          </div>

          <button
            id="ai-advisor-close-btn"
            type="button"
            aria-label="Close Advisor"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer z-30 app-no-drag hover:scale-105 active:scale-95 ${
              isDarkMode
                ? 'bg-[#0E1524] hover:bg-[#182338] border-cyan-950/80 hover:border-cyan-400/60 text-slate-300 hover:text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
            }`}
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chat History Messages */}
        <div className="flex-1 p-6 overflow-y-auto space-y-5">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-1 border ${
                    isDarkMode
                      ? 'bg-cyan-950/70 border-cyan-500/40 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                      : 'bg-amber-500/20 border-amber-500/30 text-amber-700'
                  }`}
                >
                  <Bot className="w-4.5 h-4.5" />
                </div>
              )}

              <div
                className={`max-w-[92%] p-5 rounded-2xl leading-relaxed space-y-3 ${
                  m.role === 'user'
                    ? isDarkMode
                      ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white font-medium rounded-br-none shadow-[0_0_15px_rgba(6,182,212,0.25)] text-sm'
                      : 'bg-sky-600 text-white rounded-br-none shadow-sm text-sm'
                    : isDarkMode
                    ? 'bg-[#07090E] border border-cyan-950/90 text-slate-200 rounded-bl-none shadow-xl'
                    : 'bg-slate-50 border border-slate-200 text-slate-900 rounded-bl-none shadow-sm'
                }`}
              >
                {m.role === 'user' ? (
                  <div className="whitespace-pre-wrap font-sans text-sm">{m.text}</div>
                ) : (
                  <div className="markdown-body text-[13.5px] leading-relaxed">
                    <Markdown
                      components={{
                        h1: ({ children }) => (
                          <h1 className="text-base font-bold text-cyan-300 mt-4 mb-2 pb-1 border-b border-cyan-900/60">
                            {children}
                          </h1>
                        ),
                        h2: ({ children }) => (
                          <h2 className="text-sm font-bold text-cyan-200 mt-5 mb-2.5 pb-1 border-b border-cyan-900/50">
                            {children}
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <div className="mt-5 mb-3 first:mt-0 p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/25 flex items-center gap-2 text-[13.5px] font-bold text-cyan-200 shadow-sm">
                            <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                            <span>{children}</span>
                          </div>
                        ),
                        h4: ({ children }) => (
                          <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider mt-4 mb-2 flex items-center gap-1.5">
                            <Flame className="w-3.5 h-3.5 text-amber-400" />
                            {children}
                          </h4>
                        ),
                        p: ({ children }) => (
                          <p className="mb-3.5 last:mb-0 text-[13px] leading-relaxed text-slate-200">
                            {children}
                          </p>
                        ),
                        ul: ({ children }) => (
                          <ul className="space-y-2.5 my-2.5 pl-0 list-none [&_ul]:my-1.5 [&_ul]:pl-3 [&_ul]:space-y-1">{children}</ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="space-y-2 my-2.5 list-decimal pl-5 marker:text-cyan-400 text-[13px]">
                            {children}
                          </ol>
                        ),
                        li: ({ children }) => (
                          <li className="text-[13px] leading-relaxed text-slate-200 bg-[#0B101B]/70 border border-cyan-950/60 rounded-xl p-3 hover:border-cyan-500/30 transition-colors [&_li]:bg-transparent [&_li]:border-0 [&_li]:p-0.5 [&_li]:rounded-none">
                            <div className="flex items-start gap-2.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 flex-shrink-0 shadow-[0_0_6px_rgba(6,182,212,0.8)]" />
                              <div className="flex-1 space-y-1.5">{children}</div>
                            </div>
                          </li>
                        ),
                        strong: ({ children }) => renderFormattedStrong(children),
                        em: ({ children }) => (
                          <em className="text-cyan-300/90 italic font-medium">{children}</em>
                        ),
                        hr: () => (
                          <hr className="my-5 border-0 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
                        ),
                        blockquote: ({ children }) => (
                          <blockquote className="my-3 pl-3.5 border-l-2 border-cyan-500/50 text-slate-300 italic text-[12.5px] bg-cyan-950/20 py-1 rounded-r-lg">
                            {children}
                          </blockquote>
                        ),
                      }}
                    >
                      {m.text}
                    </Markdown>
                  </div>
                )}

                <div
                  className={`text-[10px] text-right pt-1 border-t ${
                    m.role === 'user'
                      ? isDarkMode
                        ? 'text-cyan-200 border-cyan-500/20'
                        : 'text-sky-200 border-sky-500/20'
                      : isDarkMode
                      ? 'text-slate-500 border-cyan-950/50'
                      : 'text-slate-400 border-slate-200'
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div
              className={`flex items-center gap-2.5 p-3 rounded-xl border max-w-sm ${
                isDarkMode
                  ? 'bg-[#07090E] border-cyan-950 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin flex-shrink-0" />
              <span className="text-xs font-medium">Tataru is consulting the Scion ledger...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Prompts (Collapsible Single-Row Bar) */}
        <div
          className={`border-t flex-shrink-0 transition-all duration-200 ${
            isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/80' : 'border-slate-100 bg-slate-50/90'
          } ${isSuggestionsExpanded ? 'p-3.5' : 'py-2 px-4'}`}
        >
          {isSuggestionsExpanded ? (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <div
                  className={`flex items-center gap-1.5 text-[11px] font-semibold ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Quick Suggestions:</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSuggestionsExpanded(false)}
                  className="flex items-center gap-1 text-[10.5px] font-medium text-slate-400 hover:text-cyan-300 px-2 py-0.5 rounded hover:bg-cyan-950/40 transition-colors"
                  title="Collapse suggestions to save screen space"
                >
                  <span>Collapse</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    disabled={isLoading}
                    className={`text-[11.5px] px-3 py-1.5 rounded-xl border text-left transition-all ${
                      isDarkMode
                        ? 'bg-[#07090E] hover:bg-[#121927] hover:border-cyan-500/50 border-cyan-950/70 text-slate-300'
                        : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Single-Row Compact Suggestions Bar with Horizontal Prompts & Re-open Toggle */
            <div className="flex items-center justify-between gap-2 overflow-hidden">
              <button
                type="button"
                onClick={() => setIsSuggestionsExpanded(true)}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition-colors flex-shrink-0 py-0.5 px-2 rounded-lg hover:bg-cyan-950/40"
                title="Expand quick suggestion prompts"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Suggestions ({QUICK_PROMPTS.length})</span>
                <ChevronUp className="w-3 h-3 text-cyan-400 ml-0.5" />
              </button>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {QUICK_PROMPTS.map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    disabled={isLoading}
                    className={`text-[10.5px] px-2.5 py-1 rounded-lg border whitespace-nowrap transition-all truncate max-w-[200px] ${
                      isDarkMode
                        ? 'bg-[#0B101B] hover:bg-[#121927] hover:border-cyan-500/50 border-cyan-950/80 text-slate-300 hover:text-white'
                        : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                    title={prompt}
                  >
                    {prompt.split(':')[0] || prompt}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div
          className={`p-4 border-t flex items-center gap-2.5 flex-shrink-0 ${
            isDarkMode ? 'border-cyan-950/80 bg-[#07090E]' : 'border-slate-100 bg-white'
          }`}
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Ask Tataru about any FFXIV loot or farming question..."
            className={`flex-1 px-4 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all ${
              isDarkMode
                ? 'bg-[#0B101B] border-cyan-950/80 focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.25)] text-slate-100 placeholder-slate-500'
                : 'bg-slate-50 border-slate-300 focus:border-amber-500 text-slate-900 placeholder-slate-400'
            }`}
          />
          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={!inputQuery.trim() || isLoading}
            className={`p-2.5 sm:px-4 rounded-xl font-bold transition-all shadow-md flex-shrink-0 disabled:opacity-40 flex items-center gap-1.5 ${
              isDarkMode
                ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
