import React, { useState } from "react";
import { GameMode, Difficulty } from "../types.js";
import { Cpu, Users, Smartphone, Key, AlertCircle, RefreshCw } from "lucide-react";
import { motion } from "motion/react";

interface ModeSelectorProps {
  onSelectLocalMode: (mode: 'single_local' | 'single_ai', difficulty?: Difficulty) => void;
  onJoinOnlineRoom: (roomId: string) => void;
  onCreateOnlineRoom: () => void;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  isConnecting: boolean;
  connectionError: string | null;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  onSelectLocalMode,
  onJoinOnlineRoom,
  onCreateOnlineRoom,
  playerName,
  onChangePlayerName,
  isConnecting,
  connectionError,
}) => {
  const [selectedMainMode, setSelectedMainMode] = useState<'single' | 'multi' | null>(null);
  const [selectedSubMode, setSelectedSubMode] = useState<'pass_play' | 'vs_ai' | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [roomIdInput, setRoomIdInput] = useState("");

  const handleLocalStart = () => {
    if (selectedSubMode === 'vs_ai') {
      onSelectLocalMode('single_ai', difficulty);
    } else {
      onSelectLocalMode('single_local');
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomIdInput.trim()) return;
    onJoinOnlineRoom(roomIdInput.trim().toUpperCase());
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6" id="mode-selector-container">
      {/* Callsign Configuration Panel */}
      <div className="bg-slate-900/40 p-5 rounded-xl border border-slate-800 shadow-[0_4px_30px_rgba(0,0,0,0.4)]">
        <label className="block font-mono text-[10px] text-cyan-400 uppercase tracking-widest mb-3">
          // PROTOCOL CALLSIGN CONFIGURATION
        </label>
        <div className="relative">
          <input
            id="player-callsign-input"
            type="text"
            value={playerName}
            onChange={(e) => onChangePlayerName(e.target.value.substring(0, 15))}
            placeholder="ENTER CYBER ALIAS..."
            className="w-full px-4 py-2.5 bg-[#050608] border border-slate-800 focus:border-cyan-500 rounded-lg text-sm font-mono text-cyan-300 outline-none transition-all"
          />
          <div className="absolute top-1/2 right-3 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            <span className="font-mono text-[9px] text-cyan-500/80">NODE_ID</span>
          </div>
        </div>
      </div>

      {/* Main Mode Selection Tree */}
      {selectedMainMode === null ? (
        <div className="space-y-4">
          <p className="font-mono text-center text-[10px] text-slate-500 uppercase tracking-[0.2em]">
            Select Tactical Deployment Sector
          </p>

          <div className="grid grid-cols-1 gap-4">
            {/* Single Device Mode Selection Button */}
            <button
              id="select-single-device-btn"
              onClick={() => {
                setSelectedMainMode('single');
                setSelectedSubMode('pass_play');
              }}
              className="text-left p-4 bg-slate-900/40 hover:bg-slate-900/60 border border-slate-800 hover:border-cyan-500/50 rounded-xl transition-all duration-300 group cursor-pointer shadow-lg"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 group-hover:border-cyan-500/30 text-cyan-400 transition-colors">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-mono text-xs font-bold tracking-widest text-slate-200 group-hover:text-cyan-300 transition-colors uppercase">
                    Single Terminal Mode
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed font-sans">
                    Play offline Pass & Play with a local tactical officer or train against cognitive AI protocols.
                  </p>
                </div>
              </div>
            </button>

            {/* Network Play Mode Selection Button */}
            <button
              id="select-multi-device-btn"
              onClick={() => setSelectedMainMode('multi')}
              className="text-left p-4 bg-slate-900/40 hover:bg-slate-900/60 border border-slate-800 hover:border-purple-500/50 rounded-xl transition-all duration-300 group cursor-pointer shadow-lg"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 group-hover:border-purple-500/30 text-purple-400 transition-colors">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-mono text-xs font-bold tracking-widest text-slate-200 group-hover:text-purple-300 transition-colors uppercase">
                    Dual Terminal Uplink
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed font-sans">
                    Connect two devices on the same network. Sync matrix sectors instantly over secure socket channels.
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>
      ) : selectedMainMode === 'single' ? (
        /* SINGLE DEVICE TREE */
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="font-mono text-[11px] font-bold text-cyan-400 tracking-wider uppercase">
              // SINGLE TERMINAL SUB-SECTOR
            </h3>
            <button
              id="back-from-single-btn"
              onClick={() => {
                setSelectedMainMode(null);
                setSelectedSubMode(null);
              }}
              className="font-mono text-[10px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer uppercase"
            >
              &lt; Back to Core
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              id="sub-mode-pass-play"
              onClick={() => setSelectedSubMode('pass_play')}
              className={`p-3 border rounded-lg font-mono text-[11px] text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2
                ${selectedSubMode === 'pass_play'
                  ? "border-cyan-500 bg-cyan-500/5 text-cyan-400"
                  : "border-slate-800 hover:border-slate-600 bg-slate-800/20 text-slate-400 hover:text-slate-200"
                }
              `}
            >
              <Smartphone className="w-4 h-4" />
              PASS & PLAY
            </button>
            <button
              id="sub-mode-vs-ai"
              onClick={() => setSelectedSubMode('vs_ai')}
              className={`p-3 border rounded-lg font-mono text-[11px] text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2
                ${selectedSubMode === 'vs_ai'
                  ? "border-cyan-500 bg-cyan-500/5 text-cyan-400"
                  : "border-slate-800 hover:border-slate-600 bg-slate-800/20 text-slate-400 hover:text-slate-200"
                }
              `}
            >
              <Cpu className="w-4 h-4" />
              NEURAL AI (PVE)
            </button>
          </div>

          {/* AI Difficulty Selector */}
          {selectedSubMode === 'vs_ai' && (
            <div className="space-y-3 pt-2">
              <label className="block font-mono text-[10px] text-slate-500 tracking-wider">
                COGNITIVE DIAL INTELLECT
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => (
                  <button
                    key={diff}
                    id={`diff-btn-${diff}`}
                    onClick={() => setDifficulty(diff)}
                    className={`py-2 border rounded font-mono text-[11px] transition-all cursor-pointer uppercase
                      ${difficulty === diff
                        ? "bg-cyan-500/10 border-cyan-500 text-cyan-400"
                        : "bg-transparent border-slate-800 text-slate-500 hover:text-slate-300"
                      }
                    `}
                  >
                    {diff === 'easy' ? 'Initiate' : diff === 'medium' ? 'Quantum' : 'Overlord'}
                  </button>
                ))}
              </div>
              <p className="font-mono text-[10px] text-slate-500 leading-relaxed text-center italic">
                {difficulty === 'easy' && "Neural Initiate: Makes standard, non-optimal matrix iterations."}
                {difficulty === 'medium' && "Quantum Core: Analyzes immediate threats and vectors."}
                {difficulty === 'hard' && "Cybernetic Overlord: Recursive perfect Minimax. Completely Unbeatable."}
              </p>
            </div>
          )}

          <button
            id="launch-local-game-btn"
            onClick={handleLocalStart}
            className="w-full py-2.5 bg-transparent border border-slate-700 text-slate-300 hover:text-white hover:border-white transition-all font-mono text-[10px] font-bold tracking-widest rounded cursor-pointer uppercase"
          >
            Initialize Grid Battlefield
          </button>
        </div>
      ) : (
        /* MULTIPLAYER / NETWORK TREE */
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="font-mono text-[11px] font-bold text-purple-400 tracking-wider uppercase">
              // NETWORK UPLINK INTERFACE
            </h3>
            <button
              id="back-from-multi-btn"
              onClick={() => {
                setSelectedMainMode(null);
                setRoomIdInput("");
              }}
              className="font-mono text-[10px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer uppercase"
            >
              &lt; Back to Core
            </button>
          </div>

          {/* Connection Error Message */}
          {connectionError && (
            <div className="p-3 bg-rose-950/20 border border-rose-800/50 rounded-lg flex items-start gap-2 text-rose-300 text-xs font-mono">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">UPLINK_FAILURE:</span> {connectionError}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4">
            {/* Option A: Create a Room */}
            <div className="p-4 bg-slate-900/20 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-5 h-5 bg-purple-950 border border-purple-800/60 text-purple-400 rounded font-mono text-xs">A</span>
                <span className="font-mono text-[11px] font-bold text-slate-200 tracking-wider">PROVISION NEW SECTOR</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed font-mono">
                Spin up a dedicated network sector code to await peer connection.
              </p>
              <button
                id="create-network-room-btn"
                onClick={onCreateOnlineRoom}
                disabled={isConnecting}
                className="w-full py-2 bg-purple-500/10 hover:bg-purple-500/20 disabled:bg-slate-900 disabled:text-slate-600 border border-purple-500/30 disabled:border-slate-800 text-purple-300 text-[10px] font-mono rounded transition-all cursor-pointer uppercase flex items-center justify-center gap-2 font-bold tracking-widest"
              >
                {isConnecting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    SYNCING SECURE LINK...
                  </>
                ) : (
                  "GENERATE SECURE ROOM CODE"
                )}
              </button>
            </div>

            {/* Divider */}
            <div className="flex items-center justify-center gap-2 text-slate-600 font-mono text-[10px]">
              <span className="h-[1px] bg-slate-800 flex-1" />
              OR JOIN EXISTING
              <span className="h-[1px] bg-slate-800 flex-1" />
            </div>

            {/* Option B: Join a Room */}
            <form onSubmit={handleJoinSubmit} className="p-4 bg-slate-900/20 border border-slate-800 rounded-xl space-y-3" id="join-room-form">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-5 h-5 bg-cyan-950 border border-cyan-800/60 text-cyan-400 rounded font-mono text-xs">B</span>
                <span className="font-mono text-[11px] font-bold text-slate-200 tracking-wider">ESTABLISH SECTOR TUNNEL</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed font-mono">
                Enter the 4-digit code generated by your peer.
              </p>
              <div className="flex gap-2">
                <input
                  id="room-code-input"
                  type="text"
                  placeholder="CODE (E.G. A8F4)"
                  value={roomIdInput}
                  onChange={(e) => setRoomIdInput(e.target.value.substring(0, 4))}
                  className="flex-1 px-3 py-2 bg-[#050608] border border-slate-800 focus:border-cyan-500 rounded text-xs font-mono text-cyan-300 placeholder-slate-700 outline-none uppercase tracking-widest text-center"
                />
                <button
                  id="join-network-room-btn"
                  type="submit"
                  disabled={isConnecting || roomIdInput.trim().length !== 4}
                  className="px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 disabled:bg-slate-900 disabled:text-slate-600 border border-cyan-500/30 disabled:border-slate-800 text-cyan-300 text-[10px] font-mono rounded transition-all cursor-pointer uppercase flex items-center justify-center gap-1 font-bold tracking-widest"
                >
                  {isConnecting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Key className="w-3.5 h-3.5" />
                      TUNNEL
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
