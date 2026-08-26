import React, { useState } from 'react';
import {
  X,
  Bot,
  Sparkles,
  Send,
  RefreshCw,
  Coins,
  Shield,
  Award,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { InventorySlot, LodestoneCharacter } from '../types/ffxiv';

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
      text: `Kupo! Welcome to Tataru & Cid's Ironworks Inventory Advisory, **${character.name}**!
I can analyze everything in your current bags and give you exact recommendations:
• **Keep vs Sell**: Tell you what is precious relic fuel vs what is safe to sell for Gil or GC seals.
• **Farming Routes**: The fastest way to gather missing materials or tomestones.
• **Dawntrail Savage Prep**: How to optimize your raid tokens and crafted sets!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    if (isOpen && initialPrompt) {
      handleSendMessage(initialPrompt);
    }
  }, [isOpen, initialPrompt]);

  if (!isOpen) return null;

  const handleSendMessage = async (queryText?: string) => {
    const question = queryText || inputQuery;
    if (!question.trim() || isLoading) return;

    const userMsg = {
      role: 'user' as const,
      text: question,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setIsLoading(true);

    try {
      // Simplified inventory representation to send to AI
      const inventorySnapshot = inventory.map((s) => ({
        name: s.item.name,
        quantity: s.quantity,
        isHQ: s.isHQ,
        category: s.item.category,
        location: s.location,
        targetGoal: s.targetGoalQuantity,
        verdict: s.item.utility.verdict,
        verdictReason: s.item.utility.verdictReason,
        note: s.purposeNote,
      }));

      const res = await fetch('/api/ai/analyze-loot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userQuestion: question,
          characterJob: `Lv${character.activeJob.level} ${character.activeJob.name} on ${character.server}`,
          items: inventorySnapshot,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned error ${res.status}`);
      }

      const data = await res.json();
      const assistantMsg = {
        role: 'assistant' as const,
        text: data?.advice || 'I analyzed your inventory! Everything looks well organized.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `⚠️ Tataru couldn't reach the ledger right now: ${err.message}. Please check your connection or try again.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      id="ai-advisor-drawer"
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div
        className={`relative w-full max-w-xl h-full shadow-2xl border-l flex flex-col transition-all duration-300 ${
          isDarkMode
            ? 'bg-[#0B101B]/95 border-cyan-950/80 backdrop-blur-2xl text-slate-200 shadow-[0_0_50px_rgba(0,0,0,0.8)]'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Drawer Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/90' : 'border-slate-100 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 p-0.5 shadow-[0_0_15px_rgba(6,182,212,0.4)] flex items-center justify-center">
              <div className="w-full h-full bg-[#07090E] rounded-[10px] flex items-center justify-center">
                <Bot className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-100">Tataru's Inventory Optimizer</h2>
                <span className={`text-[10px] font-semibold px-2 py-0.2 rounded-full border ${
                  isDarkMode
                    ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                    : 'bg-amber-500/20 text-amber-900 border-amber-400'
                }`}>
                  Ironworks AI
                </span>
              </div>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Context-aware FFXIV loot advisor for {character.name}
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

        {/* Chat History Messages */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 border ${
                  isDarkMode ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'bg-amber-500/20 border-amber-500/30 text-amber-700'
                }`}>
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] p-4 rounded-2xl text-xs leading-relaxed space-y-2 ${
                  m.role === 'user'
                    ? isDarkMode
                      ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white font-medium rounded-br-none shadow-[0_0_15px_rgba(6,182,212,0.25)]'
                      : 'bg-sky-600 text-white rounded-br-none shadow-sm'
                    : isDarkMode
                    ? 'bg-[#07090E] border border-cyan-950/80 text-slate-200 rounded-bl-none shadow-md'
                    : 'bg-slate-50 border border-slate-200 text-slate-900 rounded-bl-none shadow-sm'
                }`}
              >
                <div className="whitespace-pre-wrap font-sans">{m.text}</div>
                <div
                  className={`text-[10px] text-right ${
                    m.role === 'user' ? (isDarkMode ? 'text-cyan-200' : 'text-sky-200') : (isDarkMode ? 'text-slate-400' : 'text-slate-400')
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className={`flex items-center gap-2 text-xs italic ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
              <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
              <span>Tataru is consulting the Scion ledger...</span>
            </div>
          )}
        </div>

        {/* Quick Suggestion Prompts */}
        <div className={`p-4 border-t ${isDarkMode ? 'border-cyan-950/80 bg-[#07090E]/60' : 'border-slate-100 bg-slate-50/70'}`}>
          <div className={`flex items-center gap-1.5 text-[11px] font-semibold mb-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Quick Suggestions:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                onClick={() => handleSendMessage(prompt)}
                disabled={isLoading}
                className={`text-[11px] px-2.5 py-1 rounded-xl border text-left transition-all ${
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

        {/* Input Bar */}
        <div
          className={`p-4 border-t flex items-center gap-2 ${
            isDarkMode ? 'border-cyan-950/80 bg-[#07090E]' : 'border-slate-100 bg-white'
          }`}
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Ask Tataru about any FFXIV loot or farming question..."
            className={`flex-1 px-4 py-2.5 text-xs rounded-xl border outline-none transition-all ${
              isDarkMode
                ? 'bg-[#0B101B] border-cyan-950/80 focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(6,182,212,0.25)] text-slate-100 placeholder-slate-500'
                : 'bg-slate-50 border-slate-300 focus:border-amber-500 text-slate-900 placeholder-slate-400'
            }`}
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputQuery.trim() || isLoading}
            className={`p-2.5 rounded-xl font-bold transition-all shadow-md flex-shrink-0 disabled:opacity-40 ${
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
};
