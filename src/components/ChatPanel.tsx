import React, { useState, useRef, useEffect } from "react";
import { ChatMessage } from "../types.js";
import { Send, Terminal, Zap } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  localPlayerId: string;
}

const CYBER_MACROS = [
  "NEXUS BYPASS INITIATED!",
  "CALCULATING SYSTEM VECTOR...",
  "THREAT DETECTED IN QUADRANT.",
  "MATRIX DEFENSES COMPROMISED.",
  "TACTICAL CALCULATION OPTIMAL.",
  "PROTOCOL GG ENFORCED."
];

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  onSendMessage,
  localPlayerId,
}) => {
  const [inputText, setInputText] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const handleMacroClick = (macro: string) => {
    onSendMessage(macro);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/40 rounded-xl border border-slate-800 p-5 shadow-[0_4px_30px_rgba(0,0,0,0.4)]" id="chat-panel-container">
      {/* Panel Header */}
      <div className="flex items-center gap-2 pb-3 mb-3 border-b border-slate-800">
        <Terminal className="w-4 h-4 text-cyan-400" />
        <h3 className="font-mono text-[11px] font-bold tracking-widest text-cyan-400 uppercase">
          // TACTICAL COMM-LINK
        </h3>
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-auto" />
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto min-h-[160px] max-h-[300px] mb-4 space-y-2.5 pr-1 scrollbar-thin scrollbar-thumb-slate-800">
        <AnimatePresence initial={false}>
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-600 py-8 text-center">
              <p className="font-mono text-[10px] tracking-wider uppercase opacity-80">NO SECURE FEED ACTIVITY</p>
              <p className="font-mono text-[9px] opacity-50 mt-1">Send message or macro to ping uplink</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isSelf = msg.senderId === localPlayerId;
              
              if (msg.isSystem) {
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-2 bg-[#050608]/50 border-l border-cyan-500 rounded-r font-mono text-[11px] text-cyan-400/90 leading-relaxed"
                  >
                    <span className="text-cyan-500 font-bold">[{msg.senderName}]</span> {msg.text}
                  </motion.div>
                );
              }

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, x: isSelf ? 20 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex flex-col max-w-[85%] ${isSelf ? "ml-auto items-end" : "mr-auto items-start"}`}
                >
                  <span className="font-mono text-[9px] text-slate-500 mb-0.5 px-1">
                    {msg.senderName} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                  <div
                    className={`
                      px-3 py-1.5 rounded-lg text-xs leading-relaxed font-mono break-all
                      ${isSelf 
                        ? "bg-cyan-500/5 text-cyan-300 border border-cyan-500/30" 
                        : "bg-slate-800/20 text-slate-200 border border-slate-800"
                      }
                    `}
                  >
                    {msg.text}
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
        <div ref={chatEndRef} />
      </div>

      {/* Cyber Quick-Chat Macros */}
      <div className="mb-4">
        <p className="font-mono text-[9px] text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
          <Zap className="w-3 h-3 text-cyan-400" /> QUICK-CHAT MACROS
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {CYBER_MACROS.map((macro, idx) => (
            <button
              key={idx}
              id={`chat-macro-${idx}`}
              onClick={() => handleMacroClick(macro)}
              className="text-left px-2 py-1 bg-[#050608]/40 hover:bg-slate-800/30 border border-slate-800 hover:border-cyan-500/40 rounded text-[10px] font-mono text-slate-400 hover:text-cyan-400 transition-all cursor-pointer truncate"
            >
              &gt; {macro}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Text Input */}
      <form onSubmit={handleSubmit} className="flex gap-2" id="chat-input-form">
        <input
          id="chat-message-input"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Transmit custom packet..."
          className="flex-1 px-3 py-2 bg-[#050608] border border-slate-800 focus:border-cyan-500 rounded-lg text-xs font-mono text-cyan-200 placeholder-slate-700 outline-none transition-all"
          maxLength={100}
        />
        <button
          id="chat-send-btn"
          type="submit"
          disabled={!inputText.trim()}
          className="px-4 bg-cyan-500/10 hover:bg-cyan-500/20 disabled:bg-slate-900 border border-cyan-500/30 disabled:border-slate-800 rounded text-cyan-300 disabled:text-slate-600 transition-all cursor-pointer flex items-center justify-center font-mono text-[10px] tracking-widest uppercase font-bold"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
