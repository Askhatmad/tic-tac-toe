import { useState, useEffect, useRef } from "react";
import { Board, Difficulty, GameMode, Player, Room, ChatMessage } from "./types.js";
import { CyberGrid } from "./components/CyberGrid.js";
import { ChatPanel } from "./components/ChatPanel.js";
import { ModeSelector } from "./components/ModeSelector.js";
import { getBestMove } from "./ai.js";
import {
  Wifi,
  WifiOff,
  Cpu,
  Smartphone,
  RefreshCw,
  LogOut,
  Copy,
  Check,
  ChevronRight,
  Terminal,
  Activity,
  Award,
  Zap
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Win combinations definition for client-side evaluation
const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

// Helper to calculate win/draw on client for single-device modes
function checkLocalWinState(board: Board): { winner: Player | 'draw' | null; winningLine: number[] | null } {
  for (const combination of WINNING_COMBINATIONS) {
    const [a, b, c] = combination;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as Player, winningLine: combination };
    }
  }
  if (board.every(cell => cell !== null)) {
    return { winner: 'draw', winningLine: null };
  }
  return { winner: null, winningLine: null };
}

export default function App() {
  // Call Sign & Setup States
  const [playerName, setPlayerName] = useState(() => {
    const saved = localStorage.getItem("cyber_callsign");
    if (saved) return saved;
    const codes = ["NEO", "CYPHER", "ORACLE", "MATRIX", "VECTOR", "NEXUS", "APEX", "GHOST"];
    return `${codes[Math.floor(Math.random() * codes.length)]}-${Math.floor(100 + Math.random() * 900)}`;
  });

  const [gameMode, setGameMode] = useState<GameMode | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");

  // Single-Device / Offline game state
  const [board, setBoard] = useState<Board>(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState<Player>("X");
  const [winner, setWinner] = useState<Player | 'draw' | null>(null);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [localScore, setLocalScore] = useState({ X: 0, O: 0, draws: 0 });
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState("");

  // Multiplayer / Online state
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [myId, setMyId] = useState<string>("");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [mySymbol, setMySymbol] = useState<Player | null>(null);
  const [multiplayerRoom, setMultiplayerRoom] = useState<Room | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // System diagnostic log ticker state (adds cool terminal background lines)
  const [diagLogs, setDiagLogs] = useState<string[]>([
    "INITIALIZING COGNITIVE INTERFACE...",
    "UPLINK PROTOCOLS FULLY DEPLOYED.",
  ]);

  const socketRef = useRef<WebSocket | null>(null);

  // Update Call Sign in Cache
  const handleCallsignChange = (name: string) => {
    setPlayerName(name);
    localStorage.setItem("cyber_callsign", name);
  };

  // Add line to system logs
  const addDiagLog = (line: string) => {
    setDiagLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] ${line}`,
      ...prev.slice(0, 4),
    ]);
  };

  // Setup WebSocket connection
  const connectToWebSocket = (): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        resolve(socketRef.current);
        return;
      }

      setIsConnecting(true);
      setConnectionError(null);

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}`;
      addDiagLog(`ESTABLISHING BEAM TO SERVER: ${wsUrl}`);

      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        setIsConnecting(false);
        setSocket(ws);
        addDiagLog("SECURE SOCKET TUNNEL ESTABLISHED.");
        // Register callsign instantly
        ws.send(JSON.stringify({
          type: "register",
          payload: { name: playerName }
        }));
        resolve(ws);
      };

      ws.onmessage = (event) => {
        try {
          const packet = JSON.parse(event.data);
          const { type, payload } = packet;

          switch (type) {
            case "registered":
              setMyId(payload.playerId);
              addDiagLog(`UPLINK SECURED. SYSTEM SIGN: ${payload.name}`);
              break;

            case "room_created":
              setRoomId(payload.roomId);
              setMySymbol(payload.symbol);
              addDiagLog(`SECTOR CREATED. ENCRYPTION KEY: ${payload.roomId}`);
              break;

            case "room_joined":
              setRoomId(payload.roomId);
              setMySymbol(payload.symbol);
              addDiagLog(`SECTOR SECURED. ENTERED SECTOR: ${payload.roomId}`);
              break;

            case "symbol_assignment":
              setMySymbol(payload.symbol);
              addDiagLog(`UPLINK REBALANCED. YOU ARE NOW TURN PLAYER: ${payload.symbol}`);
              break;

            case "room_state":
              setMultiplayerRoom(payload);
              break;

            case "chat_message":
              setChatMessages((prev) => [...prev, payload]);
              break;

            case "error":
              setConnectionError(payload.message);
              addDiagLog(`SECURITY ALERT: ${payload.message}`);
              disconnectSocket();
              break;
          }
        } catch (err) {
          console.error("Failed to parse packet", err);
        }
      };

      ws.onerror = (err) => {
        console.error("Socket error", err);
        setConnectionError("Uplink handshake failed. Check your network.");
        addDiagLog("UPLINK INTERRUPTED BY GRID INTERFERENCE.");
        setIsConnecting(false);
        reject(err);
      };

      ws.onclose = () => {
        addDiagLog("SECURE TUNNEL DE-PROVISIONED.");
        setSocket(null);
        socketRef.current = null;
      };
    });
  };

  const disconnectSocket = () => {
    if (socketRef.current) {
      socketRef.current.close();
    }
    setSocket(null);
    socketRef.current = null;
    setRoomId(null);
    setMySymbol(null);
    setMultiplayerRoom(null);
    setChatMessages([]);
  };

  // Launch Local Offline Modes
  const handleSelectLocalMode = (mode: 'single_local' | 'single_ai', selectDiff?: Difficulty) => {
    setGameMode(mode);
    if (selectDiff) {
      setDifficulty(selectDiff);
    }
    // Flush local matrix
    setBoard(Array(9).fill(null));
    setCurrentPlayer("X");
    setWinner(null);
    setWinningLine(null);
    addDiagLog(`LAUNCHED LOCAL FIELD. CONFIG: ${mode === 'single_ai' ? `VS AI (${selectDiff})` : "PASS & PLAY"}`);
  };

  // Create Multiplayer Room
  const handleCreateOnlineRoom = async () => {
    try {
      const ws = await connectToWebSocket();
      setGameMode("multiplayer");
      ws.send(JSON.stringify({ type: "create_room" }));
    } catch (e) {
      console.error(e);
    }
  };

  // Join Multiplayer Room
  const handleJoinOnlineRoom = async (targetRoomId: string) => {
    try {
      const ws = await connectToWebSocket();
      setGameMode("multiplayer");
      ws.send(JSON.stringify({
        type: "join_room",
        payload: { roomId: targetRoomId }
      }));
    } catch (e) {
      console.error(e);
    }
  };

  // Send Chat message
  const handleSendChat = (text: string) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: "send_chat",
        payload: { text }
      }));
    }
  };

  // Copy Room Code to clipboard
  const copyRoomCode = () => {
    if (!roomId) return;
    navigator.clipboard.writeText(roomId);
    setCopiedCode(true);
    addDiagLog(`KEY COPIED TO COGNITIVE BUFFER: ${roomId}`);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Leaving game / Return to core menu
  const handleExitToMenu = () => {
    if (gameMode === "multiplayer") {
      disconnectSocket();
    }
    setGameMode(null);
    setBoard(Array(9).fill(null));
    setWinner(null);
    setWinningLine(null);
    setCurrentPlayer("X");
    addDiagLog("RETURNING TO MAIN CORE DECK.");
  };

  // Trigger grid reset/rematch
  const handleResetGame = () => {
    if (gameMode === "multiplayer") {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "reset_game" }));
      }
    } else {
      setBoard(Array(9).fill(null));
      // Alternate starter: standard 'X' or who won? Let's just make it 'X'
      setCurrentPlayer("X");
      setWinner(null);
      setWinningLine(null);
      setIsAiThinking(false);
      addDiagLog("LOCAL GRID RESET SUCCESSFUL.");
    }
  };

  // Grid Cell Click Actions
  const handleCellClick = (index: number) => {
    if (gameMode === "multiplayer") {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({
          type: "make_move",
          payload: { index }
        }));
      }
    } else if (gameMode === "single_local") {
      // Local human vs human
      const newBoard = [...board];
      newBoard[index] = currentPlayer;
      setBoard(newBoard);

      const { winner: win, winningLine: line } = checkLocalWinState(newBoard);
      if (win) {
        setWinner(win);
        setWinningLine(line);
        if (win === 'draw') {
          setLocalScore(prev => ({ ...prev, draws: prev.draws + 1 }));
          addDiagLog("LOCAL PROTOCOL FINISHED: EQUILIBRIUM DRAW.");
        } else {
          setLocalScore(prev => ({ ...prev, [win]: prev[win] + 1 }));
          addDiagLog(`LOCAL PROTOCOL FINISHED: PLAYER ${win} VICTORIOUS.`);
        }
      } else {
        setCurrentPlayer(currentPlayer === "X" ? "O" : "X");
      }
    } else if (gameMode === "single_ai") {
      // Human vs AI
      // Human is X, AI is O
      if (currentPlayer !== "X" || isAiThinking) return;

      const newBoard = [...board];
      newBoard[index] = "X";
      setBoard(newBoard);

      const { winner: winX, winningLine: lineX } = checkLocalWinState(newBoard);
      if (winX) {
        setWinner(winX);
        setWinningLine(lineX);
        if (winX === 'draw') {
          setLocalScore(prev => ({ ...prev, draws: prev.draws + 1 }));
          addDiagLog("GRID MATCH DRAWN WITH COGNITIVE ENGINE.");
        } else {
          setLocalScore(prev => ({ ...prev, X: prev.X + 1 }));
          addDiagLog("HUMAN OVERRIDE DETECTED. AI OUT-CALCULATED.");
        }
        return;
      }

      // Toggle to AI
      setCurrentPlayer("O");
      setIsAiThinking(true);
      
      const aiStatusPhrases = [
        "Scanning grid matrix...",
        "Analyzing human vectors...",
        "Simulating temporal outcomes...",
        "Bypassing neural blockades..."
      ];
      setAiStatusMsg(aiStatusPhrases[Math.floor(Math.random() * aiStatusPhrases.length)]);
    }
  };

  // AI response routine
  useEffect(() => {
    if (gameMode === "single_ai" && currentPlayer === "O" && !winner && isAiThinking) {
      const timer = setTimeout(() => {
        const bestMove = getBestMove(board, "O", difficulty);
        if (bestMove !== -1) {
          const newBoard = [...board];
          newBoard[bestMove] = "O";
          setBoard(newBoard);

          const { winner: winO, winningLine: lineO } = checkLocalWinState(newBoard);
          if (winO) {
            setWinner(winO);
            setWinningLine(lineO);
            if (winO === 'draw') {
              setLocalScore(prev => ({ ...prev, draws: prev.draws + 1 }));
              addDiagLog("GRID MATCH DRAWN WITH COGNITIVE ENGINE.");
            } else {
              setLocalScore(prev => ({ ...prev, O: prev.O + 1 }));
              addDiagLog("AI ANNIHILATION SEQUENCE COMPLETE. YOU LOSE.");
            }
          } else {
            setCurrentPlayer("X");
          }
        }
        setIsAiThinking(false);
      }, 700 + Math.random() * 500); // 700-1200ms thinking feel

      return () => clearTimeout(timer);
    }
  }, [currentPlayer, gameMode, board, winner, isAiThinking, difficulty]);

  // Determine active info for UI
  const isMultiplayer = gameMode === "multiplayer";
  const activeBoard = isMultiplayer ? (multiplayerRoom?.state.board || Array(9).fill(null)) : board;
  const activeCurrentPlayer = isMultiplayer ? (multiplayerRoom?.state.currentPlayer || "X") : currentPlayer;
  const activeWinner = isMultiplayer ? (multiplayerRoom?.state.winner || null) : winner;
  const activeWinningLine = isMultiplayer ? (multiplayerRoom?.state.winningLine || null) : winningLine;
  const activeScore = isMultiplayer 
    ? (multiplayerRoom?.score || { X: 0, O: 0, draws: 0 }) 
    : localScore;

  const otherPlayer = isMultiplayer 
    ? multiplayerRoom?.players.find(p => p.id !== myId) 
    : null;
  const isOpponentConnected = isMultiplayer && !!otherPlayer;

  // Determine if client can make moves
  const isMyTurn = isMultiplayer 
    ? (mySymbol === activeCurrentPlayer && isOpponentConnected && !activeWinner)
    : (gameMode === "single_local" ? !activeWinner : (currentPlayer === "X" && !activeWinner && !isAiThinking));

  return (
    <div className="min-h-screen bg-[#050608] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200" id="app-root-container">
      {/* Background Decor */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900/10 via-[#050608] to-[#050608] pointer-events-none z-0" />

      {/* Interactive Global Header */}
      <header className="border-b border-slate-900 bg-[#050608]/80 backdrop-blur-md sticky top-0 z-50 px-4 py-3 shadow-sm" id="global-header">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-8 h-8 rounded bg-slate-900 border border-slate-800 text-cyan-400 font-mono font-bold text-sm">
              𝝣
              <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            </div>
            <div>
              <h1 className="font-display text-xs font-bold tracking-widest text-slate-200 uppercase">
                NEURAL GRID // MATRIX
              </h1>
              <p className="font-mono text-[9px] text-cyan-500">
                TACTICAL CELL COORDINATION UNIT
              </p>
            </div>
          </div>

          {/* Callsign & Uplink status indicators */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="font-mono text-[9px] text-slate-500">CALLSIGN_ALIAS</span>
              <span className="font-mono text-xs font-semibold text-slate-300 tracking-wide">
                {playerName}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-900/40 border border-slate-800 px-2.5 py-1 rounded-full">
              {socket ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-mono text-[10px] text-emerald-400 font-bold uppercase tracking-wide">
                    LINKED
                  </span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-slate-500" />
                  <span className="font-mono text-[10px] text-slate-500 uppercase tracking-wide">
                    LOCAL_GRID
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container Deck */}
      <main className="flex-1 flex flex-col justify-center max-w-6xl w-full mx-auto p-4 sm:p-6 z-10">
        <AnimatePresence mode="wait">
          {!gameMode ? (
            /* MODE SELECTOR (HOME) */
            <motion.div
              key="mode-selection"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="py-6"
            >
              <div className="text-center space-y-2 mb-8">
                <h2 className="text-3xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-purple-400 tracking-widest uppercase">
                  FUTURISTIC TIC-TAC-TOE
                </h2>
                <p className="text-slate-400 text-xs font-mono max-w-md mx-auto leading-relaxed">
                  Engage in multi-terminal holographic warfare over local network channels or sharpen your vectors offline against cognitive synthetics.
                </p>
              </div>

              <ModeSelector
                onSelectLocalMode={handleSelectLocalMode}
                onJoinOnlineRoom={handleJoinOnlineRoom}
                onCreateOnlineRoom={handleCreateOnlineRoom}
                playerName={playerName}
                onChangePlayerName={handleCallsignChange}
                isConnecting={isConnecting}
                connectionError={connectionError}
              />
            </motion.div>
          ) : (
            /* ACTIVE GAMEPLAY INTERFACE */
            <motion.div
              key="active-battlefield"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Battlefield Metadata Toolbar */}
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-900/40 p-4 border border-slate-800 rounded-xl" id="battle-toolbar">
                <div className="flex items-center gap-3">
                  <button
                    id="exit-to-menu-btn"
                    onClick={handleExitToMenu}
                    className="p-2 bg-[#050608]/50 hover:bg-[#050608] hover:text-cyan-400 border border-slate-800 rounded-lg text-slate-400 transition-colors cursor-pointer"
                    title="Disconnect Link"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>

                  <div className="flex flex-col">
                    <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest">
                      DEPLOYMENT PROTOCOL
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5">
                      {gameMode === "single_local" && (
                        <>
                          <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                          LOCAL TERMINAL (PASS_PLAY)
                        </>
                      )}
                      {gameMode === "single_ai" && (
                        <>
                          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                          AI SIMULATOR ({difficulty === 'easy' ? 'Initiate' : difficulty === 'medium' ? 'Quantum' : 'Overlord'})
                        </>
                      )}
                      {gameMode === "multiplayer" && (
                        <>
                          <Wifi className="w-3.5 h-3.5 text-purple-400" />
                          DUAL TERMINAL UPLINK
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Multiplayer Room Code chip */}
                {gameMode === "multiplayer" && roomId && (
                  <div className="flex items-center gap-3 bg-[#050608]/60 border border-slate-800 rounded-lg p-2 pl-3">
                    <div className="flex flex-col">
                      <span className="font-mono text-[8px] text-slate-500">SECTOR_TUNNEL_KEY</span>
                      <span className="font-mono text-sm font-black tracking-widest text-purple-400">
                        {roomId}
                      </span>
                    </div>
                    <button
                      id="copy-room-code-btn"
                      onClick={copyRoomCode}
                      className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded text-slate-400 hover:text-cyan-400 transition-all cursor-pointer"
                      title="Copy Key Buffer"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}
              </div>

              {/* Main Arena: Grid vs Logs vs Chats */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* COLUMN LEFT: Grid & Scoreboard (8/12) */}
                <div className="lg:col-span-7 xl:col-span-8 space-y-6">
                  
                  {/* Scoreboard Panel */}
                  <div className="grid grid-cols-3 gap-3 bg-slate-900/40 p-4 border border-slate-800 rounded-xl shadow-lg relative overflow-hidden" id="scoreboard">
                    {/* Score X */}
                    <div className="flex flex-col items-center text-center p-2 rounded bg-[#050608]/30 border border-slate-800/60">
                      <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest mb-1.5">
                        {gameMode === "multiplayer" && mySymbol === "X" ? "YOU (X)" : "OFFICER X"}
                      </span>
                      <span className="text-xl font-mono font-bold text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.4)] font-display">
                        {activeScore.X}
                      </span>
                    </div>

                    {/* Score Draws */}
                    <div className="flex flex-col items-center text-center p-2 rounded bg-[#050608]/30 border border-slate-800/60">
                      <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest mb-1.5">
                        EQUILIBRIUM
                      </span>
                      <span className="text-xl font-mono font-bold text-slate-400 font-display">
                        {activeScore.draws}
                      </span>
                    </div>

                    {/* Score O */}
                    <div className="flex flex-col items-center text-center p-2 rounded bg-[#050608]/30 border border-slate-800/60">
                      <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest mb-1.5">
                        {gameMode === "multiplayer" ? (mySymbol === "O" ? "YOU (O)" : "PEER (O)") : (gameMode === "single_ai" ? "COGNITIVE AI" : "OFFICER O")}
                      </span>
                      <span className="text-xl font-mono font-bold text-purple-400 drop-shadow-[0_0_10px_rgba(192,38,211,0.4)] font-display">
                        {activeScore.O}
                      </span>
                    </div>
                  </div>

                  {/* Status announcement banner */}
                  <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center text-center min-h-[72px]" id="status-announcement">
                    <AnimatePresence mode="wait">
                      {isMultiplayer && !isOpponentConnected ? (
                        <motion.div
                          key="waiting-peer"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center gap-3 text-purple-400 text-xs font-mono font-bold"
                        >
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          AWAITING PEER LINK DEPLOYMENT... SHARE THE SECTOR CODE!
                        </motion.div>
                      ) : isAiThinking ? (
                        <motion.div
                          key="ai-thinking"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center gap-3 text-cyan-400 text-xs font-mono font-bold"
                        >
                          <Cpu className="w-4 h-4 animate-spin" />
                          COGNITIVE CORE PROCESS: {aiStatusMsg}
                        </motion.div>
                      ) : activeWinner ? (
                        <motion.div
                          key="match-over"
                          initial={{ scale: 0.95, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.95, opacity: 0 }}
                          className="space-y-2"
                        >
                          <p className="text-sm font-display font-black uppercase tracking-widest text-amber-400 drop-shadow-[0_0_10px_rgba(245,158,11,0.3)]">
                            {activeWinner === "draw" 
                              ? "MATRIX BALANCED // DRAW PROVOKED" 
                              : (isMultiplayer 
                                ? (activeWinner === mySymbol ? "SYSTEM OVERRIDE DETECTED // YOU WIN!" : "PEER BYPASSED SYSTEM // YOU LOSE!")
                                : (gameMode === "single_ai" 
                                  ? (activeWinner === "X" ? "COGNITIVE UNIT DEFEATED // YOU WIN!" : "SYNTHETIC ANNIHILATION COMPLETE // YOU LOSE!")
                                  : `OFFICER ${activeWinner} CAPTURED SECTOR!`
                                )
                              )
                            }
                          </p>
                          <button
                            id="rematch-btn"
                            onClick={handleResetGame}
                            className="px-4 py-1.5 bg-transparent hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white rounded font-mono text-[10px] tracking-wider transition-all cursor-pointer flex items-center gap-2 mx-auto uppercase font-bold"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            RE-INITIALIZE FIELD GRID
                          </button>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="active-turn"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center gap-2.5 text-xs font-mono"
                        >
                          <Activity className="w-4 h-4 text-slate-500 animate-pulse" />
                          <span className="text-slate-500 font-bold uppercase tracking-wide">// TURN SEQUENCE:</span>
                          <span className={`font-black uppercase tracking-wider ${activeCurrentPlayer === "X" ? "text-cyan-400" : "text-purple-400"}`}>
                            {isMultiplayer 
                              ? (activeCurrentPlayer === mySymbol ? "YOUR TURN (X)" : `PEER TURN (${activeCurrentPlayer})`)
                              : (gameMode === "single_ai" 
                                ? (activeCurrentPlayer === "X" ? "YOUR TURN (X)" : "AI BRAINWAVE...")
                                : `OFFICER ${activeCurrentPlayer} TURN`
                              )
                            }
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Dynamic Tactical Grid Panel */}
                  <CyberGrid
                    board={activeBoard}
                    currentPlayer={activeCurrentPlayer}
                    winningLine={activeWinningLine}
                    onCellClick={handleCellClick}
                    disabled={!isMyTurn || isAiThinking || !!activeWinner || (isMultiplayer && !isOpponentConnected)}
                  />

                </div>

                {/* COLUMN RIGHT: System Console & Quick chat (4/12) */}
                <div className="lg:col-span-5 xl:col-span-4 space-y-6">
                  {/* Multi-device context: Show chat feed */}
                  {gameMode === "multiplayer" ? (
                    <ChatPanel
                      messages={chatMessages}
                      onSendMessage={handleSendChat}
                      localPlayerId={myId}
                    />
                  ) : (
                    /* Single Device Offline Mode: Show terminal stats diagnostic log */
                    <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-5 shadow-lg flex flex-col space-y-4" id="diagnostic-console">
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                        <Terminal className="w-4 h-4 text-cyan-400" />
                        <h3 className="font-mono text-[11px] font-bold tracking-widest text-cyan-400 uppercase">
                          // TACTICAL CONSOLE LOG
                        </h3>
                        <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse ml-auto" />
                      </div>

                      {/* Diagnostic logs ticker */}
                      <div className="space-y-1.5 h-[160px] overflow-y-auto font-mono text-[10px] text-slate-400 scrollbar-none pr-1">
                        {diagLogs.map((log, idx) => (
                          <div key={idx} className="flex gap-1.5 items-start leading-relaxed">
                            <ChevronRight className="w-3 h-3 text-cyan-500 mt-0.5 shrink-0" />
                            <span className="break-all">{log}</span>
                          </div>
                        ))}
                      </div>

                      {/* Extra Diagnostic analytics info card */}
                      <div className="bg-[#050608]/40 rounded-lg p-3 border border-slate-800 space-y-2">
                        <p className="font-mono text-[9px] text-slate-500 tracking-wider flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-cyan-400" />
                          SECTOR_ANALYTICS_DATA
                        </p>
                        <div className="grid grid-cols-2 gap-2 text-slate-300 font-mono text-[10px]">
                          <div className="p-2 bg-slate-900/20 border border-slate-800 rounded">
                            <span className="text-slate-500 block">GRID_ACCURACY</span>
                            <span className="text-cyan-400 font-bold">98.42%</span>
                          </div>
                          <div className="p-2 bg-slate-900/20 border border-slate-800 rounded">
                            <span className="text-slate-500 block">COGNITIVE_RATE</span>
                            <span className="text-purple-400 font-bold">143 GFLOP/S</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Futuristic Carbon Footer */}
      <footer className="border-t border-slate-900 bg-[#050608]/60 py-4 px-4 mt-auto" id="global-footer">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            <span className="font-mono text-[9px] text-slate-500">
              NEXUS TERMINAL v4.1.2 // ALL ENCRYPTIONS ARMED
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[9px] text-slate-600">
            <span>PING: 14MS</span>
            <span>•</span>
            <span>LINKED AD-HOC</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
